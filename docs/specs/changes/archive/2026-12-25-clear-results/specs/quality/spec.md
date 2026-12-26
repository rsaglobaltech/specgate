# Delta — quality

## ADDED Requirements

### Requirement: REQ-1021 — Checks left off are said when the level is turned on

The system SHALL, on `specgate quality init`, name in its answer each check of the level that it did not turn on, with what the project lacks for it; SHALL say, when coverage or mutation is among them, that a test which checks nothing is not found; SHALL say that a check does not exist for the project, instead of naming a package to add, when the project is neither Maven, Gradle nor Node; SHALL list the same checks under `quality.off` with `--json`; and SHALL end as it does today, with the same exit code and the same file apart from those comments.

> Checking the documentation, 2026-12-24: on Python and on `node --test`, `--level strict` answered "commits, secrets, semgrep, review" and nothing else.

#### Scenario: SCN-1021a — A Node project tested with node --test

- GIVEN a package.json whose test script is `node --test`, with neither Vitest nor Jest
- WHEN the Developer runs `specgate quality init --level strict`
- THEN it ends with exit code 0, names coverage and mutation as not on, with what each needs, and says that a test which checks nothing is not found

#### Scenario: SCN-1021b — A project in another language

- GIVEN a project with a pyproject.toml and no pom.xml, build.gradle or package.json
- WHEN the Developer runs `specgate quality init --level strict`
- THEN it says that coverage and mutation do not exist for this project, and names no npm package

#### Scenario: SCN-1021c — Everything on

- GIVEN a Node project with Vitest, its coverage provider and Stryker with its runner
- WHEN the Developer runs `specgate quality init --level strict`
- THEN it does not name coverage or mutation as not on

#### Scenario: SCN-1021d — For a program

- GIVEN the project of SCN-1021a
- WHEN the Developer runs `specgate quality init --level strict --json`
- THEN `quality.off` lists coverage and mutation, each with its reason

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
