# Delta — change-lifecycle

## ADDED Requirements

### Requirement: REQ-1005 — A proposal says what the request leaves open

The system SHALL give the discover.md of a new change a section `## Open points`, which asks for what the request does not say — a rule or an exception that exists already and meets this one, what happens when it is repeated, expires or reaches a limit, and who else is affected —, one line each: `- Q: <question> → <answer>`, answered by the person, or `- Assumed: <what>`, decided by the author; or `- None: <why>`. It SHALL refuse the approval of a change whose section is there and holds none of these with `open_points_unwritten`, and SHALL warn with it, and approve, when the section is missing or the whole discover.md is still as `propose` wrote it. `specgate change validate` SHALL say the same.

> In the exam, Codex was told "What the request leaves open is a question here" in three tasks, asked in none, and filled in every section of the template in all three (SG-25).

#### Scenario: SCN-1005a — The section as the template left it

- GIVEN a new change whose discover.md is written except for its open points
- WHEN the Developer runs `specgate change approve`
- THEN it is refused with `open_points_unwritten`, naming discover.md

#### Scenario: SCN-1005b — A change opened before this

- GIVEN an open change whose discover.md has no such section
- WHEN the Developer runs `specgate change approve`
- THEN it is approved, with the warning `open_points_unwritten`

#### Scenario: SCN-1005c — A discover.md nobody wrote

- GIVEN a new change with its delta written and its discover.md as `propose` left it
- WHEN the Developer runs `specgate change approve`
- THEN it is approved, with the warning `open_points_unwritten`

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1006 — Whoever approves sees what was assumed

The system SHALL refuse the approval of a change with a `- Q:` line that has no answer, with `approve_question_open`, naming the question; and SHALL, when it approves, first show the open points of discover.md: each question with its answer, each assumption, or why there is none.

> A person approved a proposal that said nothing of whether sending a code again resets the wrong attempts, and nothing showed that it was not said (SG-25).

#### Scenario: SCN-1006a — A question with no answer

- GIVEN a change whose discover.md says `- Q: Does asking again extend how long the code is valid?` and no answer
- WHEN the Developer runs `specgate change approve`
- THEN it is refused with `approve_question_open`, naming the question

#### Scenario: SCN-1006b — An assumption

- GIVEN a change whose discover.md says `- Assumed: a repeated code keeps its wrong attempts`
- WHEN the Developer runs `specgate change approve`
- THEN the assumption is shown, and the change is approved

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
