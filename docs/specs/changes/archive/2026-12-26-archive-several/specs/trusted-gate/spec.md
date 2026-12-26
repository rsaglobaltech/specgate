# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-1035 — Several changes are closed with one run

The system SHALL accept several change identifiers on `specgate archive`; SHALL check every one before it runs anything, with the rules that one change already has; SHALL run what REQ-996 says once for all of them; and SHALL then close them in the order given, with the same specification, matrix, feature files and archive folders as closing them one by one. With one identifier it SHALL answer as it does today.

#### Scenario: SCN-1035a — Three changes, one run

- GIVEN three approved changes whose requirements are Implemented, and a test command that has not run on this code
- WHEN the Developer runs `specgate archive` with the three identifiers
- THEN the test command runs once and the three changes are archived

#### Scenario: SCN-1035b — The same result as one by one

- GIVEN two copies of a project with the same three delivered changes, two of them of the same capability
- WHEN the Developer archives them together in one copy and one by one, in the same order, in the other
- THEN the specifications, the matrix, `features/` and the archive folders are the same in both

#### Scenario: SCN-1035c — What it would do, and the answer for a program

- GIVEN two delivered changes
- WHEN the Developer runs `specgate archive` on both with `--dry-run` and `--json`
- THEN the answer has one entry per change, in the order given, and nothing is written

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1036 — All of them are closed, or none

The system SHALL, when `specgate archive` receives several change identifiers and one of them cannot be closed, is named twice, or modifies or removes a requirement that another of them also changes, refuse all of them before it runs anything, naming that change and the reason; SHALL close none when a test, a scenario or a CI check fails, with `archive_suite_failed`; and SHALL, when writing one of them fails, leave the project as it was before the command.

#### Scenario: SCN-1036a — One is not delivered

- GIVEN two delivered changes and a third with a requirement still Draft
- WHEN the Developer runs `specgate archive` with the three
- THEN it refuses with `archive_requirements_pending`, naming the third, the test command does not run and the three stay open

#### Scenario: SCN-1036b — The suite fails

- GIVEN two delivered changes and a failing test of another requirement
- WHEN the Developer runs `specgate archive` with both
- THEN it refuses with `archive_suite_failed` and both stay open

#### Scenario: SCN-1036c — Two change the same requirement

- GIVEN two delivered changes that both modify REQ-010
- WHEN the Developer runs `specgate archive` with both
- THEN it refuses naming both changes and REQ-010, and both stay open

#### Scenario: SCN-1036d — Writing the second one fails

- GIVEN two delivered changes, and a disk that refuses a file of the second
- WHEN the Developer runs `specgate archive` with both
- THEN it refuses with `archive_spec_update_failed`, and the files of the project are the ones it had before

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
