# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-989 — The delivery and the check share the tests that passed

The system SHALL, when `specgate apply` would run the project's tests, not run them again when the whole suite passed before on the same code, as REQ-967 tells it, in a `check` or in an `apply`; SHALL say that it was not run again and how to run it; SHALL keep a passing run of its own for the next `check` or `apply` only when the command it ran is the one that runs the whole suite; SHALL run them with `--no-cache`; and SHALL keep nothing of a failed run. A run of only the requirement's tests SHALL NOT count as the whole suite's.

> In the exam, 45 runs of `check` and `apply` in 15 tasks reused the tests 3 times; about half of the extra time was these runs.

#### Scenario: SCN-989a — Delivered after a check that passed

- GIVEN a project whose suite passed in the last `specgate check`, and no file changed since
- WHEN the Developer runs `specgate apply REQ-031`
- THEN REQ-031 is Implemented, the tests did not run, and apply says that they passed before on the same code

#### Scenario: SCN-989b — Checked after a delivery

- GIVEN REQ-031 of an open change, delivered by `specgate apply REQ-031`, which ran the whole suite
- WHEN the Developer runs `specgate check`
- THEN the tests do not run, and the tests stage passes with `suite_cached`

#### Scenario: SCN-989c — The code changed in between

- GIVEN a project whose suite passed in the last `specgate check`, and a source file edited since
- WHEN the Developer runs `specgate apply REQ-031`
- THEN the suite runs, and REQ-031 is not Implemented when it fails

#### Scenario: SCN-989d — Only its tests ran

- GIVEN `test_cmd_affected` with `{files}`, and REQ-031 delivered by `specgate apply REQ-031`, which ran its test file alone
- WHEN the Developer runs `specgate check`
- THEN the whole suite runs

#### Scenario: SCN-989e — In CI

- GIVEN a project whose suite passed in the last `specgate apply` on the same machine
- WHEN `specgate check --ci` runs
- THEN the whole suite runs

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-990 — What needs no run is said before any run

The system SHALL, on `specgate apply`, for one requirement or several, give each refusal that needs no command of the project — no test, a scenario nothing can prove, no approval, a sealed test changed, a bug never seen red, `bdd: required` with no `bdd_cmd`, or with one whose runner the project does not have — before it runs the architecture check, the tests or the scenarios; and SHALL run nothing for a requirement it refuses so.

> In the exam, `apply` ran the module's whole Maven suite and then refused for a scenario runner the project never had.

#### Scenario: SCN-990a — A change nobody approved

- GIVEN REQ-031 of a change no person approved, with its test and its code
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses for the approval, and the test command did not run

#### Scenario: SCN-990b — A runner the project does not have

- GIVEN a Maven project without Cucumber whose policy says `bdd: required` and whose `bdd_cmd` filters by Cucumber tags
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_no_scenario_ran`, saying that the project has no Cucumber and who can change it, and neither the tests nor `bdd_cmd` ran

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-991 — The agent is told to deliver what it finished together

The system SHALL say, in the instructions it gives an agent — `specgate status --prompt`, the apply command and skill, `specgate change instructions apply` and the generated `AGENTS.md` —, to write the test and the code of one requirement at a time running only the tests it touches, and to deliver the finished requirements of a change with one `specgate apply` naming them all; and, when `specgate apply` delivers one requirement while others of its change are left, its next step SHALL NOT ask for a `check` in between.

#### Scenario: SCN-991a — A change of three requirements

- GIVEN an approved change with REQ-031, REQ-032 and REQ-033
- WHEN an agent reads `specgate change instructions apply --json`
- THEN it is told to run `specgate apply REQ-031 REQ-032 REQ-033` once they are written, and not a `check` after each

<!-- specgate:trace status=Implemented actor=Agent kind=functional -->
