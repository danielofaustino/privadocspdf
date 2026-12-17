# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.21.0] - 2026-12-17

### Security
- Password protect: link addresses, comments, page labels and some form values could be read
  without the password. The text of the pages was always encrypted. Files protected before
  that have links, comments or forms should be protected again from the original.
- Text deleted in another editor, old thumbnails and private data of other programs are no
  longer carried into the files created here.
- Fill printed on the page the values of hidden form fields.
- Merge, Organize, Split and Redact showed the content of hidden layers.

### Added
- After saving, the site tells what the PDF carries without showing: author, attachments,
  hidden comments, hidden fields and automatic code. One button saves it without them.

### Fixed
- Unlock keeps the form, the attachments and the bookmarks, and no longer loses backslashes.
- Password protect refused PDF/A files as damaged. It now protects them and says that the
  new file is no longer PDF/A.

## [0.20.0] - 2026-12-17

### Added
- A page that teaches how to install the app on iPhone, Android and computers, at
  `/instalar/`, with animations of the steps and common questions. The menu, the footer and
  the security page link to it.

### Changed
- OCR starts in Portuguese when the site is in Portuguese. It always started in English.

## [0.19.0] - 2026-12-17

### Added
- The site can be installed as an app on Android, iPhone, iPad and computers, with its own
  icon. An invitation appears after saving a file, with the steps on iPhone.
- It opens and works without a connection after the first visit. Only the files of the site
  are kept on the device, never the documents. OCR needs a connection on first use.
- Installed on iPhone and iPad, results are saved through the Share menu.

### Changed
- Search engines are asked not to quote the message shown when the app does not start.

### Security
- Each stored file is checked against its hash, and a version is used only when complete.

## [0.18.2] - 2026-12-17

### Fixed
- The home page was blank, with only the logo, when something blocked any file of the app,
  as company web filters do. It now says what happened and lists the tools.

### Added
- Security page: a section for IT teams, with what they need to evaluate the site.

## [0.18.1] - 2026-12-17

### Fixed
- Rotate, Split, Watermark, Page numbers, Organize, Crop, Redact and Sign saved a file with
  blank pages when the PDF was protected. They now refuse it and say what to do: unlock it,
  when it has a password, or ask for another version, when its author forbids changes.
- With several files, one that cannot be opened no longer stops the others.
- PDF → Images, Extract text and OCR showed messages in English about protected or damaged
  files.

### Added
- Redact: a notice to redo files with internal links that were redacted before 0.17.1.

## [0.18.0] - 2026-12-17

### Added
- Security page (`/seguranca/`): what stays on the device, what goes over the internet,
  the protections of the site and of Cloudflare, what depends on the user, and a test
  that shows the browser blocking a connection to another site. It opens from the header,
  from the line under every tool, from the home page and from the footer. With files on
  the screen, it opens in another tab.
- `/.well-known/security.txt`, for who finds a flaw.

### Security
- Content-Security-Policy without what the site does not use: scripts from `blob:`,
  connections to `data:` and `blob:`, frames, forms and `<base>`.
- New headers: `Strict-Transport-Security`, `Permissions-Policy` (only the camera, only
  for this site), `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy`.
- `generate-pages.mjs --check` fails if a file in `app/lib/` is not the verified one, or
  if the security policy differs between the page and the headers.

## [0.17.1] - 2026-12-17

### Security
- Redact, Organize and Split: pages left out, or painted black, could stay hidden inside
  the new PDF when another page had a link to them, shared a form with them or used the
  same list of images. Nothing of them is copied now. **Files with internal links that
  were redacted with an earlier version should be redacted again from the original.**
- Images → PDF: the PDF no longer carries the place, the date and the phone recorded in
  the photo, nor the short video some phones store after it. The image is not changed.

### Changed
- Crop: the hint says that the part left out stays in the file, and to use Redact to
  erase it.

## [0.17.0] - 2026-12-17

### Added
- Scan document (`/digitalizar-documento/`): take photos with the camera or choose
  them, and get a clean PDF. The sheet is found in the photo and straightened; the
  corners and sides can be dragged, with a magnifier. Effects: color, black and white,
  gray or original, with a control to darken the writing. Pages can be reordered and
  adjusted again. Everything runs on the device, with no new library.
- Photos dropped on the home page offer "Scan document" first.

### Changed
- Home page: "Scan document" takes the place of "Images → PDF" among the most wanted
  tools. "Images → PDF" stays in the full list.

## [0.16.0] - 2026-12-17

### Added
- The footer shows the version of the site, linked to this changelog.
- `node scripts/generate-pages.mjs --check` also fails when the version and this
  changelog disagree.

### Changed
- The whole codebase is in English: identifiers, file names, CSS classes,
  translation keys and comments. The site looks and works the same, the addresses
  did not change, and old `#/t/<id>` links still open the right tool.
