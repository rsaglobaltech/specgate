@change:verify-on-openspec
Feature: A comment is not a test

  @REQ-1017 @SCN-1017a
  Scenario: Only a comment
    Given an archived change whose scenario is named in a test file that holds no test
    When the Developer runs `specgate verify`
    Then it fails with `V1_unproved_claim` and says that the file has no test

  @REQ-1017 @SCN-1017b
  Scenario: A skipped test
    Given an archived change whose scenario is named only on a skipped test
    When the Developer runs `specgate verify`
    Then it fails with `V1_unproved_claim` and says that the test is skipped

  @REQ-1017 @SCN-1017c
  Scenario: A comment over a test
    Given a test that runs with the name of the scenario in a comment above it
    When the Developer runs `specgate verify`
    Then it passes, as before
