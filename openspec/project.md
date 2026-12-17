# PrivaDocPDF

## Purpose

PrivaDocPDF is a suite of office PDF tools that runs **100% in the browser**.
User files are never uploaded nor stored on a server: all processing (OCR,
editing, conversion, protection) happens on the user's device. The goal is to
offer the usefulness of an "ilovepdf/smallpdf" without the privacy risk of
uploading sensitive documents to the cloud.

Audience: HR, legal, accounting and healthcare teams, and corporate computers
that block software installation.

## Tech Stack

- **Frontend:** HTML, CSS and plain JavaScript (ES modules). No build, no framework.
- **OCR:** Tesseract.js (WebAssembly) + `eng`/`por` language data.
- **PDF:** pdf.js (rendering/reading), pdf-lib (writing/editing) and
  @cantoo/pdf-lib (encryption, loaded on demand by the password tools only).
- **Packaging:** every library is vendored in `app/lib/` — no CDN.
- **Distribution:** web only — a static site (Netlify; GitHub Pages / Vercel also
  work) publishing the `app/` folder, at https://privadocpdf.com.br. The former
  Windows local server (`servidor.ps1` / `INICIAR.bat`) was removed in v0.7.0.

## Project Conventions

- **Interface languages:** Portuguese (default), English and Spanish, via
  `app/js/i18n.js` (`t()`; tool modules can ship strings with `registerStrings()`).
- **Code language:** English everywhere: identifiers, file names, CSS classes,
  translation keys, comments, commits and docs. Portuguese and Spanish live only in
  the text people read (dictionaries, guides, `index.html`), in the public addresses
  (`/juntar-pdf/`) and in `LEGACY_IDS`, which keeps old links working.
- **Privacy is a rule:** no feature may send data outside the browser or
  persist user files (no `localStorage`/`indexedDB` of content, no upload). Any
  exception must be explicit and approved.
- **Dependencies:** new libraries are vendored in `app/lib/`, pinned, checked
  against their published integrity hash and audited (no network, no eval).
- **Accessibility:** honor `prefers-reduced-motion`, keyboard navigation and
  `aria-*` labels.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/), in
  English (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`).

## Releasing

Every feature or fix ships as one version. In the same pull request:

1. OpenSpec: a change in `openspec/changes/<id>/`, merged into the specs and moved to
   `changes/archive/` when done.
2. Version: pick the [SemVer](https://semver.org/) number (while below 1.0.0: new
   feature → minor, fix → patch) and set it in `app/js/version.js`. The footer shows it.
3. `CHANGELOG.md`: a section with that number and date, plus its link at the end.
4. `node scripts/generate-pages.mjs`, then `--check`: it fails if a page or the offline
   list is out of date (any change in `app/` changes the list, so this step comes last)
   or if the version and the changelog disagree.
5. Commit, push, open the pull request and, after the merge, tag `v<version>`.

## Code layout

- `app/index.html` — page shell, SEO metadata, CSP meta.
- `app/<address>/index.html` — one page per tool, **generated**: edit `app/index.html`
  or `scripts/guides.mjs` and run `node scripts/generate-pages.mjs`.
- `app/js/pages.js` — tool id → public address (do not rename addresses), and old ids.
- `app/js/version.js` — the version of the site.
- `app/app.js` — History API router, home page, sidebar, language switcher, support button.
- `app/js/i18n.js` — dictionaries (pt/en/es) and `t()`.
- `app/js/core.js` — utilities, PDF loading and UI components.
- `app/js/cards.js` — chosen files as cards (preview, order, rotate, remove).
- `app/js/preview.js` — file thumbnails and the enlarged view.
- `app/js/sortable.js` — drag to reorder a grid (mouse, touch).
- `app/js/drawer.js` — the tool menu on small screens.
- `app/js/ocr.js` — OCR tool + review.
- `app/js/tools.js` — merge, organize, images, extract text, watermark, numbers.
- `app/js/compress.js` — compress PDF.
- `app/js/tools2.js` — rotate, split, crop, photo → PDF.
- `app/js/tools3.js` — security: redact, sign, password protect, unlock.
- `app/js/tools4.js` + `docx.js` — PDF → Word and fill PDF.
- `app/js/scan.js` — scan documents: camera, page editor, PDF.
- `app/js/scan-image.js` — finds the sheet in a photo, straightens it, applies the effects.
- `app/js/copy-pages.js` — copies pages without anything from the pages left behind.
- `app/js/hidden-data.js` — saves every edited PDF: leaves out what no page uses, tells what
  the PDF carries without showing, and prepares it for a password. Never call `doc.save()`
  directly on a PDF of the user.
- `app/js/security.js` — the security page and its test. Claims must match the site.
- `app/js/install.js` — installing as an app: invitation, iPhone steps, version updates.
- `app/js/install-page.js` — the page that teaches how to install. Must match the app.
- `app/img/` — its animations, **generated** by `scripts/install-demo/render.mjs`.
- `app/sw.js` — service worker: keeps the site (never user files) for offline use.
- `app/files.js` — **generated** list of those files with their hashes.
- `app/manifest.webmanifest`, `app/icons/` — name and icons of the installed app.
- `app/js/zip.js` — ZIP writer (store method).
- `netlify.toml` — publish folder, security headers, content types, caching.
