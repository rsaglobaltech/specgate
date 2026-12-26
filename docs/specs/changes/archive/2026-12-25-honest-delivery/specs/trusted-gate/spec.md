# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-977 — A requirement is delivered when each of its scenarios is proved

The system SHALL, on `specgate apply <REQ>`, refuse with `apply_scenario_not_proved` a requirement with a scenario that nothing proves, naming each one; a scenario is proved when a test of the project names its `SCN` id, or its title when it has no id, in any test file, or when the requirement's scenarios ran through `bdd_cmd` as REQ-979 says; a test that names only the requirement proves none of them, even when the requirement has a single scenario. It SHALL NOT refuse for this under `coverage: off`, nor a requirement whose `test=` names a test that existed on the base branch, for which it warns. `specgate check --base <ref>` SHALL fail the same way for each requirement delivered since that base.

> In the exam, "archived, unarchived, or its password changes" was delivered with a test of the password only: the tests named REQ-004 and no scenario, and the check of the scenarios is skipped when none is named.

#### Scenario: SCN-977a — One case without a test

- GIVEN REQ-031 with SCN-031a and SCN-031b, and one test, which names SCN-031a
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_scenario_not_proved` naming SCN-031b, and REQ-031 is not Implemented

#### Scenario: SCN-977b — The test names only the requirement

- GIVEN REQ-031 with SCN-031a and SCN-031b, and one test, which names REQ-031 and neither scenario
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_scenario_not_proved` naming SCN-031a and SCN-031b

#### Scenario: SCN-977c — Each case in its own test file

- GIVEN REQ-031 with SCN-031a named in one test file and SCN-031b in another
- WHEN the Developer runs `specgate apply REQ-031`
- THEN REQ-031 is Implemented, and `specgate check` reports no `scenario_not_covered` for it

#### Scenario: SCN-977d — A single case

- GIVEN REQ-032 with the one scenario SCN-032a, and a test that names REQ-032 only
- WHEN the Developer runs `specgate apply REQ-032`
- THEN apply refuses with `apply_scenario_not_proved` naming SCN-032a, and delivers once the test names it

#### Scenario: SCN-977e — Delivered by hand on a branch

- GIVEN a branch that writes REQ-031 as Implemented in the specification while no test names SCN-031b
- WHEN CI runs `specgate check --base main`
- THEN the gate fails naming SCN-031b

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-978 — A skipped test proves nothing

The system SHALL NOT count as the proof of a requirement or a scenario a test that its file marks as not to be run — `skip`, `todo`, `xit`, `xtest` and `xdescribe` in JavaScript and TypeScript, `@Disabled` and `@Ignore` in Java and Kotlin, `skip` and `skipif` in Python —, nor any test of a file that ends the process before its first test; `apply` SHALL refuse as when there is no test, saying that the one it found is skipped and where.

> A delivered requirement whose only test is skipped passed the gate, inside the harness too.

#### Scenario: SCN-978a — The only test is skipped

- GIVEN REQ-032 whose only test is `test.skip("REQ-032 …")`
- WHEN the Developer runs `specgate apply REQ-032`
- THEN apply refuses, naming the file and saying that the test is skipped

#### Scenario: SCN-978b — A skipped test next to one that runs

- GIVEN REQ-032 whose scenario SCN-032a is named by a test that runs and by another, skipped
- WHEN the Developer runs `specgate apply REQ-032`
- THEN REQ-032 is Implemented

#### Scenario: SCN-978c — The test of a delivered requirement is skipped

- GIVEN a delivered REQ-032 whose only test is then marked skipped
- WHEN CI runs `specgate check`
- THEN the gate fails naming REQ-032

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-979 — A run in which no scenario ran is not a proof

The system SHALL count a run of `bdd_cmd` as the proof of a requirement's scenarios only when it ends well and a scenario ran: for Cucumber, Playwright and Maven or Gradle commands, when the project depends on a Gherkin runner and the runner's output does not say that none ran; `apply` SHALL refuse with `apply_no_scenario_ran` otherwise. Of a command of the project's own whose output says neither, it SHALL say in the evidence that whether a scenario ran is not known, and it SHALL NOT count it for REQ-977. `specgate evidence before` SHALL keep a run in which no scenario ran as what it is, not as the requirement's red run, and say so.

> Five deliveries of the exam were proved by a plain Maven test run that ignored the scenario tags; none of the five worked. A "before" was kept from a Maven that could not start.

#### Scenario: SCN-979a — A command that ignores the scenarios

- GIVEN a Maven project with no Cucumber, `bdd: required`, and `bdd_cmd: mvn test -Dcucumber.filter.tags="{tags}"`, which passes
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_no_scenario_ran`, and no evidence of a delivery is kept

#### Scenario: SCN-979b — The runner found none

- GIVEN a `bdd_cmd` that runs Cucumber, passes, and prints `0 scenarios`
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_no_scenario_ran`

