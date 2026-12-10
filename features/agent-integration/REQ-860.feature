Feature: The `Stop` hook lets a red gate go once told, and says so to the person

  @REQ-860 @SCN-860a
  Scenario: The first stop on a red gate
    Given a red gate and a message of the person's not yet refused
    When the agent stops
    Then the stop is refused (exit 2) with the findings for the agent

  @REQ-860 @SCN-860b
  Scenario: The second stop, still red
    Given a red gate and a message of the person's already refused once
    When the agent stops again
    Then the session ends (exit 0) and the hook prints `{"systemMessage": …}` saying the gate is still red, the work not finished, and the findings with their fixes
