# Protection Specification

## Purpose

Tools that protect the content of a document — removing sensitive data and
signing — without the file ever leaving the browser.

## Requirements

### Requirement: True redaction
The system SHALL remove the content under every marked area, so it cannot be
selected, copied or extracted from the output. Marked pages are rasterized with
the areas painted black; unmarked pages are copied untouched; the original
metadata is not carried over.

#### Scenario: Redacting a CPF found by search
- **WHEN** the user searches the CPF pattern and saves
- **THEN** the pages with marks SHALL contain no extractable text
- **AND** pages without marks SHALL remain unchanged

#### Scenario: A searched term remains
- **WHEN** the user removes some marks of the last searched term and saves
- **THEN** the system SHALL warn that the term still appears and on how many pages

### Requirement: Search-assisted marking
The system SHALL find and mark exact text (case-insensitive), CPF, CNPJ and
e-mail patterns, and SHALL tell the user to review the marks visually.

### Requirement: Visual signature
The system SHALL let the user draw, type or upload a signature and place, move,
resize, remove and repeat it on pages, with an optional date, entirely in the
browser.

#### Scenario: Signing a rotated page
- **WHEN** the user places a signature on a page with `/Rotate 90` and saves
- **THEN** the signature SHALL appear upright, at the chosen position

### Requirement: Honest legal scope
The system SHALL state that the visual signature is a simple electronic
signature and SHALL link to the official gov.br signer for legally binding
signatures.
