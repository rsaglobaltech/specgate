Feature: On the base branch there is nothing to compare with

  @REQ-956 @SCN-956a
  Scenario: The first check after adopting, on main
    Given a repository with only `main`, adopted with uncommitted `.specgate/gate.yaml`
    When the developer runs `specgate check` on `main`
    Then no `controls_changed_on_branch` warning is shown, and the id check says this is the base branch

  @REQ-956 @SCN-956b
  Scenario: A CI build of main
    Given a repository with only `main`, on `main`, with no uncommitted change
    When `specgate quality run --stage ci --json` runs
    Then no check fails for an unknown base, and no file counts as changed

  @REQ-956 @SCN-956c
  Scenario: A branch still compares with main
    Given the same repository and a branch `my-change` started from `main`
    When the developer runs `specgate quality run --stage attempt --json` on `my-change`
    Then the base is `main`
