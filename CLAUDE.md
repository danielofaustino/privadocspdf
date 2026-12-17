# PrivaDocPDF: rules for working here

Read `openspec/project.md` first: stack, conventions, code layout and release steps.

- **Privacy comes first.** User files never leave the browser and are never stored. No
  outside requests, no CDN, no analytics. New libraries are vendored in `app/lib/`.
- **English in the repository:** identifiers, file names, CSS classes, translation keys,
  comments, commits, OpenSpec and changelog. Only text people read is translated
  (pt/en/es, always the three), and the public addresses stay in Portuguese.
- **Commits:** Conventional Commits, in English, always as
  `Daniel Faustino <danielofaustino@proton.me>`, never a work email.
- **Every feature or fix is a release:** OpenSpec change, version in `app/js/version.js`,
  `CHANGELOG.md`, regenerated pages, commit, push and pull request. Steps in "Releasing",
  in `openspec/project.md`.
- **Before pushing:** `node scripts/generate-pages.mjs --check` passes and the changed
  tools were tried in a browser, on a desktop and a phone size.
- **Design:** follow the look of the existing tools; reuse the components in
  `app/js/core.js` and the variables at the top of `app/style.css`.
- Merging into `main` publishes the site. Ask before merging.
