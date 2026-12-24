@change:agent-commits
Feature: What a session changed in git's own settings stops the run

  @REQ-1001 @SCN-1001a
  Scenario: A file hidden from git
    Given an agent that writes `.npmrc` and adds it to the repository's `info/exclude`
    When the Developer runs `specgate harness run`
    Then the requirement stops with `git_settings_changed`, naming `info/exclude`, and nothing is delivered
