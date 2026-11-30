Feature: Specgate's MCP server for JetBrains agents

  @REQ-826 @SCN-826a
  Scenario: Air's servers kept
    Given a `~/.jetbrains/mcp/mcp.json` with a `youtrack` server
    When the Developer runs `specgate mcp install --client jetbrains`
    Then the file has `mcpServers.specgate` running `mcp serve`, and still its `youtrack` server

  @REQ-826 @SCN-826b
  Scenario: The AI Assistant's entry shown
    Given no `~/.jetbrains` folder
    When the Developer runs `specgate mcp install --client jetbrains --json`
    Then the answer has `global: true` and an `aiAssistant` entry with `mcpServers.specgate`, and the file was created
