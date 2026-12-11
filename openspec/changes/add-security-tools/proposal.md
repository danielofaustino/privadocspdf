# Add security tools (Redact, Sign, Password protect, Unlock)

## Why

Our audience chooses PrivaDocsPDF because files never leave the device. The
security group turns that promise into features: removing sensitive data for
real, signing without uploading, and protecting files with a password.

## What Changes

- New sidebar group **Security** (pt "Segurança", es "Seguridad").
- **Redact PDF** (batch 1, v0.5.0): mark areas by dragging or by searching an
  exact text / CPF / CNPJ / e-mail pattern. Marked pages are rasterized with the
  areas painted black, so the underlying text and images are gone. Unmarked
  pages are copied untouched. The output is built in a fresh document, so the
  original metadata is not carried over. After saving, the result is re-opened
  and checked: redacted pages must contain no text, and the last searched term
  must not remain anywhere (otherwise a warning is shown).
- **Sign PDF** (batch 1, v0.5.0): visual (simple electronic) signature — draw,
  type (local fonts only) or upload an image (optional white-background removal).
  Place it by clicking, drag to move, resize from the corner, repeat on every
  page, optional date. Works on rotated pages. A notice explains it is not a
  certified signature and links to the official gov.br signer.
- **Password protect / Unlock** (batch 2): pending the choice of a vendored
  crypto library (pdf-lib does not encrypt).

## Impact

- New capability `protection`.
- Files: `app/js/tools3.js` (new), `app/js/i18n.js` (`registrar()` to let a tool
  module ship its own strings), `app/app.js`, `app/style.css`, `app/index.html`
  (SEO).
- No new dependency in batch 1. CSP unchanged: no external request is made; the
  gov.br link is a plain navigation opened in a new tab.
