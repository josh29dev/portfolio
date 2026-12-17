# Changelog

## Unreleased

- Fixed live waitlist signups by routing `joshuatex.com/api/waitlist` to the Cloudflare Worker.
- Provisioned the portfolio waitlist database in Cloudflare D1 and applied its initial migration.
- Updated the project slides and pages to describe Microask as a private
  personalising browser agent and zVault as a streaming, resumable
  cryptography engine.
- Renamed Medical survey bot to FormForger and removed it from Selected work for now. Microask and ZVault have captioned project slides with a styled scrollbar.
- Set Inter as the default body font, set Manrope for headings, switched monospace to JetBrains Mono, and sharpened corners. Dark themes distinguish headings, links, and emphasis.
- Anchored the Updates heading and made the homepage social icons open and copy their links with confirmation.

### Security

- Rate limit waitlist submissions and reject control characters in note links.

### Added

- A white favicon with navy JetBrains Mono `Jd` initials. The same initials
  appear beside the site name.
- Each project has an early-access waitlist with a two-step signup indicator
  and email storage in Cloudflare D1 when deployed with the Worker.
- The reading controls cycle through three text sizes and remember the
  selected size across portfolio pages.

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

- Notes display static HTML first. **Load Markdown view** in Reading options
  loads Vue and Markstream on request. Mermaid loads on demand for diagrams.

- Selected work uses a responsive grid of linked project cards. Heading
  sizes, focus outlines, and form feedback have been refined.

- Both homepage Security+ links open the public Credly badge directly.
- The theme button uses a palette icon. Ink is the default on a first visit,
  and returning visitors keep their saved theme.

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

- The standalone Security+ certificate page.
- Regenerable local artifacts and an empty directory left by a removed note.
