Feature: With no base branch, what changed is not known

  @REQ-911 @SCN-911a
  Scenario: No base in CI fails the gate
    Given a git repository whose only branch is `feature/x`, with no remote and a quality check of stage `attempt`
    When the developer runs `specgate check --ci`
    Then it exits 1 with `quality_base_unknown`, naming `fetch-depth: 0`, `--base` and `SPECGATE_BASE`

  @REQ-911 @SCN-911b
  Scenario: No base outside CI warns and counts every new finding
    Given the same repository, a SARIF check of `scope: diff` whose tool reports a finding in a file the work did not touch, and an empty baseline
    When the developer runs `specgate quality run --stage attempt`
    Then it warns `quality_base_unknown` and the check fails on that finding

  @REQ-911 @SCN-911c
  Scenario: The commits check is skipped, not passed
    Given the same repository with a `commits` check
    When the developer runs `specgate quality run --stage attempt --json`
    Then the `commits` outcome is skipped, its reason naming the missing base branch
