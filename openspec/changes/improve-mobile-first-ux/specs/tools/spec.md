# Tools — delta

## ADDED Requirements

### Requirement: Reordering without drag and drop
The system SHALL let the user reorder pages with buttons, in addition to dragging.

#### Scenario: Moving a page by touch
- **WHEN** the user taps ▶ on a page in "Organize pages"
- **THEN** the page SHALL move one position and the saved PDF SHALL follow the
  new order

### Requirement: Instructions match the input device
File pickers SHALL tell touch users to tap, not to drag or click.

#### Scenario: Choosing a file on a phone
- **WHEN** the main pointer of the device is a finger
- **THEN** the picker SHALL say "tap to choose"

### Requirement: Understandable page-range errors
An invalid page range SHALL produce a translated message explaining the problem.

#### Scenario: Page that does not exist
- **WHEN** the user asks for page 99 of a 3-page PDF
- **THEN** the message SHALL say the page does not exist and how many there are
