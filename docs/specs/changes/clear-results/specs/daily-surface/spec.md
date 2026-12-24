# Delta — daily-surface

## ADDED Requirements

### Requirement: REQ-1022 — A delivery is called Implemented only once it is

The system SHALL, on `specgate apply`, with one requirement or several, print the status a requirement was given only after it was written; the heading, printed before the checks, SHALL name the requirement and no status; and the `--json` answer SHALL not change.

> Checking the documentation, 2026-12-24: `apply REQ-003` refused for a red test under the heading "apply REQ-003   Implemented".

#### Scenario: SCN-1022a — A red test refuses the delivery

- GIVEN REQ-003, whose test fails
- WHEN the Developer runs `specgate apply REQ-003`
- THEN the first line names REQ-003 without "Implemented", and the last says it was not marked Implemented, with the reason

#### Scenario: SCN-1022b — A green test delivers the requirement

- GIVEN REQ-003, whose test passes, in an approved change
- WHEN the Developer runs `specgate apply REQ-003`
- THEN the heading names no status, and a line after the checks says `REQ-003 → Implemented`

#### Scenario: SCN-1022c — Several at once, one refused

- GIVEN REQ-003, which can be delivered, and REQ-004, which no test names
- WHEN the Developer runs `specgate apply REQ-003 REQ-004`
- THEN the heading names no status, and "Implemented" is the result of REQ-003 only

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
