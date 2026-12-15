# Navigation — delta

## ADDED Requirements

### Requirement: Addresses without reload
Switching tools SHALL update the address and the browser history without reloading
the page, and SHALL keep working offline after the first load.

#### Scenario: Back button
- **WHEN** the user opens a tool from the home page and presses Back
- **THEN** the home page SHALL be shown

#### Scenario: No connection
- **WHEN** the connection drops after the first load and the user opens a tool
- **THEN** the tool SHALL open, without its guide

#### Scenario: Old links
- **WHEN** the user opens `/#/t/juntar`
- **THEN** the merge tool SHALL open at `/juntar-pdf/`
