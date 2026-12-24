@change:live-progress
Feature: The time left is an estimate from the last run

  @REQ-993 @SCN-993a
  Scenario: The first run
    Given a project whose tests never ran through specgate on this machine
    When a person runs `specgate check`
    Then the live lines show the time run and no time left

  @REQ-993 @SCN-993b
  Scenario: The second
    Given tests that took 3 minutes in the last run that passed, and have run for 1
    When the live lines are drawn
    Then they show a bar a third full and `~2m left`

  @REQ-993 @SCN-993c
  Scenario: Slower than before
    Given tests that took 3 minutes in the last run, and have run for 4
    When the live lines are drawn
    Then they show `longer than last time (3m)` and no bar
