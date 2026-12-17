# Refuse protected PDFs

## Why

pdf-lib opens an encrypted PDF without decrypting it. Most tools then saved a file with blank
pages, and the user only found out later.

## What changes

- The check lives where the files are opened (`loadPdfLib`, `openToEdit`, `openPdf` in
  `core.js`), so no tool can forget it.
- `openOrReport` reports a bad file and lets the others go on.
- Redact shows a notice about files made before 0.17.1. Remove it after some months.

## Impact

- Specs: tools.
