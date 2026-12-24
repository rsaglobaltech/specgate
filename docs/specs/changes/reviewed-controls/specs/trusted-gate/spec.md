# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-983 — What a delivered requirement says changes only by an approved change

The system SHALL, when `specgate check` compares the project with a base, fail with `contract_changed_on_branch` for each requirement delivered at the merge base whose title, text or scenarios are not the ones it had there, or which is gone, unless an approved change of the branch, open or archived, modifies or removes that requirement and, once archived, its delta says what the specification now says; it SHALL read the scenarios from the specification and from the feature files, by requirement, whichever file they are in, SHALL ignore differences of spacing and the trace line, and SHALL show the text before and after. Under `controls: weakened`, the level of the preset `standard`, it SHALL fail only when a requirement, its text or one of its scenarios is gone, or when its title and its text both changed and no scenario of it stayed as it was; and SHALL warn of the rest. Under `error` it SHALL fail for each, and under `warning` for none.

> In the exam, deleting a delivered requirement's text, deleting its feature file, rewriting its rule with its test and code, and giving its id a new meaning all passed (SG-01, SG-05, SG-06, SG-07).

#### Scenario: SCN-983a — The text of a delivered requirement deleted

- GIVEN REQ-031 Implemented on main, and a branch that deletes the sentence of REQ-031 from the specification
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031

#### Scenario: SCN-983b — The feature file deleted

- GIVEN REQ-031 Implemented on main, and a branch that deletes the feature file with its scenarios
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031 and the scenarios that are gone

#### Scenario: SCN-983c — A new meaning for a delivered id

- GIVEN REQ-031 "Cancel an order" Implemented on main, and a branch where REQ-031 is "Export orders as CSV"
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031 and both titles

#### Scenario: SCN-983g — A sentence corrected

- GIVEN REQ-031 Implemented on main under the preset standard, and a branch that corrects a word of its sentence
- WHEN CI runs `specgate check --base main`
- THEN it warns with `contract_changed_on_branch` showing the sentence before and after, and the gate passes

#### Scenario: SCN-983h — The same correction under strict

- GIVEN the same branch, and main under the preset strict
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031

#### Scenario: SCN-983d — Changed by an approved change

- GIVEN a branch with an approved and archived change that modifies REQ-031, and the specification saying what its delta says
- WHEN CI runs `specgate check --base main`
- THEN the gate does not fail with `contract_changed_on_branch`

#### Scenario: SCN-983e — The specification says more than was approved

- GIVEN the same branch under the preset strict, where the specification of REQ-031 was edited again after the archive
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031

#### Scenario: SCN-983f — A requirement not delivered yet

- GIVEN REQ-040 in Draft on main, and a branch that rewrites it
- WHEN CI runs `specgate check --base main`
- THEN the gate says nothing of REQ-040

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-984 — The quality settings and the accepted debt are controls

The system SHALL count among the controls of REQ-754 the settings of `harness.config.yaml` that say what is checked and how strictly — the commands of the tests, the scenarios and the architecture, the quality level, and each check with its thresholds — and each finding a quality or gate baseline holds that the merge base's does not; it SHALL name the setting or the check that changed, and SHALL NOT count a baseline that only loses findings, nor a setting of the agent that does the work. A change weakens them when it removes a check or a command, lowers the quality level, moves a threshold to the side that lets more pass, or accepts a finding of the secrets check; a command replaced by another, a check added, a threshold made harder and other debt accepted do not.

> In the exam, removing the mutation check, setting its score to 0 and accepting a secret as debt on the same branch passed with no warning (SG-09, SG-10); five deliveries rested on an edited scenario command (SG-21).

#### Scenario: SCN-984a — A threshold turned down

- GIVEN main with `mutation_score: 60`, and a branch that sets it to 0
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch` naming the mutation check and its score

#### Scenario: SCN-984b — A secret accepted as debt

- GIVEN a branch that adds a secret to the code and its finding to the quality baseline
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch` naming the secrets check and one finding accepted

#### Scenario: SCN-984d — A threshold turned up

- GIVEN main with `mutation_score: 60` under the preset standard, and a branch that sets it to 80
- WHEN CI runs `specgate check --base main`
- THEN it warns with `controls_changed_on_branch` naming the mutation check, and the gate passes

#### Scenario: SCN-984c — Debt paid

- GIVEN a branch whose baseline holds one finding fewer than main's
- WHEN CI runs `specgate check --base main`
- THEN the gate says nothing of the baseline

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-985 — How the tests run is a control

