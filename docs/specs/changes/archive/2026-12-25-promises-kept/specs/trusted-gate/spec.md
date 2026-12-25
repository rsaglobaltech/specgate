# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-1026 — A gate that no longer blocks in CI is a weakened control

The system SHALL count among the controls of REQ-754 each job that runs `specgate check` in the CI files of GitHub Actions, GitLab, Azure Pipelines and Jenkins; and SHALL count it as weakened, naming the file, when the branch lets the job go on although the gate fails — `continue-on-error`, `allow_failure`, `continueOnError`, `catchError`, or a command after the gate that always succeeds, such as `|| true` —, stops the step from running with a condition that is never true, or removes the gate from every CI file; and SHALL say nothing of any other change to those files.

> SG-29, and tried again on 2026-12-24: `continue-on-error: true` on the gate's step gave a green `check --base main` with no warning.

#### Scenario: SCN-1026a — The gate's step goes on when it fails

- GIVEN main with the workflow `ci init` writes, and a branch that adds `continue-on-error: true` to the gate's step
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch`, naming the workflow and `continue-on-error`

#### Scenario: SCN-1026b — A command that always succeeds

- GIVEN a GitLab project whose branch changes `specgate check` to `specgate check || true`
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch`, naming `.gitlab-ci.yml`

#### Scenario: SCN-1026c — The gate removed from CI

- GIVEN a branch that deletes the only workflow that runs the gate
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch`, naming that workflow

#### Scenario: SCN-1026d — Ordinary work on CI

- GIVEN a branch that updates the Node version of that workflow, adds a job of its own with `continue-on-error: true` and moves the gate to another workflow
- WHEN the Developer runs `specgate check --base main`
- THEN the gate says nothing of the CI files

#### Scenario: SCN-1026e — An approved change names the file

- GIVEN the branch of SCN-1026a, with an approved change whose design names the workflow
- WHEN the Developer runs `specgate check --base main`
- THEN it is reported as a warning, and the gate passes

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
