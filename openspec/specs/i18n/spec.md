# i18n Specification

## Purpose

How the interface is offered in multiple languages, entirely client-side.

## Requirements

### Requirement: Multilingual interface
The system SHALL present the entire interface in Portuguese, English and Spanish.
All user-facing text SHALL come from a translation layer (`t()`), never hardcoded
in the views.

#### Scenario: Switch language from the header
- **WHEN** the user clicks a language flag
- **THEN** the chrome, home, sidebar, tool pages and messages SHALL update to that
  language without a full page reload

### Requirement: Language detection and persistence
The system SHALL pick the initial language from a stored preference, falling back
to the browser language and then Portuguese, and SHALL persist the user's choice
locally.

#### Scenario: Returning visitor
- **WHEN** the user returns after choosing a language
- **THEN** the site SHALL open in that language

### Requirement: Document language attribute
The system SHALL keep `<html lang>` in sync with the active language.

### Requirement: Flags render everywhere
The system SHALL use inline SVG flags for the switcher, so they render on all
platforms (including Windows, where emoji flags do not show).
