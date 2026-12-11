# SEO Specification (delta)

## ADDED Requirements

### Requirement: Search engine metadata
The system SHALL expose metadata that lets search engines index the site and its
features: title, description, Open Graph/Twitter cards and structured data.

#### Scenario: Crawler reads the features
- **WHEN** a crawler loads the page
- **THEN** it SHALL find the tool list in structured data and in a `<noscript>` block
