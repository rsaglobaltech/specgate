@change:live-progress
Feature: What the step is on

  @REQ-994 @SCN-994a
  Scenario: A runner that names its files
    Given tests that print `PASS src/orders/cancel.spec.ts` while they run
    When the live lines are drawn
    Then they show `PASS src/orders/cancel.spec.ts`

  @REQ-994 @SCN-994b
  Scenario: A line that would break the screen
    Given tests that print a line of 400 characters with colours and a cursor movement
    When the live lines are drawn on a terminal 80 wide
    Then one line of at most 80 characters is shown, without either
