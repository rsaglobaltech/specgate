# Delta — quality

## ADDED Requirements

### Requirement: REQ-959 — A check's mark says what happened to it

The system SHALL draw each quality check, in `specgate quality run` and `specgate check`, with `✔` only when it ran and passed, `✖` when it failed and gates — or did not run under the ci stage — `▲` when it failed and only advises, and `·` when it did not run outside the ci stage, and SHALL end `quality run` by counting the checks that passed, advised and did not run instead of calling them all passed.

#### Scenario: SCN-959a — An agent check outside the harness

- GIVEN a project whose checks are one that passes and `builtin:review`, which runs inside the harness only
- WHEN the developer runs `specgate quality run`
- THEN the passing check is drawn with `✔`, `review` with `·`, and the last line says 1 passed and 1 did not run

#### Scenario: SCN-959b — An advisory check that fails

- GIVEN a project whose only check fails and has `gate: false`
- WHEN the developer runs `specgate quality run`
- THEN the check is drawn with `▲`, the command exits 0, and the last line says 1 advised

<!-- specgate:trace status=Implemented feature=features/quality/REQ-959.feature actor=Developer kind=functional -->
