# Tools Specification

## Purpose

The PDF tools of the suite, each one at its own address (e.g. `/juntar-pdf/`) and
running entirely in the browser.

## Requirements

### Requirement: Searchable PDF (OCR)
The system SHALL turn a scanned PDF into a searchable one, keeping the original image
of each page and adding an invisible text layer.

#### Scenario: Making a searchable PDF
- **WHEN** the user provides a scanned PDF and runs the tool
- **THEN** the saved file SHALL contain the recognized text, selectable and
  searchable

#### Scenario: Reviewing doubtful readings
- **WHEN** the review option is on
- **THEN** the system SHALL highlight the low-confidence words and let the user
  correct them before saving

### Requirement: Merge and organize
The system SHALL merge PDFs and organize pages (reorder, rotate, delete, split and
extract).

#### Scenario: Merging several PDFs
- **WHEN** the user chooses two or more PDFs and sets the order
- **THEN** the system SHALL produce one PDF with the pages in that order

#### Scenario: Reordering, rotating and deleting pages
- **WHEN** the user changes the pages of a PDF in "Organize pages"
- **THEN** the saved PDF SHALL reflect the new order, rotations and deletions

#### Scenario: Password-protected file
- **WHEN** one of the files to merge has a password
- **THEN** nothing SHALL be saved and the message SHALL name that file

### Requirement: Reordering without drag and drop
The system SHALL let the user reorder pages and files with buttons, in addition to
dragging.

#### Scenario: Moving a page by touch
- **WHEN** the user taps ▶ on a page in "Organize pages"
- **THEN** the page SHALL move one position and the saved PDF SHALL follow the new
  order

### Requirement: Preview of the chosen files
Tools that accept several files SHALL show the first page of each one, drawn on the
device itself.

#### Scenario: Choosing files
- **WHEN** the user chooses one or more files
- **THEN** each one SHALL appear with its first page, name and number of pages

#### Scenario: File without a preview
- **WHEN** the file has a password or cannot be read
- **THEN** its card SHALL say so, and the other files SHALL keep their previews

#### Scenario: Enlarging
- **WHEN** the user activates the preview
- **THEN** the file SHALL open in a large view, with all its pages

### Requirement: Visible order
When the order changes the result, the cards SHALL be numbered and reorderable by
mouse, touch and keyboard.

#### Scenario: Dragging a file
- **WHEN** the user drags a card to another position
- **THEN** the numbers SHALL follow, and the final file SHALL come out in that order

### Requirement: Rotate PDF
The system SHALL rotate the pages of a PDF (90° left/right or 180°), optionally only
some pages.

#### Scenario: Rotating every page
- **WHEN** the user picks an angle and runs the tool
- **THEN** the pages of the saved PDF SHALL be rotated by that angle

### Requirement: Split PDF
The system SHALL split a PDF into several files: one page per file or blocks of N
pages, delivered in a ZIP when there is more than one.

#### Scenario: One page per file
- **WHEN** the user picks "one page per file" and runs the tool
- **THEN** the system SHALL create one PDF per page and deliver them in a ZIP

### Requirement: Crop PDF
The system SHALL crop the page margins by values in millimetres, previewing what is
kept.

#### Scenario: Cropping by margins
- **WHEN** the user sets the margins and runs the tool
- **THEN** the visible area (CropBox) of the saved PDF SHALL shrink by those margins

### Requirement: Photo → PDF
The system SHALL create a PDF from photos taken with the device camera or from chosen
images, one image per page.

#### Scenario: PDF from photos
- **WHEN** the user takes or chooses images and runs the tool
- **THEN** the system SHALL produce a PDF with one page per image, upright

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

### Requirement: Conversions
The system SHALL convert between PDF and other formats: images → PDF, PDF → images
(in a ZIP) and text extraction to `.txt`.

#### Scenario: Exporting pages as images
- **WHEN** the user provides a PDF and picks PNG or JPG
- **THEN** the system SHALL create one image per page and deliver them in a ZIP

### Requirement: PDF → Word
The system SHALL create an editable `.docx` with paragraphs, bold, italics and images.

#### Scenario: Scanned PDF
- **WHEN** the PDF contains only images
- **THEN** nothing SHALL be saved and the user SHALL be told to run OCR first

### Requirement: Watermark and page numbers
The system SHALL stamp a watermark text and page numbers on PDFs.

#### Scenario: Adding a watermark
- **WHEN** the user types a text and runs the tool
- **THEN** the text SHALL appear on every page of the resulting PDF

### Requirement: Compress PDF
The system SHALL shrink the images of the PDF while keeping the text selectable, and
SHALL accept a maximum size in MB.

#### Scenario: Chosen limit
- **WHEN** the user picks "Up to 1 MB" and the file can reach that size
- **THEN** the result SHALL have at most 1,000,000 bytes and selectable text

#### Scenario: Nothing to shrink
- **WHEN** the file is already as small as it can be
- **THEN** no file SHALL be saved and the reason SHALL be shown

### Requirement: Fill PDF
The system SHALL let the user place texts, marks and dates on the pages and SHALL save
them as real text.

#### Scenario: Rotated page
- **WHEN** the user writes on a rotated page
- **THEN** the text SHALL come out in the position and direction seen on screen

### Requirement: One step at a time
The tools SHALL show the options and the action button only once there is a file.

#### Scenario: Before and after the file
- **WHEN** the user opens a tool and chooses a file
- **THEN** the options and the button SHALL appear, and the drop area SHALL shrink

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

### Requirement: OCR starts in the language of the site
The document language SHALL start as Portuguese when the site is in Portuguese, and as
English otherwise.

#### Scenario: Site in Portuguese
- **WHEN** the user chooses a file in the OCR tool with the site in Portuguese
- **THEN** the document language SHALL already be Portuguese
