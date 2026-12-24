@change:verify-on-openspec
Feature: How the tests run is said on OpenSpec too

  @REQ-1020 @SCN-1020a
  Scenario: The test command emptied
    Given a branch that changes the `test` script of `package.json` to `true`
    When the Developer runs `specgate verify --since main`
    Then it warns with `controls_changed_on_branch`, with the script before and after

  @REQ-1020 @SCN-1020b
  Scenario: Nothing touched
    Given a branch that changes neither how the tests run nor reads the test runner
    When the Developer runs `specgate verify --since main`
    Then it says nothing of it