- `scripts/gerar-paginas.mjs` is now `scripts/generate-pages.mjs`, and
  `scripts/guias.mjs` is `scripts/guides.mjs`.
- OpenSpec: the specs are in English and up to date with every shipped change; the
  finished changes were archived.

## [0.15.0] - 2026-12-17

### Added
- The chosen files appear as cards with their first page, name and number of
  pages, on the home page and in every tool that takes more than one file.
- Merge PDFs, Images → PDF and Photo → PDF: numbered cards that can be dragged
  (hold first on a touch screen), moved with ◀ ▶ or sorted by name.
- Merge PDFs: a file can be turned on its card, and is saved that way.
- Click a page to enlarge it and leaf through the PDF. Also in Organize pages.

### Fixed
- Merge PDFs: a password-protected file came out as blank pages. It now says which
  file is protected.
- Photo → PDF: choosing several images at once added only the first one.
- Images → PDF: photos taken with the phone upright came out sideways.
- Organize pages: dragging did not work on touch screens.

## [0.14.0] - 2026-12-16

### Added
- On phones the tool menu follows the finger: it can be dragged closed, flicked
  or reversed halfway.
- Support for the system settings for less transparency and more contrast.

### Changed
- New look, following the `apple-design` skill: system typeface (Public Sans was
  removed), translucent header, larger titles and the drop area as the center of
  the home page.
- Each family of tools has its own color, the same on the home page, in the menu
  and inside the tool.
- Buttons respond on press. On/off options are switches.
- New style for the support button and invitation and for the language flags; the
  links and the options are the same.

### Fixed
- On phones the tool menu was taller than the screen and did not scroll, so the
  last tools could not be reached.

## [0.13.0] - 2026-12-15

### Added
- Drop or choose a file on the home page, then pick what to do with it. A file
  can be dropped anywhere on the page, in every tool.
- "Continue with this file": the saved PDF goes straight to another tool.
- How to check the privacy claim yourself, and a footer with the code, a way to
  report problems and the support links.
- Preview image for links shared on social networks.

### Changed
- New look: Public Sans typeface (bundled), dark blue opening, language codes
  next to the flags. Each tool is listed once on the home page, with a search box.
- Tools show one step at a time: options and the button appear after the file.
- The support button moved from a floating button, which covered the tools, to the
  header. The invitation after a result stands out more and also closes the home page.
- The sidebar appears only inside the tools; the home page has the full list.
- Changing the language keeps the chosen files.
- Where only one PDF is used, choosing another replaces it.

### Fixed
- Offline use: after opening the home page without a connection, tools that read
  PDFs (Word, text, images and others) failed. Their parts are now fetched ahead.
  OCR still needs a connection the first time, and the site now says so.
- Photo to PDF: the camera could stay on after leaving the tool.
- "Download again" stopped working one minute after saving.
- Dropping a file outside the drop area made the browser leave the site.

## [0.12.0] - 2026-12-15

### Added
- PDF to Word (`/pdf-para-word/`): editable `.docx` with paragraphs, bold,
  italics, images and two-column text. Tables become text aligned with tabs.
- Fill PDF (`/preencher-pdf/`): text, check marks, X and today's date on forms.
- "Most wanted" section at the top of the home page, and more search words in
  the menu (e.g. "diminuir", "docx").

### Changed
- Compress PDF now shrinks the images and keeps text and links. A maximum size
  in MB can be chosen. Turning pages into images is an option, no longer the rule.

### Fixed
- Files inside generated ZIPs had an invalid date.

## [0.11.1] - 2026-12-15

### Fixed
- Cloudflare builds of branches and pull requests failed because
  `wrangler.jsonc` had no `previews` block. The published site was not affected.

## [0.11.0] - 2026-12-15

### Added
- One page per tool, with its own address, title, description and how-to guide
  (pt/en/es): `/juntar-pdf/`, `/ocr-pdf/`, `/comprimir-pdf/` and 14 more.
- `scripts/gerar-paginas.mjs` generates those pages and `sitemap.xml`;
  `--check` fails when they are out of date.

### Changed
- Tools open at their own address, still without reloading and still offline.
  Old `#/t/<id>` links are converted.
- Home cards and menu items are real links (open in a new tab, crawlable).
- The host can now see which tool page was opened, as with any page visit. Files
  are still never uploaded.

## [0.10.0] - 2026-12-15

### Added
- After a file is ready, a line under the result offers the support links
  (Pix/card in Portuguese, GitHub Sponsors otherwise). It is never a popup.

### Changed
- On phones, the floating support button appears only on the home page, where it
  does not cover the tool's controls.

## [0.9.0] - 2026-12-15

### Added
- Organize pages: ◀ ▶ buttons to reorder, so it works by touch and keyboard.

### Changed
- Home page shows the tools first; the privacy benefits moved below them.
  Compact two-column cards on phones.
