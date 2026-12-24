@change:hostile-text
Feature: Hostile text does not leave the gate hanging

  @REQ-1011 @SCN-1011a
  Scenario: Thousands of empty lines
    Given a project whose `spec.md` ends with 200,000 empty lines and one word
    When the Developer runs `specgate check`
    Then it answers within 10 seconds more than without them

  @REQ-1011 @SCN-1011b
  Scenario: The first name of the tool is still found
    Given a project whose `spec.md` has a marker with the tool's first name
    When the Developer runs `specgate check`
    Then it fails and says how to migrate, as before
