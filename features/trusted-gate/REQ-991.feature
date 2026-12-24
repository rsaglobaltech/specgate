@change:tests-run-once
Feature: The agent is told to deliver what it finished together

  @REQ-991 @SCN-991a
  Scenario: A change of three requirements
    Given an approved change with REQ-031, REQ-032 and REQ-033
    When an agent reads `specgate change instructions apply --json`
    Then it is told to run `specgate apply REQ-031 REQ-032 REQ-033` once they are written, and not a `check` after each