- File pickers say "tap to choose" on touch devices.
- Larger touch targets, and 16 px fields so iOS does not zoom on focus.

### Fixed
- An invalid page range showed "t is not a function" instead of the reason.
- The closed mobile menu cast a shadow on the left edge and could get focus.
- Password tools no longer scroll sideways on narrow phones.

## [0.8.3] - 2026-12-11

### Fixed
- Brand name is now **PrivaDocPDF**, matching the domain privadocpdf.com.br
  (logo, page titles, SEO metadata, PDF creator/producer, README, OpenSpec).
  Internal identifiers (Worker name, language storage key) are unchanged.

## [0.8.2] - 2026-12-11

### Added
- `wrangler.jsonc`: deploy `app/` as Cloudflare Workers static assets (Worker
  `privadocspdf`), with headers from `app/_headers`.

## [0.8.1] - 2026-12-11

### Added
- `app/_headers` with the same CSP, hardening and caching headers as
  `netlify.toml`, so the site can be hosted on Cloudflare Pages (no host badge).

### Changed
- README documents hosting on Cloudflare Pages.

## [0.8.0] - 2026-12-11

### Added
- GitHub Sponsors as the international support option, next to the Mercado
  Pago links (Pix/card, Brazil). The support popover is grouped by region and
  lists the international option first when the UI is in English or Spanish.
- `.github/FUNDING.yml`, so GitHub shows a "Sponsor" button on the repository.

### Changed
- The support button tooltip no longer says it opens Mercado Pago.

## [0.7.0] - 2026-12-11

### Removed
- **BREAKING:** the Windows local app — `INICIAR.bat`, `servidor.ps1` and
  `LEIA-ME.txt` — and the "Close program" button that only worked with it.
  PrivaDocsPDF is now distributed only as a website (https://privadocpdf.com.br).

### Changed
- README rewritten web-first (use online, why it is safe, host your own copy,
  local development over HTTP).
- The `file://` notice now points to the website or to serving `app/` over HTTP.
- JSON-LD `operatingSystem` is `Web`.
- OpenSpec `project.md` and `security` spec rewritten in English for the
  web-only distribution.

## [0.6.0] - 2026-12-11

### Added
- **Protect with password**: AES-256 encryption with password confirmation,
  optional printing/copying/editing restrictions and optional permissions
  password (random when left empty). Already-encrypted files are refused.
- **Unlock PDF**: removes the open password when the user provides it; wrong
  passwords are reported; files with restrictions but no open password are not
  touched. Title, author, subject and keywords are kept.
- Region-aware signature guidance in Sign PDF: Brazil (gov.br / ICP-Brasil),
  Portugal (Chave Móvel Digital), EU (eIDAS trusted lists) and other countries,
  defaulting from the browser locale.
- Vendored dependency `@cantoo/pdf-lib` 2.11.1 (MIT), integrity-checked and
  audited, loaded on demand only by the password tools.

### Changed
- The fixed gov.br notice in Sign PDF became the region selector above.

## [0.5.0] - 2026-12-11

### Added
- **Security** tool group (pt "Segurança", es "Seguridad").
- **Redact PDF**: mark areas by dragging or by searching exact text, CPF, CNPJ or
  e-mail. Marked pages are rasterized with the areas painted black, so the
  content underneath is truly removed; unmarked pages are copied untouched and
  the original metadata is dropped. The saved file is re-checked automatically:
  redacted pages must have no text, and a warning appears if the last searched
  term still occurs.
- **Sign PDF**: visual signature drawn, typed or uploaded (optional white
  background removal), placed by click, movable, resizable, repeatable on every
  page, with optional date; correct on rotated pages. Includes a notice that it
  is a simple electronic signature, with a link to the official gov.br signer.
- `registrar()` in i18n so tool modules ship their own pt/en/es strings.
- SEO: new tools in JSON-LD `featureList`, `<noscript>` list and keywords.

### Changed
- OpenSpec roadmap translated to English and updated with P2 progress.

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

[0.21.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.21.0
[0.20.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.20.0
[0.19.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.19.0
[0.18.2]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.18.2
[0.18.1]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.18.1
[0.18.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.18.0
[0.17.1]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.17.1
[0.17.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.17.0
[0.16.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.16.0
[0.15.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.15.0
[0.14.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.14.0
[0.13.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.13.0
[0.12.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.12.0
[0.11.1]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.11.1
[0.11.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.11.0
[0.10.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.10.0
[0.9.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.9.0
[0.8.3]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.8.3
[0.8.2]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.8.2
[0.8.1]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.8.1
[0.8.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.8.0
[0.7.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.7.0
[0.6.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.6.0
[0.5.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.5.0
[0.4.1]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.4.1
[0.4.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.4.0
[0.3.1]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.3.1
[0.3.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.3.0
[0.2.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.2.0
[0.1.0]: https://github.com/danielofaustino/privadocspdf/releases/tag/v0.1.0
