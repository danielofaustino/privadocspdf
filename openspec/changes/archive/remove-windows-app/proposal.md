# Remove the Windows local app (web-only)

## Why

The product now lives at https://privadocpdf.com.br. Keeping a second
distribution (PowerShell server + batch launcher) doubles support and testing
for a channel the owner no longer wants to maintain.

## What Changes

- **BREAKING:** removed `INICIAR.bat`, `servidor.ps1` and `LEIA-ME.txt`.
- Removed the "Close program" button and its `/__encerrar` call (only meaningful
  with the local server) and its strings.
- The `file://` notice now points to the website or to serving `app/` over HTTP.
- JSON-LD `operatingSystem` is now `Web`.
- README rewritten web-first (use online, why it is safe, host your own copy,
  local development with `python3 -m http.server`).
- `.gitattributes`: dropped the CRLF rules that only existed for the Windows
  scripts.

## Impact

- Users of the ZIP + `INICIAR.bat` flow must use the website instead.
- Security headers are now applied only by `netlify.toml` (plus the CSP meta).
