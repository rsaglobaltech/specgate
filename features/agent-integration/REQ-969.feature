Feature: The tools a release must be examined with are configured

  @REQ-969 @SCN-969a
  Scenario: An exam with no tool named
    Given `.specgate/compat.yaml` with `required: [codex]` and `optional: [claude, opencode]`, and a fake codex and a fake claude
    When the Developer runs `specgate compat run --level L0 --runs 1`
    Then runs.jsonl has a line for codex and none for another tool

  @REQ-969 @SCN-969b
  Scenario: An optional tool, named
    Given the same file
    When the Developer runs `specgate compat run --tool claude --level L0 --runs 1`
    Then runs.jsonl has a line for claude

  @REQ-969 @SCN-969c
  Scenario: A name that is not a tool
    Given `.specgate/compat.yaml` with `required: [claude, codexx]`
    When the Developer runs `specgate compat check-release`
    Then it exits non-zero with `compat_config_invalid`, naming codexx and the tools there are

  @REQ-969 @SCN-969d
  Scenario: Nothing required
    Given `.specgate/compat.yaml` with `required: []`
    When the Developer runs `specgate compat check-release`
    Then it exits non-zero with `compat_config_invalid`, and does not say the release was examined
