# Mobile-first UX, based on Cloudflare traffic

## Why

Cloudflare dashboard, 7-day window read on 2026-12-15 (screenshots supplied by
the product owner):

- ~10.2k requests, mostly automated: one scanner user agent alone made 3.06k,
  `curl` 1.3k, LeakIX about 370.
- `/` got 810 requests but the app's own modules only ~105 each, so the app
  really started **at most ~105 times**.
- iOS + Android made 605 requests. A cold start costs ~13, so phones may account
  for **up to about 46 starts**. This is an estimate with an upper bound, not a
  visitor count, but it is far from the 7% the device chart suggests.

What the dashboard cannot tell: which tool is used (routes live after `#`, which
never reaches the server) or where people give up. The items below therefore come
from using the app at phone and desktop sizes. The traffic only sets the priority.

| Found in the interface | Measure |
|---|---|
| No tool visible on the first screen (phone) | first card at 942 px, screen 844 px |
| Barely any tool visible (desktop) | first card at 734 px, screen 768 px |
| "Organize pages" cannot reorder by touch | only HTML5 drag and drop |
| Wrong page number shows "t is not a function" | reproduced in Rotate |
| Language buttons too small to tap | 28 × 21 px |
| Copy says "drag" and "your computer" on phones | all file pickers, home |
| Closed menu leaks a grey shadow on the left edge | every phone screen |

## What Changes

- Home: short intro, then the tools; the privacy benefits move below them.
  Two-column compact cards on phones.
- Organize pages: ◀ ▶ buttons on each page (touch and keyboard).
- File pickers: "tap to choose" copy when the main pointer is a finger.
- Touch devices: larger targets, and 16 px fields so iOS does not zoom on focus.
- Closed mobile menu: no shadow, and out of the keyboard tab order.
- Fix the page-range error messages.

## Out of scope

- Any analytics script. It would need a CSP exception and an explicit decision.
- Loading the PDF libraries on demand (~340 KB compressed on every first visit).
- Cloudflare settings: `http://` and `www` both answer 200 instead of redirecting.

## Impact

- Specs: `navigation`, `tools`.
- Code: `app/app.js`, `app/style.css`, `app/js/core.js`, `app/js/tools.js`,
  `app/js/i18n.js`.
- Privacy: unchanged. No new request, storage or dependency.
