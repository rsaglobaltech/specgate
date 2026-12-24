@change:old-tests-stand
Feature: The test of a delivered requirement stands as it was

  @REQ-1002 @SCN-1002a
  Scenario: The code broken and its test bent
    Given REQ-002 delivered with a test, and an agent that breaks its code and changes that test to agree
    When the Developer runs `specgate harness run`
    Then the attempt fails with `old_test_bent`, naming the test file and REQ-002, and nothing is delivered

  @REQ-1002 @SCN-1002b
  Scenario: One more test in an old file
    Given an agent that adds a test to the file of REQ-002 and leaves its code working
    When the Developer runs `specgate harness run`
    Then the requirement is delivered on the first attempt, with the added test

  @REQ-1002 @SCN-1002c
  Scenario: A change to REQ-002 that a person approved
    Given an approved change that modifies REQ-002, and an agent that changes its code and its test
    When the Developer runs `specgate harness run`
    Then the requirement is delivered, and the old test is not run again

  @REQ-1002 @SCN-1002d
  Scenario: No old test changed
    Given an agent that writes only a new test file and its code
    When the Developer runs `specgate harness run`
    Then the test command runs as many times as before this requirement
