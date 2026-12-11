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
