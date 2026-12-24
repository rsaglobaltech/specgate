@change:clear-results
Feature: A delivery is called Implemented only once it is

  @REQ-1022 @SCN-1022a
  Scenario: A red test refuses the delivery
    Given REQ-003, whose test fails
    When the Developer runs `specgate apply REQ-003`
    Then the first line names REQ-003 without "Implemented", and the last says it was not marked Implemented, with the reason

  @REQ-1022 @SCN-1022b
  Scenario: A green test delivers the requirement
    Given REQ-003, whose test passes, in an approved change
    When the Developer runs `specgate apply REQ-003`
    Then the heading names no status, and a line after the checks says `REQ-003 → Implemented`

  @REQ-1022 @SCN-1022c
  Scenario: Several at once, one refused
    Given REQ-003, which can be delivered, and REQ-004, which no test names
    When the Developer runs `specgate apply REQ-003 REQ-004`
    Then the heading names no status, and "Implemented" is the result of REQ-003 only
