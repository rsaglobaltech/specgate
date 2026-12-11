Feature: `specgate_call` runs any tool, under the same guards

  @REQ-867 @SCN-867a
  Scenario: The same answer as the direct call
    Given a project, and the MCP server
    When a client calls `specgate_call` with `name: "read_spec"` and the project as `projectDir`
    Then the answer is the one a direct call of `read_spec` with the same arguments gives

  @REQ-867 @SCN-867b
  Scenario: The guard holds through it
    Given a project with no open change and contract edits not allowed
    When a client calls `specgate_call` with `name: "specgate_new"`
    Then the call is refused with the same reason a direct call of `specgate_new` gives, naming `mcpAllowContractEdits`

  @REQ-867 @SCN-867c
  Scenario: Not itself, not a name no tool has
    Given the MCP server
    When a client calls `specgate_call` with `name: "specgate_call"`, and then with `name: "specgate_nope"`
    Then both calls are errors, and nothing runs
