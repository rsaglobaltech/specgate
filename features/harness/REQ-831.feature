Feature: The doctor checks each agent's credential for the sandboxes

  @REQ-831 @SCN-831a
  Scenario: Codex ready, Claude without its credential
    Given `sandbox: { engine: sbx, kit: shell }`, a profile whose agent is `codex exec …` and a default agent `claude -p …`, and sbx holding only the global service secret `openai`
    When the Developer runs `specgate harness doctor --no-probe --json`
    Then the codex agent shows the credential `openai` held, and the claude agent shows `anthropic` missing and failed, with the fix `sbx secret set anthropic`
