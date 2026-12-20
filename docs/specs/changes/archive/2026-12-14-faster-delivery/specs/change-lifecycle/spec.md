# Delta — change-lifecycle

## ADDED Requirements

### Requirement: REQ-965 — A lite change asks only for its story and its delta

The system SHALL, when `propose` or `change new` opens a layered change at lite rigor, write only change.yaml, discover.md and the delta, and write design.md and tasks.md only with `--full`; a lite change with no design.md or tasks.md is not told it is missing them, and `change status` reports both as skipped.

> A template on disk reads as owed work: agents filled a design and a task list for a change of one number.

#### Scenario: SCN-965a — A lite change

- GIVEN a project with a capability utm
- WHEN a person runs `specgate propose tiny-tweak --capability utm`
- THEN the change holds change.yaml, discover.md and specs/utm/spec.md, and no design.md or tasks.md
- AND `specgate change validate tiny-tweak` reports no finding about a missing design

#### Scenario: SCN-965b — A full change

- GIVEN a project with a capability utm
- WHEN a person runs `specgate propose big-one --capability utm --full`
- THEN the change holds design.md and tasks.md besides discover.md and the delta

<!-- specgate:trace status=Implemented actor=Agent kind=functional -->

### Requirement: REQ-966 — Every instruction of a change in one answer

The system SHALL, when `change instructions` is run with no artefact, or with only a change id, answer with the instructions of every artefact the change uses that is not skipped, followed by those of `apply`, under `all` in `--json`; with no change named and several open, it SHALL take the change named like the current git branch, else the only one whose requirements are not all applied, else the one of those changed last; and it SHALL read `proposal` in a layered change as `discover`.

> An agent asked for one artefact at a time, and with earlier changes still open every call without a change id was refused.

#### Scenario: SCN-966a — All at once

- GIVEN a project whose only open change is tiny-tweak, at lite rigor
- WHEN an agent runs `specgate change instructions --json`
- THEN `all` lists the artefacts discover, specs and apply, each for tiny-tweak

#### Scenario: SCN-966b — Several changes open

- GIVEN a project with an open change old-one whose requirements are all applied, and an open change new-one whose are not
- WHEN an agent runs `specgate change instructions specs`
- THEN the instructions are those of new-one

#### Scenario: SCN-966c — The proposal of a layered change

- GIVEN a project whose only open change is layered
- WHEN an agent runs `specgate change instructions proposal`
- THEN it answers with the instructions for discover

<!-- specgate:trace status=Implemented actor=Agent kind=functional -->

### Requirement: REQ-967 — The same suite on the same code is not run again

The system SHALL, when `check` runs the whole suite without `--affected` or `--ci`, not run it again when it passed before with the same command, runtime and content of every project file other than the open changes' folders, the generated matrix and the tools' own state folders, report the tests stage as passed with the finding `suite_cached`, and run it with `--no-cache`; a failed run SHALL keep nothing.

> An agent runs the gate after every edit of its change's documents; each run waited for the same tests on the same code.

#### Scenario: SCN-967a — Only a change's document changed

- GIVEN a project whose suite passed in the last `specgate check`
- WHEN discover.md of an open change is edited and `specgate check` runs again
- THEN the tests are not run, and the tests stage passes with `suite_cached`

#### Scenario: SCN-967b — The code changed

- GIVEN a project whose suite passed in the last `specgate check`
- WHEN a source file is edited and `specgate check` runs again
- THEN the suite runs

#### Scenario: SCN-967c — A failed run

- GIVEN a project whose suite failed in the last `specgate check`
- WHEN `specgate check` runs again on the same code
- THEN the suite runs

<!-- specgate:trace status=Implemented actor=Agent kind=functional -->

### Requirement: REQ-968 — The delivered scenarios run together

The system SHALL, when the gate runs the scenarios of the delivered requirements through a `bdd_cmd` that takes `{tags}`, run them in one command whose tags are the requirements' joined by `or`, and run them one requirement at a time only when that command fails, to say which; and it SHALL not run them again when they passed before on the same code, as REQ-967 keeps the suite.

> Fifteen delivered requirements ran the scenario command fifteen times: a gate of one minute where the tests take seven seconds.

#### Scenario: SCN-968a — Every scenario passes

- GIVEN a project with three delivered requirements with scenarios and a bdd_cmd with `{tags}`
- WHEN `specgate check` runs
- THEN the scenario command runs once, with the tags `@REQ-001 or @REQ-002 or @REQ-003`

#### Scenario: SCN-968b — One requirement's scenarios fail

- GIVEN a project with three delivered requirements, one of whose scenarios fails
- WHEN `specgate check` runs
- THEN the gate fails naming that requirement only

<!-- specgate:trace status=Implemented actor=Agent kind=functional -->
