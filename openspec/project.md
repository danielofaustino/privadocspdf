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
  `app/js/i18n.js` (`t()`; tool modules can ship strings with `registrar()`).
  Code identifiers stay in Portuguese, following the existing code.
- **Privacy is a rule:** no feature may send data outside the browser or
  persist user files (no `localStorage`/`indexedDB` of content, no upload). Any
  exception must be explicit and approved.
- **Dependencies:** new libraries are vendored in `app/lib/`, pinned, checked
  against their published integrity hash and audited (no network, no eval).
- **Accessibility:** honor `prefers-reduced-motion`, keyboard navigation and
  `aria-*` labels.
- **Process:** English Conventional Commits; SemVer with `CHANGELOG.md` and git
  tags for every feature/fix; OpenSpec written in English.

## Code layout

- `app/index.html` — page shell, SEO metadata, CSP meta.
- `app/<address>/index.html` — one page per tool, **generated**: edit `app/index.html`
  or `scripts/guias.mjs` and run `node scripts/gerar-paginas.mjs`.
- `app/js/paginas.js` — tool id → public address (do not rename addresses).
- `app/app.js` — History API router, home page, sidebar, language switcher, support button.
- `app/js/i18n.js` — dictionaries (pt/en/es) and `t()`.
- `app/js/core.js` — utilities, PDF loading and UI components.
- `app/js/cartoes.js` — chosen files as cards (preview, order, rotate, remove).
- `app/js/previa.js` — file thumbnails and the enlarged view.
- `app/js/ordenar.js` — drag to reorder a grid (mouse, touch).
- `app/js/ocr.js` — OCR tool + review.
- `app/js/tools.js` — merge, organize, images, extract text, watermark, numbers, compress.
- `app/js/tools2.js` — rotate, split, crop, photo → PDF.
- `app/js/tools3.js` — security: redact, sign, password protect, unlock.
- `app/js/zip.js` — ZIP writer (store method).
- `netlify.toml` — publish folder, security headers, content types, caching.
