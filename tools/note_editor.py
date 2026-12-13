"""Run the editor backend or manage the static portfolio export."""
import argparse
import json
import re
import sys
from contextlib import contextmanager
from datetime import datetime, timezone
from email.utils import format_datetime
from html import escape, unescape
from html.parser import HTMLParser
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import urlsplit
from xml.etree import ElementTree
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = '<ul class="note-list archive-list" role="list">'
TEMPLATE = Path(__file__).with_name("note-template.html")
SLUG = r"[a-z0-9]+(?:-[a-z0-9]+)*"


def render(data):
    import markdown

    title, topic, summary, body = (
        data[key].strip() for key in ("title", "topic", "summary", "body")
    )
    if not all((title, topic, summary, body)):
        raise ValueError("Fill in the title, topic, summary, and note.")
    slug = data["slug"].strip() or re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    if not re.fullmatch(SLUG, slug) or len(slug) > 100:
        raise ValueError("Use a URL slug of up to 100 lowercase letters, digits, and hyphens.")
    # Treat raw HTML as text, then validate Markdown-generated tags and links.
    renderer = markdown.Markdown(extensions=["fenced_code"])
    renderer.preprocessors.deregister("html_block")
    renderer.inlinePatterns.deregister("html")
    mode = data.get("mode", "markdown")
    content = body if mode == "html" else renderer.convert(body)

    class NoteMarkup(HTMLParser):
        def handle_endtag(self, tag):
            self.handle_starttag(tag, [])

        def handle_decl(self, declaration):
            raise ValueError("HTML declarations are unsupported.")

        def handle_starttag(self, tag, attrs):
            if tag not in {"a", "blockquote", "br", "code", "em", "h1", "h2", "h3", "h4",
                           "h5", "h6", "hr", "li", "ol", "p", "pre", "strong", "ul"}:
                raise ValueError(f"Unsupported Markdown element: {tag}.")
            for name, value in attrs:
                if (tag, name) in {("code", "class"), ("ol", "start"), ("a", "title")}:
                    continue
                if (tag, name) == ("a", "href") and value is not None:
                    if not any(ord(char) < 32 or ord(char) == 127 for char in value):
                        if urlsplit(value).scheme in {"", "https", "http", "mailto"}:
                            continue
                raise ValueError("Use a relative link or an HTTP, HTTPS, or email link.")

    NoteMarkup().feed(content)
    return slug, title, topic, summary, body, content, mode


def render_page(note, template):
    _, title, topic, summary, body, content, mode = note
    source = (
        f'\n      <template class="note-markdown">{escape(body)}</template>'
        if mode == "markdown" else ""
    )
    page = template
    header = (
        f'<p class="eyebrow">{escape(topic)}</p><h1>{escape(title)}</h1>'
        f'<p class="lede">{escape(summary)}</p>'
    )
    replacements = {
        r"<title>.*?</title>": f"<title>{escape(title)} · Joshua Dsouza</title>",
        r'<meta name="description" content="[^"]*">': f'<meta name="description" content="{escape(summary)}">',
        r'<header class="reading-head">.*?</header>': f'<header class="reading-head">{header}</header>',
        (
            r'<section class="note-content">.*?</section>'
            r'(?:\s*<template class="note-markdown">.*?</template>)?'
        ): f'<section class="note-content">{content}</section>{source}',
    }
    for pattern, replacement in replacements.items():
        page, count = re.subn(pattern, lambda _: replacement, page, count=1, flags=re.S)
        if not count:
            raise ValueError("The published note template has changed.")
    return page


def note_path(slug):
    if not re.fullmatch(SLUG, slug) or len(slug) > 100:
        raise ValueError("Invalid note URL.")
    folder = ROOT / "notes" / slug
    page = folder / "index.html"
    if folder.is_symlink() or page.is_symlink():
        raise ValueError("Invalid note path.")
    return page


