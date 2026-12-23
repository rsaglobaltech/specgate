@change:honest-delivery
Feature: A run in which no scenario ran is not a proof

  @REQ-979 @SCN-979a
  Scenario: A command that ignores the scenarios
    Given a Maven project with no Cucumber, `bdd: required`, and `bdd_cmd: mvn test -Dcucumber.filter.tags="{tags}"`, which passes
    When the Developer runs `specgate apply REQ-031`
    Then apply refuses with `apply_no_scenario_ran`, and no evidence of a delivery is kept

  @REQ-979 @SCN-979b
  Scenario: The runner found none
    Given a `bdd_cmd` that runs Cucumber, passes, and prints `0 scenarios`
    When the Developer runs `specgate apply REQ-031`
    Then apply refuses with `apply_no_scenario_ran`

  @REQ-979 @SCN-979c
  Scenario: The before could not run
    Given a `bdd_cmd` that fails before any scenario starts
    When the Developer runs `specgate evidence before REQ-031`
    Then `before/run.json` says that no scenario ran, and the command does not call it red
