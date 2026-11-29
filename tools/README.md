# Portfolio and private note editor

From the portfolio directory, install the Markdown dependency in your Python
environment if needed, then start PocketBase.

```sh
python3 -m pip install Markdown
sh tools/pocketbase/serve.sh
```

Open the [portfolio](http://127.0.0.1:8090/) or the
[private editor](http://127.0.0.1:8090/editor/). The launcher uses your existing
PocketBase database. If PocketBase is already running, stop it first to load
the editor routes. PocketBase handles all HTTP requests. It invokes the
Python note processor for editor actions.

Sign in to the [PocketBase dashboard](http://127.0.0.1:8090/_/). Under
**Collections → _superusers**, select your account and use **Impersonate** to
generate an auth token. Paste that token into the editor sign-in form. Only
PocketBase superusers can load the editor, its assets, and its API actions.
Use **Sign out of editor** when finished.

Write in Markdown or use the formatting toolbar and preview. The browser saves
drafts locally for your editor account. The first load imports existing notes
that are missing from the PocketBase collection. **Publish to local site**
creates the note and updates the homepage archive and RSS feed. New notes
cannot overwrite an existing URL.

Use **Published notes** to select an existing note. **Edit selected note**
loads it, and **Save changes** updates the page, archive, and RSS at the same
URL. Older notes without Markdown source open in HTML source mode.
**Remove selected note** asks for confirmation, then archives the record
and removes the page, homepage entry, and RSS item. Reload the portfolio
to see local changes.

## Dashboard changes

In PocketBase, you can create a note as a `draft`, set it to `published`
to include it in the site, or set it to `archived` to remove the page. Keep
published slugs fixed. To apply dashboard changes to the site, read the
superuser token into your zsh session and run the sync command.

```zsh
read -rs 'PORTFOLIO_POCKETBASE_TOKEN?PocketBase token: '
export PORTFOLIO_POCKETBASE_TOKEN
python3 tools/note_editor.py --sync-pocketbase
```

With the token exported, `python3 tools/note_editor.py --check-pocketbase`
also checks authenticated access without changing notes.

## Public export

```sh
python3 tools/note_editor.py --export /tmp/portfolio-public.zip
```

Use a new filename for each export. Deploy only the contents of this ZIP.
It excludes the editor, the CMS database, and unpublished content. Replace the
previous deployed snapshot so removed pages disappear.
