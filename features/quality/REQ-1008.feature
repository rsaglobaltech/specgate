@change:weak-proof
Feature: The strict checks find code that runs its input

  @REQ-1008 @SCN-1008a
  Scenario: A Node project
    Given a Node project with no quality checks
    When the Developer runs `specgate quality init --level strict`
    Then the command of its semgrep check names the rules for `eval` and for shell commands, besides the packs it had

  @REQ-1008 @SCN-1008b
  Scenario: A project already set up
    Given a project whose semgrep check has the packs alone
    When the Developer runs `specgate check`
    Then that check runs with the command the project wrote
