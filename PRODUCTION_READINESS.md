# Production readiness

**Status:** The waitlist Worker is live and signup storage is verified. The
remaining portfolio release checks are tracked below.

## Verified locally

- [x] The three project pages loaded from the Wrangler preview. Repeat
  signups produced one D1 entry per project in the disposable database.
- [x] PocketBase 0.42.3 applied the `portfolio_notes` migration, and a
  temporary database passed record create, read, update, and delete checks.
- [x] PocketBase's JavaScript runtime passed public-route, redirect, missing
  file, and private-file exclusion checks. Live HTTP remains to be checked.
- [x] Editor publish, edit, and remove operations updated the note, homepage,
  and RSS in a temporary copy. Database-backed editor operations were tested
  with a simulated PocketBase connection.
- [x] The public ZIP contains the site and résumé PDF and excludes private
  tooling and PocketBase data.

## Before deployment

- [ ] Confirm the palette button cycles themes and Ink loads on a first visit.
- [ ] Confirm the white favicon with navy Jd initials appears in deployed browser tabs.
- [ ] Verify the project slides, stable Updates heading, and clipboard controls in desktop and mobile browsers.
- [ ] Verify a deployed note loads renderer modules only after Load Markdown
  view is selected. Check a Mermaid chart and confirm the static article
  remains readable with JavaScript disabled or the CDN blocked.

- [ ] Verify that the deployed waitlist returns HTTP 429 when the signup
  limit is exceeded and accepts submissions again after the limit resets.

- [x] Provision the `portfolio-waitlist` D1 database and apply its migration.
- [x] Deploy the waitlist Worker with the public export. Verify signup and
  repeat signup on `joshuatex.com/api/waitlist` for each project, confirm one
  row per project in D1, and remove the disposable entries.
- [ ] Verify the project cards, text-size control, and signup form with a
  keyboard and mobile browser, including error recovery and confirmation.
- [ ] Confirm the production host and public URL. The export workflow is
  ready for static hosting. PocketBase currently binds to localhost and also
  hosts the CMS API and admin dashboard.
- [ ] On a machine that allows TCP sockets, launch PocketBase with
  `sh tools/pocketbase/serve.sh`. Confirm the homepage, a note, the RSS feed,
  and the résumé PDF load over HTTP, and that private workspace paths return
  404.
- [ ] With a valid token, run
  `python3 tools/note_editor.py --check-pocketbase`. Start the editor in
  at `/editor/` and use a disposable note to test publish, edit, and remove.
  Confirm the dashboard, browser preview, homepage, and RSS agree.
- [ ] Verify that anonymous requests and regular PocketBase user tokens cannot
  load editor assets or run editor actions. Verify that a superuser can sign
  in and that sign-out and token expiry revoke access.
- [ ] Check the public site on a narrow and wide viewport. Verify keyboard
  navigation, list links, and the résumé download in the browser.
- [ ] Confirm the RSS site URL, self link, and item URLs match the final
  production origin. Inspect the final ZIP for private files and test content.
- [ ] Save the last known good public artifact or confirm the host supports
  reverting to it. Confirm that deployment replaces the previous snapshot so
  removed pages disappear.

## Deployment verification

- [ ] Deploy the approved public artifact. Verify HTTPS, the homepage,
  representative project and note routes, RSS, and the résumé download.
- [ ] Verify that both homepage Security+ links open the public Credly badge
  and that the former certificate page and image URL return 404.
- [ ] Check that removed pages and private routes are unavailable on the
  public host. Roll back to the previous artifact if a release check fails.
