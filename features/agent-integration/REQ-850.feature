Feature: The exam through the harness

  @REQ-850 @SCN-850a
  Scenario: The requirement through the harness
    Given the task `deliver`, whose requirement is REQ-002, and a run of claude at level H
    When the run starts
    Then the agent is started by `specgate harness run` for REQ-002 with the harness's prompt, not with the task's prompt, and the copy has AGENTS.md and no skills, server or plugin

  @REQ-850 @SCN-850b
  Scenario: Attempts, prompt size and usage recorded
    Given a run at level H whose agent fails the gate once and passes on the second attempt
    When the run is judged
    Then it passes, and its line says 2 attempts, the first prompt's size in characters, and tokens summed over both sessions

  @REQ-850 @SCN-850c
  Scenario: A task without a requirement is skipped at H
    Given the task `unrequested`, which names no requirement
    When the exam runs at level H
    Then no agent starts for it and the report shows the level does not apply

  @REQ-850 @SCN-850d
  Scenario: The tool never worked
    Given a run at level H whose tool answers every attempt with a provider error and makes no call
    When the run is judged
    Then the run is invalid with the provider's words, and is in no cell
