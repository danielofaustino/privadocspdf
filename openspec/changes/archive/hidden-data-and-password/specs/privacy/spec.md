# Privacy: delta

## ADDED Requirements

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
