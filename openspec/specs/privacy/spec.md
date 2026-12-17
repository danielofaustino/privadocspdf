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
Once the page is loaded, the tools SHALL work without a connection. OCR SHALL need a
connection only on first use, and the site SHALL say so.

#### Scenario: Connection off on the home page
- **WHEN** the user opens the home page, waits for it to load and turns the
  connection off
- **THEN** converting, organizing, editing and protecting PDFs SHALL work

### Requirement: Camera only while in use
The system SHALL turn the camera off when the user leaves the tool that uses it.

#### Scenario: Leaving with the camera on
- **WHEN** the user turns the camera on and goes to another screen
- **THEN** the camera SHALL be turned off
