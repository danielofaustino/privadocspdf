# Navigation Specification

## Purpose

How the user finds the tools and moves between them, on desktop and on phones.
Navigation is purely local (History API); nothing is sent.

## Requirements

### Requirement: Sidebar
Inside the tools, the system SHALL show a sidebar with every tool, grouped by
category, and a shortcut to the home page. On the home page the full list SHALL be
in the page itself, with search.

#### Scenario: Switching tools from the bar
- **WHEN** the user clicks a tool in the sidebar
- **THEN** the system SHALL open that tool and update the address

#### Scenario: Back to the home page
- **WHEN** the user clicks "Home" in the sidebar
- **THEN** the system SHALL show the home page

### Requirement: Active tool
The system SHALL highlight, in the sidebar, the item of the current route.

#### Scenario: Highlight follows the route
- **WHEN** the route changes (from the bar, the cards or the address)
- **THEN** the matching item SHALL be marked as active and the others SHALL NOT

### Requirement: Tool search
The system SHALL offer a search field that filters the tools by name, description
and search words, ignoring accents.

#### Scenario: Filtering by text
- **WHEN** the user types "agua"
- **THEN** only the matching tools ("Marca d'água") SHALL be shown, and groups
  without results SHALL be hidden

#### Scenario: No results
- **WHEN** the term matches no tool
- **THEN** a "no tool found" message SHALL be shown

### Requirement: Responsive navigation
On small screens the system SHALL present the bar as a sliding panel opened by a
button, over a dimmed background, that can also be dragged with the finger.

#### Scenario: Opening on a phone
- **WHEN** the user taps the menu button on a small screen
- **THEN** the panel SHALL slide in over a dimmed background

#### Scenario: Closing
- **WHEN** the user picks a tool, taps the dimmed background, drags the panel away
  or presses Esc
- **THEN** the panel SHALL close

### Requirement: Closed menu is inert
On small screens, the closed navigation menu SHALL NOT be visible nor reachable by
keyboard.

#### Scenario: Tabbing with the menu closed
- **WHEN** the menu is closed and the user moves focus with Tab
- **THEN** focus SHALL NOT land on menu items

### Requirement: Accessible motion
The system SHALL reduce or remove animations when `prefers-reduced-motion` is on.

#### Scenario: Preference for less motion
- **WHEN** the operating system signals `prefers-reduced-motion`
- **THEN** transitions and entrance animations SHALL be off or reduced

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

### Requirement: Tools on the first screen
The home page SHALL let the user start without scrolling, before the explanatory
content.

#### Scenario: Opening the site on a phone
- **WHEN** the home page opens on a 390 × 844 px screen
- **THEN** the drop area SHALL be fully visible without scrolling

### Requirement: Start from the file
The system SHALL accept files on the home page and offer the tools that suit them.

#### Scenario: Dropping a PDF
- **WHEN** the user drops a PDF anywhere on the home page and picks a tool
- **THEN** the tool SHALL open with the file already chosen

### Requirement: Continue with the result
The system SHALL let the user take the saved PDF to another tool without choosing
it again.

#### Scenario: Compress, then sign
- **WHEN** the user compresses a PDF and picks "Sign PDF" under the result
- **THEN** the signature tool SHALL open with the compressed PDF

### Requirement: Visible version
The footer SHALL show the version of the site, linked to the changelog.

#### Scenario: Checking the version
- **WHEN** the user reaches the end of any page
- **THEN** the footer SHALL show the same version as the newest entry of
  `CHANGELOG.md`

### Requirement: Never a blank page
When the app does not start, the page SHALL say so in the three languages, instead of
staying blank, and SHALL NOT show that message while a normal visit loads.

#### Scenario: A file of the app is blocked
- **WHEN** a filter blocks one of the scripts
- **THEN** after a few seconds the page SHALL explain that the tools did not load and that
  a company filter may be the reason

### Requirement: Installable
The site SHALL be installable as an app. The invitation SHALL appear only after a result
and, once closed, SHALL NOT come back.

#### Scenario: Saving on an installed iPhone
- **WHEN** a tool finishes in the app installed on an iPhone or iPad
- **THEN** the result SHALL be offered through the Share menu

### Requirement: Updates without losing work
A new version SHALL replace the stored one by itself, and SHALL NOT reload the page while
the user has files chosen.

#### Scenario: New version during a task
- **WHEN** a version is published while the user has files in a tool
- **THEN** it SHALL be used only after the user leaves that tool or opens the site again

### Requirement: Installation help
The site SHALL have a page, linked from the menu and the footer on every browser, with the
steps to install it on iPhone, Android and computers, starting with the device in use. Its
animations SHALL be replaced by a still image when the user prefers less motion.

#### Scenario: Opening it on an Android phone
- **WHEN** the user opens the page on an Android phone
- **THEN** the Android steps SHALL come first, with a button to install when the browser
  allows it
