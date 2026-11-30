Feature: Codex runs Specgate's tools unattended

  @REQ-828 @SCN-828a
  Scenario: Approved and given time
    Given a fake codex whose `mcp add` writes the `[mcp_servers.specgate]` section, and a `config.toml` with a `model` line and another server
    When the Developer runs `specgate mcp install --client codex`
    Then the section has `default_tools_approval_mode = "approve"` and `startup_timeout_sec = 60`, and the `model` line and the other server are unchanged
