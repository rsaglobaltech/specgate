# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-956 — On the base branch there is nothing to compare with

The system SHALL never take as the base an inferred candidate that is the branch checked out, and when that leaves no base SHALL say that this is the base branch, with nothing to compare with — the id check skipped saying so, no change to the gate's controls reported, the changed files being the uncommitted and untracked ones only, and the base counted as known, so `check --ci` on the base branch does not fail with `quality_base_unknown`; a base someone named is used as before.

#### Scenario: SCN-956a — The first check after adopting, on main

- GIVEN a repository with only `main`, adopted with uncommitted `.specgate/gate.yaml`
- WHEN the developer runs `specgate check` on `main`
- THEN no `controls_changed_on_branch` warning is shown, and the id check says this is the base branch

#### Scenario: SCN-956b — A CI build of main

- GIVEN a repository with only `main`, on `main`, with no uncommitted change
- WHEN `specgate quality run --stage ci --json` runs
- THEN no check fails for an unknown base, and no file counts as changed

#### Scenario: SCN-956c — A branch still compares with main

- GIVEN the same repository and a branch `my-change` started from `main`
- WHEN the developer runs `specgate quality run --stage attempt --json` on `my-change`
- THEN the base is `main`

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-956.feature actor=Developer kind=functional -->