#### Scenario: SCN-979c — The before could not run

- GIVEN a `bdd_cmd` that fails before any scenario starts
- WHEN the Developer runs `specgate evidence before REQ-031`
- THEN `before/run.json` says that no scenario ran, and the command does not call it red

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-980 — Approving a change gives its scenarios their ids

The system SHALL, when a person approves a change, give each scenario of its delta that has none the id `SCN-<requirement number><letter>`, the next letter free, before the approval seals the text, and say which it wrote.

> None of the 14 changes Codex opened in the exam gave its scenarios an id: no test could name one.

#### Scenario: SCN-980a — Scenarios with no id

- GIVEN a change whose REQ-031 has a scenario SCN-031a and another with only a title
- WHEN a person runs `specgate change approve draft-orders`
- THEN the second is SCN-031b in the delta and in REQ-031's feature file, and the change is approved

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-981 — Approving what is approved says so

The system SHALL, when `specgate change approve <id>` is run on a change or layer whose current text is already approved, answer that it is already approved, by whom and when, and that the work can go on, write nothing, and end well — whoever runs it, at a terminal or not.

> An agent told of the approval ran the command, read that approving is a person's act, believed it was still blocked, and wrote no code.

#### Scenario: SCN-981a — An agent asks for what a person already gave

- GIVEN a change a person approved, its text unchanged
- WHEN an agent runs `specgate change approve draft-orders` with no terminal
- THEN it answers that the change is already approved and exits 0, and approvals.json is unchanged

#### Scenario: SCN-981b — The text changed since

- GIVEN a change whose delta was edited after its approval
- WHEN an agent runs `specgate change approve draft-orders` with no terminal
- THEN it is refused with `approve_needs_person`

<!-- specgate:trace status=Implemented actor=Agent kind=functional -->

## MODIFIED Requirements

### Requirement: REQ-663 — New, adopted and migrated projects run their scenarios

The system SHALL, on `specgate migrate bdd` and on `init --forja` once forja has made the project — and on `specgate init` and `specgate adopt` only when the project has a runner for its feature files, a `bdd_cmd` already set or one its stack says —, write `bdd: required` in `.specgate/gate.yaml` and, when the stack says how, the `bdd_cmd` that runs the feature files — the project's own `test:bdd` script when it has one (`npm run test:bdd --silent -- --grep "{tags}"`, as forja writes it), `npx bddgen && npx playwright test --grep "{tags}"` for a project that depends on playwright-bdd, `mvn -q test -Dcucumber.filter.tags="{tags}"` for a Maven one that depends on Cucumber — and SHALL write the feature files of every approved change; and, when the stack does not say, leave `bdd_cmd` to set, the gate saying so; Playwright without playwright-bdd, and Maven without Cucumber, are no runner; `init` and `adopt` without a runner leave `bdd` unset, the gate warning `bdd_not_set_up` with `specgate migrate bdd` and `apply` delivering as before.

> Amended by honest-delivery: a `pom.xml`, or `@playwright/test` alone, was taken as a runner, and 11 of 30 runs of the exam could not deliver.

#### Scenario: SCN-663c — A new project with no runner

- GIVEN a Node project with no `test:bdd` script and no Playwright or Cucumber
- WHEN the Developer runs `specgate init`
- THEN gate.yaml does not say `bdd: required`, `specgate check` warns `bdd_not_set_up` with `specgate migrate bdd`, and `specgate apply` delivers a requirement whose test passes

#### Scenario: SCN-663d — A new project with its own test:bdd script

- GIVEN a Node project whose package.json has the script `test:bdd`
- WHEN the Developer runs `specgate init`
- THEN gate.yaml says `bdd: required` and harness.config.yaml's `bdd_cmd` is `npm run test:bdd --silent -- --grep "{tags}"`

#### Scenario: SCN-663b — A project with its own test:bdd script

- GIVEN a project whose package.json has the script `test:bdd`
- WHEN the Developer runs `specgate migrate bdd`
- THEN harness.config.yaml's `bdd_cmd` is `npm run test:bdd --silent -- --grep "{tags}"`

#### Scenario: SCN-663a — A web project migrated

- GIVEN a project with `apps/web/package.json` depending on `playwright-bdd` and no `bdd` in its gate.yaml
- WHEN the Developer runs `specgate migrate bdd`
- THEN gate.yaml says `bdd: required` and harness.config.yaml's `bdd_cmd` is `npx bddgen && npx playwright test --grep "{tags}"`

#### Scenario: SCN-663e — Playwright or Maven with no Gherkin runner

- GIVEN a project that depends on `@playwright/test` and not on playwright-bdd, and another with a `pom.xml` that names no Cucumber
- WHEN the Developer runs `specgate init` in each
- THEN neither gate.yaml says `bdd: required` and neither harness.config.yaml has a `bdd_cmd`

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-663.feature actor=Developer kind=functional -->
