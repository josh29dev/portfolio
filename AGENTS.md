# Working on the portfolio

The portfolio is a static site. The homepage and RSS feed are at the
workspace root. Published articles live in `notes/<slug>/index.html`. Shared
styles, scripts, and public downloads live in `assets/`.

## Content and preview

- Start PocketBase with `sh tools/pocketbase/serve.sh` and preview the site at
  `http://127.0.0.1:8090/`. The launcher uses the existing local database and
  serves the public site and a superuser-only editor.
- Use `http://127.0.0.1:8090/editor/` for routine note changes. See
  [the setup instructions](tools/README.md) for superuser sign-in. Preserve
  published slugs and keep the article, homepage archive, and RSS feed in sync.
- Keep PocketBase data, API tokens, editor tooling, and unpublished content
  out of public deployments. Build with
  `python3 tools/note_editor.py --export /tmp/portfolio-public.zip` using a
  fresh output path. Deploy the contents of that export.

## Verification and tracking

- Check affected routes and assets, then inspect the public export. For
  editor changes, verify publishing, editing, removal, and RSS output
  against disposable test content or a temporary database.
- Update [CHANGELOG.md](CHANGELOG.md) for user-visible or workflow changes.
  Record outstanding release checks in
  [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md), and mark them complete
  only after checking the deployed build or the relevant local workflow.
- Use normal Git commands when `.git` is writable. In this workspace, the
  local repository lives in `.git-local` because `.git` is read-only. Run
  `git --git-dir=.git-local status --short` from the workspace root.
