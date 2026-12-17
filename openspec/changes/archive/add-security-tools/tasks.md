# Tasks — Add security tools

## Batch 1 (v0.5.0)
- [x] 1. `registrar()` in i18n so a tool module ships its own pt/en/es strings
- [x] 2. Shared page viewer (one page at a time, overlay layer, normalized coords)
- [x] 3. Redact: draw marks, undo/clear, search (text/CPF/CNPJ/e-mail)
- [x] 4. Redact: rasterize marked pages, copy the others, fresh document
- [x] 5. Redact: post-save verification (no text on redacted pages; term warning)
- [x] 6. Sign: draw / type / image (white-background removal), color
- [x] 7. Sign: place, move, resize, remove, repeat on all pages, optional date
- [x] 8. Sign: correct placement on rotated pages
- [x] 9. Legal notice + link to the official gov.br signer
- [x] 10. SEO: JSON-LD featureList, noscript list, keywords
- [x] 11. Browser tests: search, save, verification, warning path, pixel checks,
      rotated page placement, pt/en/es, no console errors, only local requests

## Batch 2 (v0.6.0)
- [x] 12. Evaluate and vendor a crypto library: @cantoo/pdf-lib 2.11.1 (MIT),
      tarball SHA-512 verified, ESM build audited (no network, no eval),
      loaded on demand only by the two tools
- [x] 13. Password protect: AES-256, confirmation, optional restrictions,
      optional permissions password (random when empty), refuses already
      encrypted files
- [x] 14. Unlock: only with the correct open password; refuses to bypass
      restriction-only files; output re-built unencrypted with metadata
      (read through pdf.js)
- [x] 15. Region-aware signature guidance (Brazil gov.br, Portugal CMD, EU
      eIDAS trusted lists, other countries) instead of a gov.br-only notice
- [x] 16. Browser tests: mismatch, AES-256 output opened by pdf.js with/without
      /wrong password, COPY permission removed, unlock wrong/right password,
      restriction-only and unprotected files, metadata kept, lazy loading,
      only local requests, pt/en/es
