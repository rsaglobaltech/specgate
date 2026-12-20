Feature: The same suite on the same code is not run again

  @REQ-967 @SCN-967a
  Scenario: Only a change's document changed
    Given a project whose suite passed in the last `specgate check`
    When discover.md of an open change is edited and `specgate check` runs again
    Then the tests are not run, and the tests stage passes with `suite_cached`

  @REQ-967 @SCN-967b
  Scenario: The code changed
    Given a project whose suite passed in the last `specgate check`
    When a source file is edited and `specgate check` runs again
    Then the suite runs

  @REQ-967 @SCN-967c
  Scenario: A failed run
    Given a project whose suite failed in the last `specgate check`
    When `specgate check` runs again on the same code
    Then the suite runs
