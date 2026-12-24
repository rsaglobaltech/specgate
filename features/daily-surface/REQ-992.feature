@change:live-progress
Feature: A command that takes time shows that it works

  @REQ-992 @SCN-992a
  Scenario: The tests of a delivery
    Given a terminal, and a project whose tests take ten seconds
    When a person runs `specgate apply REQ-031`
    Then while the tests run the screen shows the time they have run, growing, and once they end only the line `Tests` with its result and time

  @REQ-992 @SCN-992b
  Scenario: Any other command
    Given a terminal, and an agent that takes a minute to draft a module
    When a person runs `specgate propose --from-brief orders --agent "<command>"`
    Then the screen shows the step, the time it has run and the last thing the agent said

  @REQ-992 @SCN-992c
  Scenario: In CI
    Given the same project, with `CI` set
    When `specgate check` runs
    Then its output is byte for byte the one it gives today

  @REQ-992 @SCN-992d
  Scenario: A quick command
    Given a terminal
    When a person runs a command that ends in less than a second
    Then no live line is drawn

  @REQ-992 @SCN-992e
  Scenario: Stopped by hand
    Given the live lines on the screen
    When the person presses Ctrl-C
    Then the lines are erased, the cursor is visible, and nothing the command started is left running
