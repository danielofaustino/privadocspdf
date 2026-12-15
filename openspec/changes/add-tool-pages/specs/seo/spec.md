# SEO — delta

## ADDED Requirements

### Requirement: One address per tool
Every tool SHALL have its own page, with a unique title, description, canonical
URL and usage guide present in the HTML, and SHALL be listed in `sitemap.xml`.

#### Scenario: Arriving from a search
- **WHEN** someone opens `/juntar-pdf/` directly
- **THEN** the merge tool SHALL open, ready to use

#### Scenario: Adding a tool
- **WHEN** a tool changes and the pages are not regenerated
- **THEN** `node scripts/gerar-paginas.mjs --check` SHALL fail
