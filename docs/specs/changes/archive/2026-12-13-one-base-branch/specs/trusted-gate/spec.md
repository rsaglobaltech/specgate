# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-920 — One base branch for every command, gitflow included

The system SHALL find the base branch a change is measured against in one way for every command that compares with it — the id check, `check --affected`, the quality checks, `drift`, the evidence page and a ticket's commits — taking the first of: `--base`; `SPECGATE_BASE`; the branch a pull request targets in CI (`GITHUB_BASE_REF`, `CI_MERGE_REQUEST_TARGET_BRANCH_NAME`, `SYSTEM_PULLREQUEST_TARGETBRANCH` with any `refs/heads/` dropped, `CHANGE_TARGET`); the `pr: base:` of `alm.config.yaml`; by gitflow, for a branch named `feature/…` or `bugfix/…`, `develop`, and for one named `release/…` or `hotfix/…`, `main` else `master`; the remote's default branch; then `main`, `master` or `develop` — keeping, of the inferred ones, only a branch that exists and shares history with HEAD; SHALL read the current branch from git, or in a detached CI checkout from `GITHUB_HEAD_REF`, `GITHUB_REF_NAME`, `CI_COMMIT_REF_NAME`, `BUILD_SOURCEBRANCH` or `BRANCH_NAME`; and SHALL say which base it took and why wherever it already names the base.

#### Scenario: SCN-920a — A feature branch of a gitflow project compares with develop

- GIVEN a repository whose remote's default branch is `main`, with `main`, `develop` started from it with one more commit, and `feature/cart` started from `develop`
- WHEN the developer runs `specgate quality run --stage attempt --json` on `feature/cart` with no `--base`
- THEN the base is `develop`, and only the files `feature/cart` changed count as changed

#### Scenario: SCN-920b — A hotfix branch compares with main

- GIVEN the same repository and `hotfix/1.0.1` started from `main`
- WHEN the developer runs `specgate quality run --stage attempt --json` on it
- THEN the base is `main`

#### Scenario: SCN-920c — A pull request in CI compares with its target

- GIVEN the same repository, on a detached HEAD at `feature/cart`'s commit, with `GITHUB_BASE_REF=develop`
- WHEN the developer runs `specgate quality run --stage attempt --json`
- THEN the base is `develop`, said to come from the pull request

#### Scenario: SCN-920d — A trunk-based project is judged as before

- GIVEN a repository with only `main` and a branch `my-change` started from it
- WHEN the developer runs `specgate quality run --stage attempt --json` on `my-change`
- THEN the base is `main`

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-920.feature actor=Developer kind=functional -->

### Requirement: REQ-921 — A base that was named and cannot be used is not replaced

The system SHALL, when `--base` or `SPECGATE_BASE` names a ref that does not exist here or shares no history with HEAD, not fall back to another branch: it SHALL treat the base as not found, naming the ref and that it must be fetched or corrected.

#### Scenario: SCN-921a — A typo in --base is not silently replaced by main

- GIVEN a repository with `main` and a branch started from it
- WHEN the developer runs `specgate quality run --stage attempt --base mian`
- THEN it warns that the base `mian` was not found, naming it, and does not measure against `main`

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-921.feature actor=Developer kind=functional -->

### Requirement: REQ-922 — A stale local branch is not the base

The system SHALL, when an inferred base branch exists both locally and as `origin/<branch>`, take `origin/<branch>` unless the local branch already contains it, so a local `develop` nobody updated does not make every commit merged since look like the change's.

#### Scenario: SCN-922a — Origin's develop wins over a stale local one

- GIVEN a clone whose local `develop` is two commits behind `origin/develop`, and `feature/cart` started from `origin/develop`
- WHEN the developer runs `specgate quality run --stage attempt --json` on `feature/cart`
- THEN the base is `origin/develop`

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-922.feature actor=Developer kind=functional -->

## MODIFIED Requirements

### Requirement: REQ-120 — An id taken on the base branch is refused before merge

The system SHALL, in `specgate check`, compare every requirement the branch declares — in capability specs and in open changes — with the requirements on the base branch, and SHALL fail with `id_taken_on_base` when an id this branch introduced — one absent where the branch and the base last met — exists on the base with a different title, naming both titles and the next free id; the base branch SHALL be the one REQ-920 finds; it SHALL skip the comparison, saying so, when there is no git repository or no base reference.

> Amended by one-base-branch: the base was found in four places with four orders (#619); in a gitflow project the ids were compared with `develop` and the quality checks with `main`.

#### Scenario: SCN-120a — Two branches, one id

- GIVEN a base branch `develop` whose capability spec declares REQ-003 "Export orders as CSV", and a branch whose open change adds REQ-003 "Refund an order"
- WHEN the developer runs `specgate check --base develop` on the branch
- THEN the gate fails with `id_taken_on_base`, the message names both titles, and the fix names the next id free on both sides
- AND the same requirement with the same title on both sides is not a collision

#### Scenario: SCN-120b — No base to compare with

- GIVEN a project with no git repository
- WHEN the developer runs `specgate check`
- THEN the gate does not fail for ids, and says the base comparison was skipped

#### Scenario: SCN-120c — A gitflow project compares with develop

- GIVEN a clone whose remote's default branch is `main`, an `alm.config.yaml` with `pr: base: develop`, and a `develop` branch that declares REQ-003 "Export orders as CSV"
- WHEN the developer runs `specgate check` with no `--base` on a branch whose open change adds REQ-003 "Refund an order"
- THEN the gate fails with `id_taken_on_base` and says the ids were compared with `develop`

#### Scenario: SCN-120d — A requirement the base changed is not an id taken

- GIVEN a branch started from `develop` when REQ-009 was "An owner's telephone is exactly 10 digits", and `develop` has since renamed REQ-009 "An owner's telephone is 10 digits, or an international number"
- WHEN the developer runs `specgate check` on the branch, which has not touched REQ-009
- THEN the gate does not fail with `id_taken_on_base` for REQ-009

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-120.feature kind=business-rule status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-510 — check --affected runs the tests of what the change touches

The system SHALL, with `specgate check --affected`, compare the project with its base — the one REQ-920 finds — counting the working tree's changes and its untracked files, and SHALL take as touched each requirement whose section in a spec file has a changed line or names its id on a changed line, whose feature file changed, or whose code or test file in the matrix changed; it SHALL run the test files the matrix links to the touched requirements, every changed test file, and, in JavaScript and TypeScript, each test file whose relative imports reach a changed file; and every `check --json` answer SHALL give `selection` with its `mode` (`affected` or `full`), its `reason`, the `base`, the `changed` files, the touched `requirements`, the `tests` it selected, the `cached` ones it did not run again and the `command` it ran.

> Amended by one-base-branch: the base is the one every other command uses (#619).

#### Scenario: SCN-510a — One requirement's code changed on a branch

- GIVEN a git project on `main` whose REQ-001 and REQ-002 each have a source file and a test file that name them, with `test_cmd` `node run-tests.js {files}`, and a branch where only REQ-001's source file changed
- WHEN a tool runs `specgate check --affected --json`
- THEN it exits 0, `selection.mode` is `affected`, `requirements` is `["REQ-001"]`, `tests` is REQ-001's test file alone, and the tests stage ran `node run-tests.js` with that one file

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-510.feature kind=functional status=Implemented -->
