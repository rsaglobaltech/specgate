Feature: `specgate --help --json` lists the commands

  @REQ-869 @SCN-869a
  Scenario: Every command, as JSON
    Given the CLI
    When an agent runs `specgate --help --json`
    Then stdout is one JSON document with the CLI's version and one entry per command of the surface, `change` with its sub-command `new`
