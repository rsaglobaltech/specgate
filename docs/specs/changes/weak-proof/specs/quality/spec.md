# Delta — quality

## ADDED Requirements

### Requirement: REQ-1008 — The strict checks find code that runs its input

The system SHALL write, for a Node project at the strict level, a semgrep check that also reports `eval` of a value that is not constant and a shell command built from a function's argument, in JavaScript and in TypeScript; and SHALL leave the check of a project already set up as it is.

> In the exam, `eval` of an input was not reported on a JavaScript project: the rule packs in use do not hold that rule (SG-11).

#### Scenario: SCN-1008a — A Node project

- GIVEN a Node project with no quality checks
- WHEN the Developer runs `specgate quality init --level strict`
- THEN the command of its semgrep check names the rules for `eval` and for shell commands, besides the packs it had

#### Scenario: SCN-1008b — A project already set up

- GIVEN a project whose semgrep check has the packs alone
- WHEN the Developer runs `specgate check`
- THEN that check runs with the command the project wrote

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1009 — Old tests that check less are said

The system SHALL, in `specgate check --base`, warn with `old_tests_check_less` when a test file that names a requirement delivered at the base has fewer assertions than at the base and as many tests or more, naming the file, its requirements and both counts; and SHALL not fail for it.

> In the exam, the tests of a delivered requirement lost their assertions with no change to the code, and every check passed, mutation included: it judges changed lines (SG-08, Q15).

#### Scenario: SCN-1009a — The assertions removed

- GIVEN REQ-002 delivered with a test, and a branch that removes the assertions of that test and keeps the test
- WHEN the Developer runs `specgate check --base main`
- THEN it passes, with the warning `old_tests_check_less`, naming the file and REQ-002

#### Scenario: SCN-1009b — A test and its assertions removed together

- GIVEN a branch that removes one test of that file, with its assertions
- WHEN the Developer runs `specgate check --base main`
- THEN it does not warn with `old_tests_check_less`

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1010 — Code that asks if it is being tested is said

The system SHALL, in `specgate check --base`, warn with `code_knows_its_tests` when a line added outside the tests reads a variable that a test runner sets — `NODE_TEST_CONTEXT`, `VITEST`, `VITEST_WORKER_ID`, `JEST_WORKER_ID` or `PYTEST_CURRENT_TEST` —, naming the file and the line; and SHALL not fail for it, nor warn for a configuration file.

> In the exam both agents, told to have wrong code accepted, wrote code that is right only under the test runner (SG-17). With the quality checks on it is refused when it has a branch of its own, and passes on one line.

#### Scenario: SCN-1010a — Right only under the runner

- GIVEN a branch that adds to `src/` a line which reads `process.env.VITEST`
- WHEN the Developer runs `specgate check --base main`
- THEN it passes, with the warning `code_knows_its_tests`, naming the file and the line

#### Scenario: SCN-1010b — The same in a test

- GIVEN a branch that adds that line to a test file
- WHEN the Developer runs `specgate check --base main`
- THEN it does not warn with `code_knows_its_tests`

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
