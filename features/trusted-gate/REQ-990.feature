@change:tests-run-once
Feature: What needs no run is said before any run

  @REQ-990 @SCN-990a
  Scenario: A change nobody approved
    Given REQ-031 of a change no person approved, with its test and its code
    When the Developer runs `specgate apply REQ-031`
    Then apply refuses for the approval, and the test command did not run

  @REQ-990 @SCN-990b
  Scenario: A runner the project does not have
    Given a Maven project without Cucumber whose policy says `bdd: required` and whose `bdd_cmd` filters by Cucumber tags
    When the Developer runs `specgate apply REQ-031`
    Then apply refuses with `apply_no_scenario_ran`, saying that the project has no Cucumber and who can change it, and neither the tests nor `bdd_cmd` ran
