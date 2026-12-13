Feature: A stale local branch is not the base

  @REQ-922 @SCN-922a
  Scenario: Origin's develop wins over a stale local one
    Given a clone whose local `develop` is two commits behind `origin/develop`, and `feature/cart` started from `origin/develop`
    When the developer runs `specgate quality run --stage attempt --json` on `feature/cart`
    Then the base is `origin/develop`
