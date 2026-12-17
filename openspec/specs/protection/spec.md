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
signature and SHALL point to the official route for a certified signature in
the region the user selects (Brazil: gov.br / ICP-Brasil; Portugal: Chave Móvel
Digital; EU: eIDAS trusted lists; other countries: a locally recognized
certified provider). The initial region SHALL follow the browser locale.

### Requirement: Password protection
The system SHALL encrypt PDFs with AES-256 using a password confirmed twice,
with optional printing, copying and editing restrictions, without the password
or the file leaving the browser.

#### Scenario: Opening a protected file
- **WHEN** a protected file is opened without the password or with a wrong one
- **THEN** it SHALL NOT open
- **AND** with the right password it SHALL open with its content and metadata

### Requirement: Unlock only with a known password
The system SHALL remove the open password only when the user provides it, and
SHALL NOT remove restrictions from files that have no open password.

#### Scenario: Wrong password
- **WHEN** the user provides a wrong password
- **THEN** the system SHALL report it and produce no file

### Requirement: Nothing readable without the password
A protected PDF SHALL NOT contain, readable without the password, any text, link address,
comment, form value, title, attachment or name of a signer.

#### Scenario: Link written inside the page
- **WHEN** the user protects a PDF whose pages hold links and comments
- **THEN** neither SHALL be found by reading the bytes of the protected file

#### Scenario: PDF/A or digitally signed
- **WHEN** the original is PDF/A or has a digital signature
- **THEN** the file SHALL be protected and the system SHALL say what it no longer is

### Requirement: Unlocking keeps the document whole
The unlocked PDF SHALL keep the form, attachments, bookmarks, links and document data.

#### Scenario: Protect and unlock
- **WHEN** a PDF is protected and then unlocked with the password
- **THEN** its pages SHALL look the same and its form and attachments SHALL still be there
