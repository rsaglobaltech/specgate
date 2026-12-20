@change:harness-trust
Feature: Protecting more paths without losing the defaults

  @REQ-974 @SCN-974a
  Scenario: One more path
    Given `protected_paths_extra: ["infra/**"]` and an agent that edits `infra/main.tf` and `CLAUDE.md`
    When a tool runs `specgate harness run --req REQ-000`
    Then the attempt fails naming both files

  @REQ-974 @SCN-974b
  Scenario: A list that drops the defaults
    Given `protected_paths: [.gitlab-ci.yml]`
    When a person runs `specgate harness doctor`
    Then it warns that `CLAUDE.md` and the other defaults are left out, and names `protected_paths_extra`
