# SEO Specification

## Purpose

How the site is made discoverable in search engines by its features, without
compromising the privacy promise.

## Requirements

### Requirement: Descriptive metadata
The system SHALL provide a feature-rich title and meta description, keywords,
Open Graph and Twitter Card tags.

### Requirement: Structured data
The system SHALL include `WebApplication` JSON-LD listing the tools in
`featureList`, declaring the app as free and available in pt/en/es.

#### Scenario: Rich result eligibility
- **WHEN** a search engine parses the page
- **THEN** it SHALL find valid structured data describing the app and its features

### Requirement: Crawlability
The system SHALL ship `robots.txt` and `sitemap.xml`, and a `<noscript>` block
listing the tools so the features are indexable without running JavaScript.
