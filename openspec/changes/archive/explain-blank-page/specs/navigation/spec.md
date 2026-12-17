# Navigation: delta

## ADDED Requirements

### Requirement: Never a blank page
When the app does not start, the page SHALL say so in the three languages, instead of
staying blank, and SHALL NOT show that message while a normal visit loads.

#### Scenario: A file of the app is blocked
- **WHEN** a filter blocks one of the scripts
- **THEN** after a few seconds the page SHALL explain that the tools did not load and that
  a company filter may be the reason
