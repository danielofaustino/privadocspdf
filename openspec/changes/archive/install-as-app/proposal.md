# Install as an app

## Why

People use the site on the phone, above all to scan documents, and had to find it again
every time. Opening it in airplane mode is also the clearest proof that files stay there.

## What changes

- Web app manifest, icons and a service worker that stores the site, about 4 MB. The OCR
  files, much larger, are stored on first use.
- The list of files and hashes is generated, so a version is whole or is not used.
- A quiet invitation after a result, and a link in the footer.
- Installed on iPhone and iPad, results go through the Share menu: downloads are not
  reliable there.

## Impact

- Specs: privacy, navigation.
- Any change in `app/` requires regenerating `app/files.js`.
