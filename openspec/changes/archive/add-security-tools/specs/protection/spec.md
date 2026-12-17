# Protection Specification (delta)

## ADDED Requirements

### Requirement: True redaction
The system SHALL remove the content under every marked area, so it cannot be
selected, copied or extracted from the output.

#### Scenario: Redacting a CPF found by search
- **WHEN** the user searches the CPF pattern and saves
- **THEN** the pages with marks SHALL contain no extractable text
- **AND** pages without marks SHALL remain unchanged

#### Scenario: A searched term remains
- **WHEN** the user removes some marks of the last searched term and saves
- **THEN** the system SHALL warn that the term still appears and on how many pages

### Requirement: Visual signature
The system SHALL let the user draw, type or upload a signature and place it on
any page, entirely in the browser, and SHALL state that it is not a certified
signature.

#### Scenario: Signing a rotated page
- **WHEN** the user places a signature on a page with `/Rotate 90` and saves
- **THEN** the signature SHALL appear upright, at the chosen position
