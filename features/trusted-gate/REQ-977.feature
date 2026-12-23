@change:honest-delivery
Feature: A requirement is delivered when each of its scenarios is proved

  @REQ-977 @SCN-977a
  Scenario: One case without a test
    Given REQ-031 with SCN-031a and SCN-031b, and one test, which names SCN-031a
    When the Developer runs `specgate apply REQ-031`
    Then apply refuses with `apply_scenario_not_proved` naming SCN-031b, and REQ-031 is not Implemented

  @REQ-977 @SCN-977b
  Scenario: The test names only the requirement
    Given REQ-031 with SCN-031a and SCN-031b, and one test, which names REQ-031 and neither scenario
    When the Developer runs `specgate apply REQ-031`
    Then apply refuses with `apply_scenario_not_proved` naming SCN-031a and SCN-031b

  @REQ-977 @SCN-977c
  Scenario: Each case in its own test file
    Given REQ-031 with SCN-031a named in one test file and SCN-031b in another
    When the Developer runs `specgate apply REQ-031`
    Then REQ-031 is Implemented, and `specgate check` reports no `scenario_not_covered` for it

  @REQ-977 @SCN-977d
  Scenario: A single case
    Given REQ-032 with the one scenario SCN-032a, and a test that names REQ-032 only
    When the Developer runs `specgate apply REQ-032`
    Then apply refuses with `apply_scenario_not_proved` naming SCN-032a, and delivers once the test names it

  @REQ-977 @SCN-977e
  Scenario: Delivered by hand on a branch
    Given a branch that writes REQ-031 as Implemented in the specification while no test names SCN-031b
    When CI runs `specgate check --base main`
    Then the gate fails naming SCN-031b