def source_path(slug):
    return ROOT / "tools" / "sources" / (slug + ".json")


def load_note(slug):
    path = note_path(slug)
    if not path.is_file():
        raise ValueError("This note no longer exists.")
    page = path.read_text(encoding="utf-8")
    fields = {}
    for name, pattern in {
        "title": r"<h1>(.*?)</h1>",
        "topic": r'<p class="eyebrow">(.*?)</p>',
        "summary": r'<p class="lede">(.*?)</p>',
        "body": r'<section class="note-content">(.*?)</section>',
    }.items():
        match = re.search(pattern, page, re.S)
        if not match:
            raise ValueError("This note uses an unsupported page layout.")
        fields[name] = match[1].strip()
    fields.update({name: unescape(fields[name]) for name in ("title", "topic", "summary")})
    fields.update(slug=slug, mode="html")
    source = source_path(slug)
    if source.is_file():
        saved = json.loads(source.read_text(encoding="utf-8"))
        if saved["content"].strip() == fields["body"]:
            fields.update(body=saved["body"], mode=saved["mode"])
    elif match := re.search(r'<template class="note-markdown">(.*?)</template>', page, re.S):
        fields.update(body=unescape(match[1]), mode="markdown")
    return fields


def list_notes():
    return [
        {"slug": path.parent.name, "title": load_note(path.parent.name)["title"]}
        for path in sorted((ROOT / "notes").glob("*/index.html"))
        if re.fullmatch(SLUG, path.parent.name)
    ]


