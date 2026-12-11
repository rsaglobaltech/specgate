Feature: `specgate_describe` tells the agent what else there is

  @REQ-866 @SCN-866a
  Scenario: Every tool, one line each
    Given the MCP server
    When a client calls `specgate_describe` with no argument
    Then the answer has one entry per tool the server has, each with its name, a summary of one line and `listed`

  @REQ-866 @SCN-866b
  Scenario: One tool, in full
    Given the MCP server
    When a client calls `specgate_describe` with `name: "specgate_new"`
    Then the answer has its description, an input schema whose `required` names `projectDir` and `title`, and the command `new`

  @REQ-866 @SCN-866c
  Scenario: A name no tool has
    Given the MCP server
    When a client calls `specgate_describe` with `name: "specgate_nope"`
    Then the call is an error that says no tool has that name and names `specgate_describe`
