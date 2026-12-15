# Navigation — delta

## ADDED Requirements

### Requirement: Tools on the first screen
The home page SHALL show tools before the explanatory content, so the user can
start without scrolling.

#### Scenario: Opening the site on a phone
- **WHEN** the home page opens on a 390 × 844 px screen
- **THEN** at least four tools SHALL be fully visible without scrolling

### Requirement: Closed menu is inert
On small screens, the closed navigation menu SHALL NOT be visible nor reachable by
keyboard.

#### Scenario: Tabbing with the menu closed
- **WHEN** the menu is closed and the user moves focus with Tab
- **THEN** focus SHALL NOT land on menu items
