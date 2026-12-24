@change:tests-run-once
Feature: The delivery and the check share the tests that passed

  @REQ-989 @SCN-989a
  Scenario: Delivered after a check that passed
    Given a project whose suite passed in the last `specgate check`, and no file changed since
    When the Developer runs `specgate apply REQ-031`
    Then REQ-031 is Implemented, the tests did not run, and apply says that they passed before on the same code

  @REQ-989 @SCN-989b
  Scenario: Checked after a delivery
    Given REQ-031 of an open change, delivered by `specgate apply REQ-031`, which ran the whole suite
    When the Developer runs `specgate check`
    Then the tests do not run, and the tests stage passes with `suite_cached`

  @REQ-989 @SCN-989c
  Scenario: The code changed in between
    Given a project whose suite passed in the last `specgate check`, and a source file edited since
    When the Developer runs `specgate apply REQ-031`
    Then the suite runs, and REQ-031 is not Implemented when it fails

  @REQ-989 @SCN-989d
  Scenario: Only its tests ran
    Given `test_cmd_affected` with `{files}`, and REQ-031 delivered by `specgate apply REQ-031`, which ran its test file alone
    When the Developer runs `specgate check`
    Then the whole suite runs

  @REQ-989 @SCN-989e
  Scenario: In CI
    Given a project whose suite passed in the last `specgate apply` on the same machine
    When `specgate check --ci` runs
    Then the whole suite runs
