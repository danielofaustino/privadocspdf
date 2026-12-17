# Privacy Specification

## Purpose

The central promise of the product: the user's documents are processed only in the
browser and never leave the device.

## Requirements

### Requirement: Local processing only
The system SHALL process every user file exclusively in the browser, without sending
its content to any server or external service.

#### Scenario: No upload of user content
- **WHEN** the user processes any file in any tool
- **THEN** the system SHALL NOT send the content of the file over the network to any
  external destination

### Requirement: No persistence of content
The system SHALL NOT store the content of user files between sessions (no
`localStorage`, `indexedDB` or cookies with content).

#### Scenario: Nothing is left after closing the tab
- **WHEN** the user closes the browser tab
- **THEN** no file or processed content SHALL remain stored

### Requirement: Works offline
After the first visit, the site SHALL open and the tools SHALL work without a connection.
OCR SHALL need a connection only on first use, and the site SHALL say so.

#### Scenario: Opening without a connection
- **WHEN** the user visited the site once and opens it again with the connection off
- **THEN** the home page and the tools SHALL open and work

#### Scenario: Connection off on the home page
- **WHEN** the user opens the home page, waits for it to load and turns the
  connection off
- **THEN** converting, organizing, editing and protecting PDFs SHALL work

### Requirement: Camera only while in use
The system SHALL turn the camera off when the user leaves the tool that uses it.

#### Scenario: Leaving with the camera on
- **WHEN** the user turns the camera on and goes to another screen
- **THEN** the camera SHALL be turned off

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

### Requirement: Only the site is stored
The offline copy SHALL contain only files published with the site, each checked against its
expected hash. User files and results SHALL NOT pass through it.

#### Scenario: A file changed on the way
- **WHEN** a downloaded file does not match its hash
- **THEN** that version SHALL be refused and the previous one SHALL stay in use

### Requirement: Told about what does not show
When a saved PDF carries its author, attachments, hidden comments, hidden fields with a
value, automatic code or hidden layers, the system SHALL say so and, except for the layers,
offer to save it without them.

#### Scenario: Author and attachment
- **WHEN** the user signs a PDF that has an author and an attachment
- **THEN** the result SHALL name both and offer a copy without them

### Requirement: No leftovers of other editors
The system SHALL NOT write into a new file content that no page uses any more, old
thumbnails, or private data of other programs.

#### Scenario: Text replaced in another editor
- **WHEN** the original still holds the text as it was before an edit
- **THEN** the new PDF SHALL NOT contain that text

### Requirement: What was hidden stays hidden
Copying or filling pages SHALL NOT make a hidden layer or a hidden field visible.

#### Scenario: Merging a PDF with a hidden layer
- **WHEN** the user merges a PDF that has a layer turned off
- **THEN** the layer SHALL be off in the result
