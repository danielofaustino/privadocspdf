# Design — Security tools

## Redaction must remove, not cover
Drawing a black rectangle over text leaves the text in the content stream (it
can be selected, copied or extracted). We rasterize each marked page with pdf.js
at a chosen DPI (150/200/300), paint the marks on the canvas, and replace the
page with that image. Trade-off: marked pages lose selectable text and grow in
size; unmarked pages keep their original content.

## Search-based marking
Matches are found per pdf.js text item. Glyph offsets inside an item are measured
with `measureText` using the item's font family (not by character count), and
boxes are padded (~0.3 em) — over-covering is acceptable, leaving a sliver is
not. Matches split across text items are not detected; the user is told to
review visually, and the post-save check warns if the term still appears.

## Signature placement on rotated pages
Positions are kept normalized in the displayed (rotated) page. When saving, the
signature's displayed bottom-left corner is converted with
`viewport.convertToPdfPoint`, and the image is drawn rotated by the page's
`/Rotate`, so it stays upright. Verified pixel-wise on 0° and 90° pages.

## Legal scope of the signature
Brazilian law (Lei 14.063/2020) defines simple, advanced (gov.br) and qualified
(ICP-Brasil) signatures. Ours is simple. Integrating gov.br is not viable (API
for public bodies, OAuth, backend secret, network). A future option is a local
ICP-Brasil A1 (.pfx) PAdES signature.

## Crypto library choice
Candidates: @cantoo/pdf-lib (MIT, pure JS, maintained by a company team, same
API as our pdf-lib) and qpdf compiled to WASM (reference implementation, but a
binary blob from a single-maintainer wrapper). We chose @cantoo/pdf-lib: it is
auditable, needs little integration code and keeps AES-256 as the default. The
tarball was verified against the npm SHA-512 integrity; only the ESM build is
vendored and it is imported dynamically by the two password tools, so the rest
of the app keeps using the original pdf-lib.

## Unlocking without a public "decrypt" API
Saving a document loaded with its password re-encrypts it. Clearing the
internal security fields did not produce an unencrypted file, so the decrypted
pages are copied into a fresh document (public API). Info strings are not
decrypted by this library's getters, so metadata is read through pdf.js with
the same password and copied over. Bookmarks and form fields may be lost; the
UI says so.

## Not a restriction-bypass tool
If a file opens with an empty password (restrictions only), Unlock refuses: we
only remove passwords the user knows.

## Signature validity is regional
gov.br only serves people with a Brazilian gov.br account, so the notice asks
where the signature must be valid. Defaults from the browser locale.