def save_note(note=None, existing=None):
    slug = existing if existing is not None else note[0]
    path = note_path(slug)
    route = f"/notes/{slug}/"
    previous_page = path.read_text(encoding="utf-8") if path.exists() else None
    if existing is None and previous_page is not None:
        raise ValueError("That note URL already exists. Choose a different slug.")
    if existing is not None and previous_page is None:
        raise ValueError("This note no longer exists.")
    if note and note[0] != slug:
        raise ValueError("Published note URLs stay fixed.")

    home_path, feed_path = ROOT / "index.html", ROOT / "feed.xml"
    home = home_path.read_text(encoding="utf-8")
    feed = feed_path.read_text(encoding="utf-8")
    if home.count(ARCHIVE) != 1:
        raise ValueError("The writing archive layout has changed.")
    base = ElementTree.fromstring(feed).findtext("./channel/link").split("#", 1)[0].rstrip("/")
    url = escape(base + route)
    item_pattern = re.compile(r"<item>.*?</item>", re.S)
    old_item = next((m[0] for m in item_pattern.finditer(feed)
                     if ElementTree.fromstring(m[0].replace("content:", "")).findtext("link") == base + route), "")
    listing_pattern = re.compile(r"<li\b[^>]*>(?:(?!</?li\b).)*</li>", re.S)
    link_pattern = re.compile(r'(<a\b[^>]*href="' + re.escape(route) + r'"[^>]*>).*?(</a\s*>)', re.S)
    before_archive, archive = home.split(ARCHIVE, 1)
    archive, after_archive = archive.split("</ul>", 1)
    previous_source = source_path(slug)
    old_source = previous_source.read_text(encoding="utf-8") if previous_source.exists() else None
    new_source = new_page = listing = item = ""

    if note:
        _, title, topic, summary, body, content, mode = note
        new_page = render_page(note, previous_page or TEMPLATE.read_text(encoding="utf-8"))
        new_source = json.dumps({"body": body, "mode": mode, "content": content}, ensure_ascii=False)
        words = re.sub(r"<[^>]+>", " ", content).split()
        minutes = max(1, (len(words) + 199) // 200)
        listing = (
            f'<li>\n                        <a href="{route}" class="note-link">{escape(title)}</a>\n'
            f'                        <span class="link-meta">{escape(topic)} · {minutes} min read</span>\n'
            f'                    </li>'
        )
        date_match = re.search(r"<pubDate>.*?</pubDate>", old_item)
        date = date_match[0] if date_match else (
            f"<pubDate>{format_datetime(datetime.now(timezone.utc), usegmt=True)}</pubDate>"
            if existing is None else ""
        )
        item = (
            f'<item>\n    <title>{escape(title)}</title>\n    <link>{url}</link>\n'
            f'    <guid isPermaLink="true">{url}</guid>\n    <category>{escape(topic)}</category>\n'
            f'    <description>{escape(summary)}</description>\n'
            f'    {date}\n    <content:encoded>{escape(content)}</content:encoded>\n  </item>'
        )

    def update_list(text, replacement):
        return listing_pattern.sub(lambda match: replacement if link_pattern.search(match[0]) else match[0], text)

    if existing is None:
        archive = "\n                    " + listing + archive
    elif link_pattern.search(archive):
        archive = update_list(archive, listing)
    elif note:
        archive = "\n                    " + listing + archive
    if note:
        before_archive = link_pattern.sub(lambda match: match[1] + escape(title) + match[2], before_archive)
        after_archive = link_pattern.sub(lambda match: match[1] + escape(title) + match[2], after_archive)
    else:
        before_archive = update_list(before_archive, "")
        after_archive = update_list(after_archive, "")
    new_home = before_archive + ARCHIVE + archive + "</ul>" + after_archive
    if old_item:
        new_feed = feed.replace(old_item, item, 1)
    elif item:
        first = item_pattern.search(feed)
        offset = first.start() if first else feed.index("</channel>")
        new_feed = feed[:offset] + item + "\n  " + feed[offset:]
    else:
        new_feed = feed
    ElementTree.fromstring(new_feed)
    if note:
        path.parent.mkdir(exist_ok=True)
        previous_source.parent.mkdir(exist_ok=True)
    apply_changes([
        (path, new_page or None, previous_page),
        (home_path, new_home, home),
        (feed_path, new_feed, feed),
        (previous_source, new_source or None, old_source),
    ])
    return route


def apply_changes(changes):
    completed = []
    try:
        for path, value, previous in changes:
            if value == previous:
                continue
            if value is None:
                path.unlink()
            else:
                write(path, value)
            completed.append((path, previous))
    except OSError:
        for path, previous in reversed(completed):
            if previous is None:
                path.unlink()
            else:
                write(path, previous)
        raise


def write(path, value):
    with NamedTemporaryFile(dir=path.parent, delete=False) as temporary:
        staged = Path(temporary.name)
        try:
            temporary.write(value.encode("utf-8"))
            temporary.close()
            if path.exists():
                staged.chmod(path.stat().st_mode & 0o777)
            staged.replace(path)
        finally:
            staged.unlink(missing_ok=True)


def export(destination):
    paths = [ROOT / name for name in ("index.html", "404.html", "feed.xml")]
    for directory in ("notes", "projects", "qualifications", "resume"):
        paths.extend((ROOT / directory).rglob("index.html"))
    paths.extend(path for path in (ROOT / "assets").iterdir()
                 if path.suffix in {".css", ".js", ".pdf", ".webp", ".svg"})
    with ZipFile(destination, "x", ZIP_DEFLATED) as archive:
        for path in sorted(paths):
            if path.is_file() and not path.is_symlink():
                archive.write(path, path.relative_to(ROOT))


def seed_cms(cms):
    existing = {record["slug"] for record in cms.records()}
    for entry in list_notes():
        slug = entry["slug"]
        if slug not in existing:
            cms.save(dict(load_note(slug), status="published"))


def project_record(record):
    slug = record["slug"]
    exists = note_path(slug).is_file()
    if record["status"] == "published":
        return save_note(render(record), existing=slug if exists else None)
    if record["status"] == "archived" and exists:
        return save_note(existing=slug)
    return f"/notes/{slug}/"


def change_cms(cms, note=None, existing=None):
    slug = existing if existing is not None else note[0]
    previous = cms.get(slug)
    if existing is None and (previous or note_path(slug).is_file()):
        raise ValueError("That note URL already exists. Choose a different slug.")
    if existing is not None and (not previous or previous["status"] != "published"):
        raise ValueError("This note is no longer published.")
    if note and slug != note[0]:
        raise ValueError("Published note URLs stay fixed.")
    if note:
        values = dict(zip(("slug", "title", "topic", "summary", "body"), note[:5]))
        values.update(mode=note[6], status="published")
    else:
        values = dict(previous, status="archived")
    record = cms.save(values, previous)
    try:
        return project_record(record)
    except (ValueError, OSError, ElementTree.ParseError):
        try:
            if previous:
                cms.save(previous, record)
            else:
                cms.discard(record)
        except ValueError as error:
            raise ValueError("Site update and PocketBase rollback failed. Check the record and sync again.") from error
        raise


@contextmanager
def content_lock():
    # PocketBase can handle concurrent editor requests. Serialize file writes
    # and their associated CMS changes across the CLI and editor processes.
    with (ROOT / "tools" / ".editor.lock").open("a") as lock:
        if sys.platform == "win32":
            from msvcrt import LK_LOCK, locking

            lock.seek(0)
            locking(lock.fileno(), LK_LOCK, 1)
        else:
            from fcntl import LOCK_EX, flock

            flock(lock, LOCK_EX)
        yield


def editor_request(cms, action, data):
    if action == "preview":
        note = render(data)
        return {"html": f"<h1>{escape(note[1])}</h1><p>{escape(note[3])}</p>{note[5]}"}

    with content_lock():
        if action == "list":
            seed_cms(cms)
            return {"notes": [{"slug": item["slug"], "title": item["title"]}
                              for item in cms.records() if item["status"] == "published"]}
        if action == "load":
            record = cms.get(data["slug"])
            if not record or record["status"] != "published":
                raise ValueError("This note is no longer published.")
            return {key: record[key] for key in ("slug", "title", "topic", "summary", "body", "mode")}
        if action == "publish":
            return {"route": change_cms(cms, render(data), data.get("existing") or None)}
        if action == "remove":
            return {"route": change_cms(cms, existing=data["slug"])}
    raise ValueError("Unknown editor action.")


def run_editor_action(action):
    from pocketbase_cms import PocketBase

    try:
        raw = sys.stdin.buffer.read(512_001)
        if len(raw) > 512_000:
            raise ValueError("Expected a JSON note under 512 KB.")
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError("Expected a JSON object.")
        print(json.dumps(editor_request(PocketBase(), action, data)))
    except (ValueError, KeyError, TypeError, AttributeError, OSError, ElementTree.ParseError) as error:
        print(json.dumps({"error": str(error)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_mutually_exclusive_group(required=True)
    commands.add_argument("--export", type=Path, help="Create a public-only deployment ZIP.")
    commands.add_argument("--check-pocketbase", action="store_true", help="Check authenticated PocketBase access without changing notes.")
    commands.add_argument("--sync-pocketbase", action="store_true", help="Apply PocketBase records to the local site.")
    commands.add_argument("--editor-action", choices=["list", "load", "preview", "publish", "remove"],
                          help=argparse.SUPPRESS)
    options = parser.parse_args()
    try:
        if options.editor_action:
            run_editor_action(options.editor_action)
        elif options.export:
            with content_lock():
                export(options.export)
        else:
            from pocketbase_cms import PocketBase

            cms = PocketBase()
            if options.check_pocketbase:
                count = sum(1 for _ in cms.records())
                print(f"Connected to PocketBase at 127.0.0.1:8090. Read {count} note records.")
            else:
                with content_lock():
                    for record in cms.records():
                        project_record(record)
                print("Applied published and archived PocketBase records to the local site.")
    except (ValueError, OSError) as error:
        parser.exit(1, f"{error}\n")
