Feature: `specgate <command> --help --json` describes the command as one JSON document

  @REQ-868 @SCN-868a
  Scenario: One command, as JSON
    Given the CLI
    When an agent runs `specgate status --help --json`
    Then stdout is one JSON document with `command` `status`, its summary, `json.key` `status`, `jsonFields` including `next.argv:array`, `mcp` `specgate_status`, `--project-dir` among its flags, and `diagnostics` as a list

  @REQ-868 @SCN-868b
  Scenario: A sub-command, with its argument
    Given the CLI
    When an agent runs `specgate change new --help --json`
    Then `command` is `change new`, `mcp` is `specgate_change_new`, and the flag `--capability` has its argument

  @REQ-868 @SCN-868c
  Scenario: Every command's flags are its help's flags
    Given every command and sub-command the CLI has
    When a test runs each with `--help --json` and with `--help`
    Then each answer is JSON, and its flags are exactly the flags the human help lists

  @REQ-868 @SCN-868d
  Scenario: A name that is no command
    Given the CLI
    When an agent runs `specgate nope --help --json`
    Then it exits 2 and stdout is a JSON document whose diagnostic names `nope`
