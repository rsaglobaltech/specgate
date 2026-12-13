Feature: A base that was named and cannot be used is not replaced

  @REQ-921 @SCN-921a
  Scenario: A typo in --base is not silently replaced by main
    Given a repository with `main` and a branch started from it
    When the developer runs `specgate quality run --stage attempt --base mian`
    Then it warns that the base `mian` was not found, naming it, and does not measure against `main`
