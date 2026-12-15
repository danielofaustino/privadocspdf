# One page per tool

## Why

- The whole site has a single URL. Tools live at `#/t/<id>`, which search engines
  treat as the same page, so a search for "juntar PDF" has nothing to land on.
- The server never receives what follows `#`, so the Cloudflare dashboard cannot
  show which tools people open.

## What Changes

- Each tool gets a static page with its own title, description, canonical URL and
  a short "how to use" guide: `/juntar-pdf/`, `/ocr-pdf/`, `/comprimir-pdf/`...
- The pages are generated from `app/index.html` by `scripts/gerar-paginas.mjs`
  and committed. Hosting still needs no build.
- The app switches tools in place with the History API. Old `#/t/<id>` links keep
  working.
- `sitemap.xml` lists every page; home cards and the menu are real links.

## Decisions

- **No full reload between tools.** The product promises to work offline after the
  first load, and a reload would break that.
- **Guides live in the pages, not in the JavaScript.** When a tool is opened from
  inside the app, its page is fetched to show the guide. Offline, the guide is
  simply left out.
- **Tool pages default to Portuguese**, matching their address and content, unless
  the visitor chose another language. The guides exist in pt/en/es.

## Privacy

User files are untouched: still no upload and no third party, cookie or script,
and the CSP is unchanged. What does change: the host now sees the *name of the
tool* that was opened, as with any page visit. Before, it saw only `/`.

These counts are page openings, not finished jobs, and include robots.

## Out of scope

- English and Spanish addresses (`/en/merge-pdf/`) with `hreflang`.
