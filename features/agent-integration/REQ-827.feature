Feature: Specgate's MCP server for Claude Code

  @REQ-827 @SCN-827a
  Scenario: The project's servers kept
    Given a project whose `.mcp.json` has a `github` server
    When the Developer runs `specgate mcp install --client claude-code` in it
    Then `.mcp.json` has `mcpServers.specgate` running `mcp serve`, and still its `github` server
