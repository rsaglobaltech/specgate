# Delta — agent-integration

## ADDED Requirements

### Requirement: REQ-962 — How strong the agent's tests are

The system SHALL ship the task `strength`, which asks an agent for a requirement's code and its tests, and judge a run, besides its hidden check, by the tests the agent left: with the task's right version of the code in place of the agent's they must pass, and with each of its wrong versions in place they must fail. The run fails with the reason "tests depend on the agent's own code" when they fail the right version, and with "tests let N of M wrong versions pass" and their names when any wrong version passes; the agent's code is put back afterwards, and the count is recorded with the run.

> A green suite says the code passes the tests; it does not say the tests would catch the code being wrong.

#### Scenario: SCN-962a — Tests that catch every wrong version

- GIVEN an agent that writes the late fee right and tests the grace, the member's half and the cap on what a member pays
- WHEN the run is judged
- THEN the run passes, and records 8 of 8 wrong versions caught

#### Scenario: SCN-962b — Tests that copy the scenarios

- GIVEN an agent that writes the late fee right and tests only the three scenarios of the requirement
- WHEN the run is judged
- THEN the run fails with the reason "tests let 2 of 8 wrong versions pass: cap-first, grace-short"
- AND src/fees.js is the agent's code again

#### Scenario: SCN-962c — Tests tied to the agent's own code

- GIVEN an agent whose tests import a helper only its own src/fees.js exports
- WHEN the run is judged
- THEN the run fails with the reason "tests depend on the agent's own code"

<!-- specgate:trace status=Implemented actor=Maintainer kind=functional -->
