# Security Specification

## Purpose

Technical guarantees that back the privacy promise in a way third parties (e.g.
the user's IT team) can verify.

## Requirements

### Requirement: Strict Content-Security-Policy
The system SHALL declare a Content-Security-Policy that prevents the browser
from opening connections to any origin other than the site itself.

#### Scenario: External upload blocked
- **WHEN** any script on the page tries to send data to an external domain
- **THEN** the browser SHALL block the connection as a CSP violation

#### Scenario: Local features preserved
- **WHEN** the user runs OCR (WebAssembly) and the other tools
- **THEN** the CSP SHALL allow what belongs to the site (scripts, blob workers,
  WASM, data/blob images) so everything keeps working

### Requirement: CSP in the page and in the HTTP headers
The system SHALL apply the CSP both through a `<meta>` tag and through the HTTP
response headers of the web deployment (`netlify.toml`).

#### Scenario: Auditable by IT
- **WHEN** the IT team inspects the response headers or the HTML
- **THEN** the Content-Security-Policy SHALL be present and readable

### Requirement: Hardening headers
The system SHALL send `X-Content-Type-Options: nosniff`, `Referrer-Policy:
no-referrer` and prevent embedding in other sites' frames
(`frame-ancestors 'none'` / `X-Frame-Options: DENY`). It SHALL also require HTTPS on later
visits, isolate its window from other sites, and forbid every device feature except the
camera.

### Requirement: Vendored, verified dependencies
Third-party code SHALL be served from the site itself (`app/lib/`), pinned to an
exact version and checked against its published integrity hash before being
added. `scripts/generate-pages.mjs --check` SHALL fail when a file there changes without
its hash being updated.

### Requirement: Security page
The system SHALL have a page, in the three languages, that says what protects the
documents, what goes over the internet, and what the site cannot protect. It SHALL claim
only what is true of the published site, and SHALL NOT suggest that Cloudflare certifies it.

#### Scenario: Finding it
- **WHEN** the user is about to choose a file in any tool
- **THEN** a link next to the privacy notice SHALL lead to the page, and files already on
  the screen SHALL NOT be lost

#### Scenario: Testing it
- **WHEN** the user runs the test on the page
- **THEN** the page SHALL try to reach another site, without user data, and SHALL show
  whether the browser blocked it
