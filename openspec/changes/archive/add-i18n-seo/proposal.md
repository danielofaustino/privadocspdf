# Add i18n (pt/en/es) and SEO

## Why

The product targets Brazilian, English and Spanish-speaking users. A built-in
language switcher widens the audience, and proper SEO metadata makes the tools
discoverable in search engines by feature name.

## What Changes

- Central `i18n.js` with full dictionaries for Portuguese, English and Spanish,
  a `t(key, params)` lookup, language detection (localStorage + navigator), and a
  change listener that re-renders the app.
- Header language switcher using inline SVG flags (emoji flags do not render on
  Windows), with persisted choice and active state.
- All user-facing strings (chrome, home, sidebar, tool names/summaries, tool
  options, progress and result messages, OCR review overlay) go through `t()`.
- SEO: descriptive title and meta description, keywords, Open Graph and Twitter
  cards, `WebApplication` JSON-LD with `featureList`, `robots.txt`, `sitemap.xml`
  and a crawlable `<noscript>` feature list. `<html lang>` follows the language.

## Impact

- New capabilities `i18n` and `seo`.
- Files: `app/js/i18n.js` (new), `app/app.js`, `app/js/core.js`, `app/js/ocr.js`,
  `app/js/tools.js`, `app/js/tools2.js`, `app/index.html`, `app/style.css`,
  `app/robots.txt` (new), `app/sitemap.xml` (new).
