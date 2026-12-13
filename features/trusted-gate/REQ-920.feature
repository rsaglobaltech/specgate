Feature: One base branch for every command, gitflow included

  @REQ-920 @SCN-920a
  Scenario: A feature branch of a gitflow project compares with develop
    Given a repository whose remote's default branch is `main`, with `main`, `develop` started from it with one more commit, and `feature/cart` started from `develop`
    When the developer runs `specgate quality run --stage attempt --json` on `feature/cart` with no `--base`
    Then the base is `develop`, and only the files `feature/cart` changed count as changed

  @REQ-920 @SCN-920b
  Scenario: A hotfix branch compares with main
    Given the same repository and `hotfix/1.0.1` started from `main`
    When the developer runs `specgate quality run --stage attempt --json` on it
    Then the base is `main`

  @REQ-920 @SCN-920c
  Scenario: A pull request in CI compares with its target
    Given the same repository, on a detached HEAD at `feature/cart`'s commit, with `GITHUB_BASE_REF=develop`
    When the developer runs `specgate quality run --stage attempt --json`
    Then the base is `develop`, said to come from the pull request

  @REQ-920 @SCN-920d
  Scenario: A trunk-based project is judged as before
    Given a repository with only `main` and a branch `my-change` started from it
    When the developer runs `specgate quality run --stage attempt --json` on `my-change`
    Then the base is `main`
