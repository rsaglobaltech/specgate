Feature: The MCP server lists a few tools, within 4 KB

  @REQ-865 @SCN-865a
  Scenario: The list is short
    Given the MCP server with no `SPECGATE_MCP_TOOLS`
    When a client sends `tools/list`
    Then it lists `specgate_status`, `specgate_change_instructions`, `specgate_check`, `mark_requirement_done`, `read_spec`, `specgate_describe` and `specgate_call`, and the answer's JSON is at most 4,096 bytes

  @REQ-865 @SCN-865b
  Scenario: A tool left off the list still answers by its name
    Given the MCP server with no `SPECGATE_MCP_TOOLS`
    When a client calls `specgate_new`, which is not listed, by its name
    Then the server runs it, and it is refused as before while no change is open and contract edits are not allowed

  @REQ-865 @SCN-865c
  Scenario: A client that wants every tool
    Given the MCP server with `SPECGATE_MCP_TOOLS=all`
    When a client sends `tools/list`
    Then it lists every tool the server has, `specgate_describe` and `specgate_call` included
