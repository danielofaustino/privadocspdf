# Scan document

## Why

"Photo → PDF" puts the photo in the PDF as it is: crooked, with the table around it and
with shadows. People expect what a scanner app does, but those apps usually send the
document to a server or ask for an account.

## What changes

- New tool at `/digitalizar-documento/`: camera or photos, edges, effect, PDF.
- The file picker can hand files over to a tool (`onFiles`), and the cards can open an
  editor (`onOpen`) and swap a file (`replace`).

## Decisions

- **No library.** OpenCV would add about 8 MB for what fits in one small module: the sheet is the
  largest bright (or dark) area with four sharp sides; the perspective is undone with the
  real proportions of the paper (Zhang & He).
- **Camera:** on phones the button opens the camera app, which takes far better photos
  than a video frame. On computers the webcam is shown in the page.
- **Black and white** is stored with one bit per pixel: about 60 KB per page, with sharp
  letters.

## Impact

- Privacy: no request and no storage; the camera is turned off on leaving the tool.
- Specs: tools.
