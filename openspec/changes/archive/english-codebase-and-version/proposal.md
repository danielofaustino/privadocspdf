# English codebase and visible version

## Why

The code mixed Portuguese identifiers with English comments, commits and docs, which
makes it harder to contribute to a public repository. The version existed only in git
tags, and two releases had gone out without one.

## What changes

- Identifiers, file names, CSS classes, translation keys and comments are in English.
- `app/js/version.js` holds the version; the footer shows it.
- The changelog gets the missing releases (0.14.0, 0.15.0), and the page generator
  checks that the version and the changelog agree.
- The release steps are written down in `openspec/project.md`.

## Impact

- No change in behavior or appearance. Kept on purpose: the public addresses, the text
  people read, the key that stores the chosen language, and old `#/t/<id>` links.
- Specs: navigation (visible version).
