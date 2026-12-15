# Third-party components / Componentes de terceiros

This project bundles the following open-source components, unmodified, in `app/lib/`.
Este projeto inclui, sem modificações, os seguintes componentes de código aberto em `app/lib/`.

| Component | Version | License | Files |
|---|---|---|---|
| [tesseract.js](https://github.com/naptha/tesseract.js) | 7.0.0 | Apache-2.0 | `app/lib/tesseract/` (see `LICENSE.md`) |
| [tesseract.js-core](https://github.com/naptha/tesseract.js-core) (Tesseract OCR compiled to WebAssembly) | 7.0.0 | Apache-2.0 | `app/lib/tesseract-core/` (see `LICENSE`) |
| [Tesseract trained data](https://github.com/tesseract-ocr/tessdata_best) `eng`, `por` (4.0.0 best_int, via `@tesseract.js-data`) | 4.0.0 | Apache-2.0 | `app/lib/lang/` |
| [PDF.js](https://github.com/mozilla/pdf.js) (`pdfjs-dist`, legacy build) | 6.5.438 | Apache-2.0 | `app/lib/pdfjs/` (see `LICENSE`) |
| [pdf-lib](https://github.com/Hopding/pdf-lib) | 1.17.1 | MIT | `app/lib/pdf-lib/` (see `LICENSE.md`) |
| [@cantoo/pdf-lib](https://github.com/cantoo-scribe/pdf-lib) (pdf-lib fork with encryption; ESM build, used only by Password protect / Unlock) | 2.11.1 | MIT | `app/lib/cantoo-pdf-lib/` (see `LICENSE.md`, provenance and hashes in `VERSION.md`) |
| [Public Sans](https://github.com/uswds/public-sans) (variable font, Latin subset, via `@fontsource-variable/public-sans`) | 5.3.1 | OFL-1.1 | `app/lib/public-sans/` (see `LICENSE`) |

The Apache License 2.0 text is available at https://www.apache.org/licenses/LICENSE-2.0
