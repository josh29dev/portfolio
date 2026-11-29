# Changelog

## Unreleased

### Added

- Theme and font selectors in the editor share appearance preferences with the
  portfolio on the same origin.

- A résumé PDF download on the résumé page.
- A private Markdown editor with preview, autosave, and controls to publish,
  edit, and remove notes. Publishing updates the note page, homepage, and RSS.
- PocketBase as an optional content store, with a notes migration, an
  authenticated connection check, and a dashboard-to-site sync command.
- A PocketBase launcher that serves the local portfolio from an allowlist of
  public routes.
- Repository instructions and a production readiness checklist.

### Changed

- The Security+ certificate page displays the Credly-hosted badge and links
  to the public credential for verification.

- The editor places note details and live preview in the main workspace, with
  writing, note management, and publishing controls in a left sidebar.

- PocketBase now serves the writing editor and requires a valid superuser
  session for editor pages, assets, and actions. The separate Python HTTP
  server was removed.

- List links appear without brackets and underline on hover. Keyboard focus
  retains its visible outline.
- The public ZIP exports site files only. It excludes the editor, its source,
  and PocketBase data.

### Removed

- Regenerable local artifacts and an empty directory left by a removed note.
