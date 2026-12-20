@change:harness-trust
Feature: The CI file of every provider is protected

  @REQ-973 @SCN-973a
  Scenario: Every provider
    Given the files `ci init` writes for each provider
    When an attempt edits or creates any of them
    Then it is a violation naming that file

  @REQ-973 @SCN-973b
  Scenario: A new pipeline in a GitLab project
    Given a project with the default protected paths and an agent that creates `.gitlab-ci.yml`
    When a tool runs `specgate harness run --req REQ-000`
    Then the attempt fails with `agent_touched_protected_path` naming `.gitlab-ci.yml`
