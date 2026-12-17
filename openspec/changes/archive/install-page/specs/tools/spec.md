# Tools: delta

## ADDED Requirements

### Requirement: OCR starts in the language of the site
The document language SHALL start as Portuguese when the site is in Portuguese, and as
English otherwise.

#### Scenario: Site in Portuguese
- **WHEN** the user chooses a file in the OCR tool with the site in Portuguese
- **THEN** the document language SHALL already be Portuguese