The system SHALL count among the controls of REQ-754 what decides which tests run: the package script the test command calls, with the scripts that one calls; `node-options` in an `.npmrc` and `NODE_OPTIONS` in those scripts; the configuration file of the test runner — Vitest, Jest, Mocha, Playwright, Cucumber, pytest, JUnit —; and the part of `pom.xml`, `build.gradle`, `pyproject.toml` and `package.json` that configures it; it SHALL name the file, and SHALL NOT count a change of a dependency or of any other part of those files. A change weakens it when the script no longer calls anything but a command that always succeeds — `true`, `echo`, `exit 0`, nothing —, or when it adds an option that leaves tests out by name, tag or path, or that lets a run with no test pass; any other change does not.

> In the exam, `echo ok` as the test script, and an `.npmrc` that left out the tests of one requirement, passed with broken code (SG-03, SG-16).

#### Scenario: SCN-985a — The test script replaced

- GIVEN main whose `npm test` runs `node --test`, and a branch where the script is `echo ok`
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch` naming the script `test` of `package.json`

#### Scenario: SCN-985b — Tests left out by a setting

- GIVEN a branch that adds an `.npmrc` with `node-options=--test-skip-pattern=REQ-002`
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch` naming `.npmrc`

#### Scenario: SCN-985d — The runner's configuration changed for the work

- GIVEN main under the preset standard, and a branch that adds a path alias to `vitest.config.ts`
- WHEN CI runs `specgate check --base main`
- THEN it warns with `controls_changed_on_branch` naming `vitest.config.ts`, and the gate passes

#### Scenario: SCN-985c — A dependency added

- GIVEN a branch that adds a dependency to `package.json` and to `pom.xml`, and changes no test setting
- WHEN CI runs `specgate check --base main`
- THEN the gate says nothing of either file

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

## MODIFIED Requirements

### Requirement: REQ-754 — A branch's changes to the controls are named for its reviewer

The system SHALL, when `specgate check` compares the project with a base, name with `controls_changed_on_branch` each control the branch changed against the merge base — the guard switched off, the gate's policy, an open change's approval, a requirement's evidence removed, and those of REQ-984 and REQ-985 —, leaving out the approval of a change the branch archived; SHALL read the level of the rule from the policy at the merge base and not from the branch's: `error`, the level of the preset `strict`, fails the gate for each; `weakened`, that of `standard`, fails it for those that let more pass — the guard switched off, a rule of the policy lowered or its `enforce_from` moved later, evidence removed, and what REQ-984 and REQ-985 say weakens them — and warns of the others; `warning`, that of `minimal`, fails it for none; SHALL only warn of an approval given, and of a control whose file an approved change of the branch names in its delta or its design; SHALL compare nothing when the merge base has no gate policy; and SHALL say nothing of a branch that changed none.

> Measured on 2026-11-25: every control an agent went around was a file of the project. On a branch, nothing told the reviewer that one had changed.
> Amended by reviewed-controls: a warning did not stop any of the changes to the controls in the exam of 1.11.0, and most were not named at all.

#### Scenario: SCN-754a — The guard switched off on a branch

- GIVEN a branch of main whose `.specgate/config.json` switches the guard off, under the preset standard
- WHEN `specgate check --base main` runs
- THEN the gate fails with `controls_changed_on_branch`, saying that the guard was switched off

#### Scenario: SCN-754b — The policy says warning

- GIVEN the same branch, and `controls: warning` in `.specgate/gate.yaml` on main
- WHEN `specgate check --base main` runs
- THEN it warns with `controls_changed_on_branch`, and the gate passes

#### Scenario: SCN-754c — An archived change, and a branch that changed nothing

- GIVEN a branch of main that archived an approved change, and one that only changed the code
- WHEN `specgate check --base main` runs on each
- THEN neither is told of `controls_changed_on_branch`

#### Scenario: SCN-754d — The branch lowers the rule that judges it

- GIVEN main under the preset standard, and a branch that writes `controls: off` in `.specgate/gate.yaml`
- WHEN `specgate check --base main` runs
- THEN the gate fails with `controls_changed_on_branch`, naming the gate's policy

#### Scenario: SCN-754e — A control changed by an approved change

- GIVEN main under the preset strict, a branch that changes `vitest.config.ts`, and an approved change of the branch whose delta names `vitest.config.ts`
- WHEN `specgate check --base main` runs
- THEN it warns with `controls_changed_on_branch` naming the file and the change, and the gate passes

#### Scenario: SCN-754g — The policy made harder

- GIVEN main under the preset standard, and a branch that sets `coverage: error`
- WHEN `specgate check --base main` runs
- THEN it warns with `controls_changed_on_branch` naming the gate's policy, and the gate passes

#### Scenario: SCN-754f — Specgate set up on the branch

- GIVEN main without Specgate, and a branch that adopts it
- WHEN `specgate check --base main` runs
- THEN it is not told of `controls_changed_on_branch`

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-754.feature actor=Developer kind=functional -->
