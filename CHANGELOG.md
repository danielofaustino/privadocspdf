# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.1] - 2026-12-11

### Fixed
- The floating support button no longer overlaps the footer author credit
  when scrolled to the bottom (extra footer bottom padding).

## [0.4.0] - 2026-12-11

### Added
- Multi-tier support button: when more than one payment link is configured, the
  coffee button opens a small popover with the amounts (closes on outside click).

### Changed
- Enabled the support button with a live Mercado Pago payment link (R$ 10).
  R$ 50 and R$ 100 tiers are reserved and appear once their links are pasted.

## [0.3.1] - 2026-12-11

### Added
- Author credit in the footer linking to the GitHub profile
  (`@danielofaustino`), localized in pt/en/es.

## [0.3.0] - 2026-12-11

### Added
- Support button ("Buy me a coffee") that opens an external Mercado Pago
  payment link in a new tab — no backend, no token, CSP untouched. It stays
  hidden until a payment link is configured (`LINK_APOIO` in `app/app.js`).
  Localized in pt/en/es.

## [0.2.0] - 2026-12-11

### Added
- Internationalization (i18n) in Portuguese, English and Spanish, with a flag
  language switcher in the header (SVG flags, persisted in `localStorage`).
- SEO: feature-rich title and meta description, keywords, Open Graph and Twitter
  cards, `WebApplication` JSON-LD with `featureList`, `robots.txt`, `sitemap.xml`
  and a crawlable `<noscript>` feature list.

## [0.1.0] - 2026-12-11

Baseline release (first tagged version).

### Added
- Searchable PDF (OCR) with optional review of low-confidence words, offline and
  fully in the browser (Tesseract + pdf.js + pdf-lib).
- Office tools: merge, organize pages, images→PDF, PDF→images, extract text,
  watermark, page numbers, compress.
- Quick tools: rotate, split, crop and photo→PDF (device camera).
- Sidebar navigation with search and a responsive mobile drawer.
- Content-Security-Policy (meta + HTTP headers) that blocks any external
  connection, plus `nosniff`, `Referrer-Policy` and `frame-ancestors`.
- Windows local server (`servidor.ps1` + `INICIAR.bat`) and static web build.
- Bilingual README, MIT license and OpenSpec documentation.

[0.4.1]: https://github.com/danielofaustino/pdf-ocr-portable/releases/tag/v0.4.1
[0.4.0]: https://github.com/danielofaustino/pdf-ocr-portable/releases/tag/v0.4.0
[0.3.1]: https://github.com/danielofaustino/pdf-ocr-portable/releases/tag/v0.3.1
[0.3.0]: https://github.com/danielofaustino/pdf-ocr-portable/releases/tag/v0.3.0
[0.2.0]: https://github.com/danielofaustino/pdf-ocr-portable/releases/tag/v0.2.0
[0.1.0]: https://github.com/danielofaustino/pdf-ocr-portable/releases/tag/v0.1.0
