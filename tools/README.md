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

## Site appearance and credentials

Ink is the default on a first visit. The palette button cycles through the
themes and saves the chosen theme in the browser. The portfolio and editor
share that preference when served from the same origin.

The white favicon with navy JetBrains Mono `Jd` initials lives in
`assets/favicon.svg` and is included in the public export. Both homepage CompTIA Security+ links open the public
Credly badge directly.

## Public export

```sh
python3 tools/note_editor.py --export /tmp/portfolio-public.zip
```

Use a new filename for each export. Deploy only the contents of this ZIP.
It excludes the editor, the CMS database, and unpublished content. Replace the
previous deployed snapshot so removed pages disappear.

## Project waitlists

The project pages submit to the same-origin Cloudflare Worker at
`/api/waitlist`. The Worker saves the project, normalized email address, and
signup timestamp in a private D1 database. Repeat submissions for the same
email and project leave the original row in place. Launch emails are sent
separately.

From the workspace root, create a fresh public ZIP and extract it to a fresh
`portfolio-public` directory. Wrangler serves that directory as static assets.

```powershell
python tools/note_editor.py --export portfolio-public.zip
Expand-Archive portfolio-public.zip portfolio-public
npx wrangler d1 migrations apply WAITLIST --local --config tools/waitlist/wrangler.toml
npx wrangler dev --config tools/waitlist/wrangler.toml
```

Open the URL printed by Wrangler to test submissions. The PocketBase preview
continues to serve the portfolio and editor for content work.

The production Worker route in `tools/waitlist/wrangler.toml` covers
`joshuatex.com/api/waitlist`. The portfolio host serves the project pages and
their assets. The production `WAITLIST` binding points to the
`portfolio-waitlist` D1 database. Apply any pending remote migrations before
deploying the Worker.

```powershell
npx wrangler d1 migrations apply WAITLIST --remote --config tools/waitlist/wrangler.toml
npx wrangler deploy --config tools/waitlist/wrangler.toml
```

After deploy, check the route with a request that creates no signup.

```powershell
curl.exe -i https://joshuatex.com/api/waitlist -H "Accept: application/json"
```

Expect HTTP 405 with `Allow: POST` and a JSON response. If the request returns
404, check that Cloudflare lists `joshuatex.com/api/waitlist` as a route for
`portfolio-waitlist`. Then submit a disposable address from each project page,
confirm one D1 row per project after repeat submissions, and remove the test rows.

Signups can be reviewed in the D1 console or with
`npx wrangler d1 execute WAITLIST --remote --config tools/waitlist/wrangler.toml --command "SELECT project, email, joined_at FROM waitlist_entries ORDER BY joined_at DESC"`.

## Charts in published notes

In Markdown mode, use a Mermaid code fence. For example:

````markdown
```mermaid
pie title Requests by source
    "Local" : 8
    "Cloud" : 5
```
````

The published page displays static HTML first. Select **Load Markdown view**
in **Reading options** to load the Markdown renderer. Mermaid loads on demand
for chart fences. The RSS feed and static HTML include the chart source as a
code block.
