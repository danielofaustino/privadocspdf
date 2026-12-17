# No hidden data in the results

## Why

A security review found content that users believed to be gone. pdf-lib copies everything a
page refers to, so a link to a redacted page brought the original page along. Photos kept
their notes (GPS, date, phone) inside the PDF.

## What changes

- `copy-pages.js` hides from pdf-lib, during the copy, every page that was not chosen, its
  annotations and the form fields that do not belong to the chosen pages. Images that the
  content of the page does not name are left out.
- JPEG files are embedded without their notes and without what follows the image. The
  compressed image is copied as it is, so there is no loss.

## Impact

- Links to pages that are no longer in the file stop working. They did not work before.
- Specs: privacy.
