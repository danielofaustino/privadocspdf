# Tools: delta

## ADDED Requirements

### Requirement: Protected or damaged PDFs
The system SHALL NOT save a file made from a PDF whose content it could not read, and
SHALL say, in the language of the user, which file was refused and what to do.

#### Scenario: PDF with a password
- **WHEN** a PDF that needs a password is used in a tool other than Unlock
- **THEN** it SHALL be refused, pointing to Unlock PDF

#### Scenario: PDF whose author forbids changes
- **WHEN** a PDF that opens without a password, but has restrictions, is used in a tool
  that changes it
- **THEN** it SHALL be refused, before the user starts working on it, without suggesting
  Unlock PDF, which does not remove restrictions

#### Scenario: One bad file among several
- **WHEN** a tool that handles the files one by one receives a file it cannot open
- **THEN** the other files SHALL still be processed
