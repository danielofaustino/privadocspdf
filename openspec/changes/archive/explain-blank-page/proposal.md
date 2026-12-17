# Explain when the app does not start

## Why

A user behind a company filter with browser isolation saw only the logo. Blocking any one
script reproduces it: the home page has no content of its own.

## What changes

- Static content in the page, revealed by CSS after 5 s, and removed when the app starts.
  No script is involved, since scripts are what may be missing.
- A section for IT teams in the security page.

## Out of scope

Getting around the filter. Isolation that forbids uploads and downloads makes the tools
unusable on purpose; only the company can allow the site.

## Impact

- Specs: navigation.
