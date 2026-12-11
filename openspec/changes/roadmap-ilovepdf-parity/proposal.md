# Roadmap: match and surpass iLovePDF (keeping everything local)

## Why

iLovePDF is the market reference, with ~33 tools. Our edge is doing the same
**without uploading files to the internet**. This document compares what they
offer with what we have and proposes what to add — discarding anything that only
works by sending the file to a server (which would break our promise).

## What we already had (9)

OCR, Merge, Organize (reorder/rotate/delete/split/extract), Images→PDF,
PDF→Images, Extract text, Watermark, Page numbers, Compress.

## What Changes (candidates, by priority)

### P1 — Quick, high value (100% local) — DONE in v0.1.0
- **Rotate PDF**: dedicated tool (previously inside Organize).
- **Split PDF**: dedicated, clearer tool (previously inside Organize).
- **Crop PDF**: adjust the margins / visible area of the pages.
- **Photo → PDF (scan)**: use the phone camera to create a PDF (getUserMedia).

### P2 — Security (reinforce the "private" brand) — IN PROGRESS (`add-security-tools`)
- **Redact (true removal)**: erase sensitive text/images by rasterizing the
  marked pages — removes the content, not just covers it. — DONE (v0.5.0)
- **Sign PDF**: visual signature (draw/type/image) applied locally. — DONE (v0.5.0)
- **Password protect (encrypt)**: needs an in-browser crypto library, vendored
  locally — technical evaluation first.
- **Unlock**: remove a password the user already knows (same library).

### P3 — Feasible conversions with limitations
- **PDF → Word (basic .docx)**: from the text, without complex layout.
- **PDF → Markdown**: heuristic (headings/lists/tables), no AI.
- **Compare PDF**: text diff between two versions.
- **Repair PDF**: try re-saving via pdf-lib to fix problematic files.

## Out of scope (would break "everything local" or are not viable in the browser)
- **Word/PowerPoint/Excel → PDF**: require an Office rendering engine.
- **HTML → PDF from a URL**: would fetch the URL (network) and render it.
- **PDF → PowerPoint/Excel**: unstable structural extraction.
- **PDF/A**: real conformance is hard to guarantee client-side.
- **AI (Summarize, Translate)**: would send the content to a model/server,
  contradicting the promise. Re-evaluate only with a viable local (WASM) model.
- **gov.br signature integration**: the gov.br signing API is offered to public
  bodies, needs OAuth + a backend secret + network. We link to the official
  signer instead.

## Impact

- Each approved item becomes its own change, with implementation and tests.
- "Password protect" requires a decision on a vendored crypto library.
