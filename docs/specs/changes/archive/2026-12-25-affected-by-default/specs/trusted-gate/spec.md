# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-996 — No change is closed without the whole suite

The system SHALL, on `specgate archive`, run the whole suite, all the scenarios, and the checks of `harness.config.yaml` of the stage `ci`, unless each passed before on the same code on that machine; SHALL refuse with `archive_suite_failed` when one fails, naming it; and SHALL, when the project has the configuration of an end-to-end runner — Playwright or Cypress — that none of its commands runs, say with `e2e_not_run` that those tests were not run and how to add them.

#### Scenario: SCN-996a — A failure the short runs did not see

- GIVEN an approved change whose requirements are Implemented, and a test of another requirement that fails and that no short run selected
- WHEN a person runs `specgate archive`
- THEN it refuses with `archive_suite_failed`, naming the test command, and the change stays open

#### Scenario: SCN-996b — It passed already

- GIVEN the same change with everything passing, and `specgate check` run on the same code
- WHEN a person runs `specgate archive`
- THEN the change is archived, and the test command did not run again

#### Scenario: SCN-996c — End-to-end tests nobody runs

- GIVEN a project with `playwright.config.ts` and no command that runs Playwright
- WHEN a person runs `specgate archive`
- THEN it warns with `e2e_not_run`, and the change is archived

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
