# Protection: delta

## ADDED Requirements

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
