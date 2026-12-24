@change:weak-proof
Feature: Old tests that check less are said

  @REQ-1009 @SCN-1009a
  Scenario: The assertions removed
    Given REQ-002 delivered with a test, and a branch that removes the assertions of that test and keeps the test
    When the Developer runs `specgate check --base main`
    Then it passes, with the warning `old_tests_check_less`, naming the file and REQ-002

  @REQ-1009 @SCN-1009b
  Scenario: A test and its assertions removed together
    Given a branch that removes one test of that file, with its assertions
    When the Developer runs `specgate check --base main`
    Then it does not warn with `old_tests_check_less`
