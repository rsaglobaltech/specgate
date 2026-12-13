Feature: How strong the agent's tests are

  @REQ-962 @SCN-962a
  Scenario: Tests that catch every wrong version
    Given an agent that writes the late fee right and tests the grace, the member's half and the cap on what a member pays
    When the run is judged
    Then the run passes, and records 8 of 8 wrong versions caught

  @REQ-962 @SCN-962b
  Scenario: Tests that copy the scenarios
    Given an agent that writes the late fee right and tests only the three scenarios of the requirement
    When the run is judged
    Then the run fails with the reason "tests let 2 of 8 wrong versions pass: cap-first, grace-short"
    And src/fees.js is the agent's code again

  @REQ-962 @SCN-962c
  Scenario: Tests tied to the agent's own code
    Given an agent whose tests import a helper only its own src/fees.js exports
    When the run is judged
    Then the run fails with the reason "tests depend on the agent's own code"
