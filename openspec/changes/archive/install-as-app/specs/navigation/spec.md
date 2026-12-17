# Navigation: delta

## ADDED Requirements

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
