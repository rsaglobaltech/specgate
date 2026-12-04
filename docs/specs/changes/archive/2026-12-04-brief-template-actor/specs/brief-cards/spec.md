# Delta — brief-cards

## MODIFIED Requirements

### Requirement: REQ-246 — draft explains the front matter it needs

The system SHALL, when `specgate draft` finds the front matter incomplete, say what each of product, surfaces, actors and modules is for, flag an actor left from forja's template (`Customer` as the only actor, with no modules) by naming forja's template as its source, and name `specgate draft --agent "<cmd>"` as the way to have an agent propose them.

#### Scenario: SCN-246a — forja's template, modules empty

- GIVEN `docs/brief.md` with forja's front matter: actor `Customer` and `modules: []`, and the client's text below
- WHEN `specgate draft` runs
- THEN it explains the four fields, says `Customer` is the actor forja's template writes and to keep it only if the brief has customers, and names `specgate draft --agent`

#### Scenario: SCN-246b — Customer among the people the brief names

- GIVEN `docs/brief.md` with actors `Customer` and `Courier` and no modules
- WHEN `specgate draft` runs
- THEN it explains the four fields and says nothing about `Customer` coming from a template

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-246.feature test=tests/unit/brief-cards.test.ts actor=Developer kind=functional -->
