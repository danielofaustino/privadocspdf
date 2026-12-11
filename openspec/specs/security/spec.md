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
(`frame-ancestors 'none'` / `X-Frame-Options: DENY`).

### Requirement: Vendored, verified dependencies
Third-party code SHALL be served from the site itself (`app/lib/`), pinned to an
exact version and checked against its published integrity hash before being
added.
