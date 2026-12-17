# Tools: delta

## ADDED Requirements

### Requirement: Scan document
The system SHALL turn photos of paper, taken with the camera or chosen by the user,
into a PDF with one page per photo, entirely on the device.

#### Scenario: Finding the sheet
- **WHEN** a photo shows a sheet on a surface of another color
- **THEN** the frame SHALL start on the corners of the sheet, and the page SHALL come
  out straightened, with the proportions of the paper

#### Scenario: Sheet not found
- **WHEN** no clear sheet is found
- **THEN** the frame SHALL cover the whole photo and the user SHALL be told to drag the
  corners

#### Scenario: Adjusting the edges
- **WHEN** the user moves a corner or a side, by mouse, touch or arrow keys
- **THEN** the frame SHALL follow and SHALL never cross itself

#### Scenario: Black and white
- **WHEN** the user picks "Black and white"
- **THEN** shadows SHALL be removed and the page SHALL be saved with only black and white

#### Scenario: Changing a page later
- **WHEN** the user opens a page that is already in the list
- **THEN** the editor SHALL start from its current edges and effect, and the effect MAY be
  applied to every page
