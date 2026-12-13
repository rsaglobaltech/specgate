# Delta — quality

## ADDED Requirements

### Requirement: REQ-911 — With no base branch, what changed is not known

The system SHALL, when the project is a git repository and no base branch is found — no `--base`, no `SPECGATE_BASE`, and none of origin's default branch, `main`, `master` or `develop` sharing history with HEAD — judge the quality checks as if what changed were not known: every SARIF finding not in the baseline counts whatever the check's `scope`, and the changed lines are those of `git diff HEAD` and the untracked files; SHALL report the built-in `commits` check as skipped with the reason and the fix, not as passed; SHALL, under `specgate check --ci`, fail the gate with `quality_base_unknown`, naming the fix (fetch the history with `fetch-depth: 0`, or name the base with `--base` or `SPECGATE_BASE`); and SHALL, outside `--ci`, print the same as a warning and go on.

#### Scenario: SCN-911a — No base in CI fails the gate

- GIVEN a git repository whose only branch is `feature/x`, with no remote and a quality check of stage `attempt`
- WHEN the developer runs `specgate check --ci`
- THEN it exits 1 with `quality_base_unknown`, naming `fetch-depth: 0`, `--base` and `SPECGATE_BASE`

#### Scenario: SCN-911b — No base outside CI warns and counts every new finding

- GIVEN the same repository, a SARIF check of `scope: diff` whose tool reports a finding in a file the work did not touch, and an empty baseline
- WHEN the developer runs `specgate quality run --stage attempt`
- THEN it warns `quality_base_unknown` and the check fails on that finding

#### Scenario: SCN-911c — The commits check is skipped, not passed

- GIVEN the same repository with a `commits` check
- WHEN the developer runs `specgate quality run --stage attempt --json`
- THEN the `commits` outcome is skipped, its reason naming the missing base branch

<!-- specgate:trace status=Implemented feature=features/quality/REQ-911.feature actor=Developer kind=functional -->

### Requirement: REQ-912 — A SARIF check that writes no SARIF did not run

The system SHALL treat a check that names a `sarif:` file and finishes without writing it as a check that could not run, whatever its exit code, naming the file it did not write; and SHALL no longer judge such a check by its exit code.

#### Scenario: SCN-912a — Exit 0 with no SARIF fails

- GIVEN a gating check `scan` whose command exits 0 and whose `sarif:` names `out/scan.sarif`, which it never writes
- WHEN the developer runs `specgate quality run --stage attempt`
- THEN it exits 1 and says `scan` exited 0 without writing `out/scan.sarif`

<!-- specgate:trace status=Implemented feature=features/quality/REQ-912.feature actor=Developer kind=functional -->

### Requirement: REQ-913 — An agent check with no agent is skipped, not passed

The system SHALL report `builtin:review` with no review agent, and `builtin:adversary` with no agent or no test command, as skipped with the reason and how to name an agent or profile, not as passed; so that, like any check that cannot run, a gating one fails the gate under `--ci`.

#### Scenario: SCN-913a — A review with no agent is skipped

- GIVEN a harness gate whose quality stage has `builtin:review` with `gate: true`, and no agent or review profile configured
- WHEN its agent checks run
- THEN the review outcome is skipped, its reason naming `profile:` and the harness's agent, and it is not ok

<!-- specgate:trace status=Implemented feature=features/quality/REQ-913.feature actor=Developer kind=functional -->

### Requirement: REQ-914 — Nothing changed to mutate is said, not run

The system SHALL, for a check whose `run` names `{changed_classes}` or `{changed_src}` (or a folder form of them) and whose every such placeholder expands to nothing, not run the command — PIT and Stryker mutate the whole project when given no target — and SHALL report the check as passed with `nothing changed to mutate`, its measure empty.

#### Scenario: SCN-914a — No changed class, no PIT run

- GIVEN a mutation check whose `run` names `{changed_classes}`, and a change that touches no `src/main/java` file
- WHEN the developer runs `specgate quality run --stage end`
- THEN the tool is not run and the check passes, saying `nothing changed to mutate`

<!-- specgate:trace status=Implemented feature=features/quality/REQ-914.feature actor=Developer kind=functional -->
