# OpenSpec: how to work in this project

This folder follows the [OpenSpec](https://github.com/Fission-AI/OpenSpec)
convention: the **specs** describe the behavior that exists today (the current
truth); the **changes** are proposals that, once implemented and approved, are merged
into the specs and archived. Everything here is written in English. Changes archived
before v0.16.0 may still be in Portuguese; they are kept as written.

## Structure

```
openspec/
  project.md                     Project context (stack, conventions, release steps)
  AGENTS.md                      This guide
  specs/<capability>/spec.md     Current truth, by capability
  changes/<id>/
    proposal.md                  Why, what changes, impact
    tasks.md                     Implementation checklist
    design.md                    (optional) technical decisions
    specs/<capability>/spec.md   Delta: ## ADDED / ## MODIFIED / ## REMOVED
```

## Flow

1. Create a change in `changes/<id>/` with `proposal.md`, `tasks.md` and the delta of
   the affected specs.
2. Implement it, ticking the tasks in `tasks.md`.
3. When it is done, merge the delta into `specs/<capability>/spec.md`, move the change
   to `changes/archive/` and release it (see "Releasing" in `project.md`).

## Requirement format

Each requirement uses the verb **SHALL** and has at least one scenario:

```
### Requirement: Short name
The system SHALL ...

#### Scenario: Use case
- **WHEN** condition
- **THEN** expected result
```
