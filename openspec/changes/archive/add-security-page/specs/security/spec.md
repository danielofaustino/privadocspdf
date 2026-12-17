# Security: delta

## ADDED Requirements

### Requirement: Security page
The system SHALL have a page, in the three languages, that says what protects the
documents, what goes over the internet, and what the site cannot protect. It SHALL claim
only what is true of the published site, and SHALL NOT suggest that Cloudflare certifies it.

#### Scenario: Finding it
- **WHEN** the user is about to choose a file in any tool
- **THEN** a link next to the privacy notice SHALL lead to the page, and files already on
  the screen SHALL NOT be lost

#### Scenario: Testing it
- **WHEN** the user runs the test on the page
- **THEN** the page SHALL try to reach another site, without user data, and SHALL show
  whether the browser blocked it
