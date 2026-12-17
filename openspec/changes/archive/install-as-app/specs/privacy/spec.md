# Privacy: delta

## MODIFIED Requirements

### Requirement: Works offline
After the first visit, the site SHALL open and the tools SHALL work without a connection.
OCR SHALL need a connection only on first use, and the site SHALL say so.

#### Scenario: Opening without a connection
- **WHEN** the user visited the site once and opens it again with the connection off
- **THEN** the home page and the tools SHALL open and work

## ADDED Requirements

### Requirement: Only the site is stored
The offline copy SHALL contain only files published with the site, each checked against its
expected hash. User files and results SHALL NOT pass through it.

#### Scenario: A file changed on the way
- **WHEN** a downloaded file does not match its hash
- **THEN** that version SHALL be refused and the previous one SHALL stay in use
