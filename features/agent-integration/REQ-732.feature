Feature: The exam before a release

  @REQ-732 @SCN-732a
  Scenario: No run of this version
    Given no `.specgate/compat.yaml`, and runs recorded by an earlier version of Specgate only
    When the Developer runs `specgate compat check-release`
    Then it exits non-zero naming claude, codex and opencode as not examined with this version

  @REQ-732 @SCN-732b
  Scenario: Examined and green
    Given no `.specgate/compat.yaml`, and valid runs of the three tools at L0 on deliver with this version, all passed
    When the Developer runs `specgate compat check-release`
    Then it exits zero

  @REQ-732 @SCN-732c
  Scenario: An optional tool does not hold the release back
    Given `.specgate/compat.yaml` with `required: [claude, codex]` and `optional: [opencode]`, green runs of claude and codex with this version, and OpenCode's latest runs recorded by version 0.0.1
    When the Developer runs `specgate compat check-release`
    Then it exits zero, names claude and codex as examined, and notes that opencode was last examined with 0.0.1

  @REQ-732 @SCN-732d
  Scenario: A required tool still does
    Given the same file, and runs of this version for claude only
    When the Developer runs `specgate compat check-release`
    Then it exits non-zero naming codex as not examined, and no error names opencode
