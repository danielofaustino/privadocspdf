# Privacy: delta

## ADDED Requirements

### Requirement: Nothing hidden in the result
The system SHALL NOT leave, inside a file it creates, content the user removed or
information the user cannot see and was not told about.

#### Scenario: Page left out or redacted
- **WHEN** a page is redacted, deleted or split off, and another page links to it, shares
  a form with it or uses the same list of images
- **THEN** the new PDF SHALL NOT contain the text, images or field values of that page

#### Scenario: Data recorded in a photo
- **WHEN** a photo becomes a PDF
- **THEN** the PDF SHALL NOT contain the place, date, device or extra files recorded in
  the photo

#### Scenario: Cropping
- **WHEN** the user crops a PDF
- **THEN** the system SHALL say that the part left out stays in the file
