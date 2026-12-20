# Delta — change-lifecycle

## ADDED Requirements

### Requirement: REQ-970 — A comment inside a scenario does not hide its steps

The system SHALL keep reading the steps of a scenario after an HTML comment, of one line or several, and SHALL keep that comment in the requirement's text; a comment that no line closes before the next heading is read as prose.

> Agents tie a scenario to its tag with a comment under the title; the steps below it were read as the requirement's text.

#### Scenario: SCN-970a — A comment under the title

- GIVEN a delta whose scenario has `<!-- SCN-050a -->` between its title and its three steps
- WHEN the delta is validated
- THEN the scenario has three steps and no finding is reported

#### Scenario: SCN-970b — A comment of several lines between two steps

- GIVEN a scenario with a comment of three lines between its GIVEN and its WHEN
- WHEN the delta is read
- THEN the scenario has its three steps, and no line of the comment is a step

#### Scenario: SCN-970c — Archiving a commented scenario

- GIVEN a delta whose scenario has a comment under its title
- WHEN the delta is applied to its capability
- THEN the capability's scenario has the three steps, and the comment is in the file

<!-- specgate:trace status=Implemented feature=features/change-lifecycle/REQ-970.feature actor=Agent kind=functional -->

### Requirement: REQ-971 — A step that is not read says why

The system SHALL, when `change validate` finds a scenario with step keywords in bold, say that the bold is the cause and to write them without it; SHALL report a scenario with no steps once, with no finding for the missing When or Then; and SHALL give each `change_not_approvable` the fix of the rule that found it.

> One mistake gave up to three errors per scenario, all with the same advice: "Fix it before review".

#### Scenario: SCN-971a — Keywords in bold

- GIVEN a change whose scenario has the steps `- **GIVEN** …`, `- **WHEN** …` and `- **THEN** …`
- WHEN an agent runs `specgate change validate`
- THEN one `change_not_approvable` names the bold and says to write `- GIVEN …` without it

#### Scenario: SCN-971b — A scenario with no steps

- GIVEN a change whose scenario has only a sentence of prose
- WHEN an agent runs `specgate change validate`
- THEN `scenario_without_steps` is the only finding about that scenario

#### Scenario: SCN-971c — A missing When

- GIVEN a change whose scenario has a GIVEN and a THEN
- WHEN an agent runs `specgate change validate`
- THEN `change_not_approvable` says to add a `When` step naming the action

<!-- specgate:trace status=Implemented feature=features/change-lifecycle/REQ-971.feature actor=Agent kind=functional -->
