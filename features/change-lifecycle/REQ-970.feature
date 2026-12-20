@change:step-diagnostics
Feature: A comment inside a scenario does not hide its steps

  @REQ-970 @SCN-970a
  Scenario: A comment under the title
    Given a delta whose scenario has `<!-- SCN-050a -->` between its title and its three steps
    When the delta is validated
    Then the scenario has three steps and no finding is reported

  @REQ-970 @SCN-970b
  Scenario: A comment of several lines between two steps
    Given a scenario with a comment of three lines between its GIVEN and its WHEN
    When the delta is read
    Then the scenario has its three steps, and no line of the comment is a step

  @REQ-970 @SCN-970c
  Scenario: Archiving a commented scenario
    Given a delta whose scenario has a comment under its title
    When the delta is applied to its capability
    Then the capability's scenario has the three steps, and the comment is in the file
