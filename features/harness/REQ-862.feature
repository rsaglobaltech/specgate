Feature: The prompt names the gate, with this specgate's path

  @REQ-862 @SCN-862a
  Scenario: On the machine, the command with its path
    Given a harness run with no `sandbox:` and the agent `claude -p --permission-mode acceptEdits < {prompt_file}`
    When the prompt for REQ-001 is built and the agent command is prepared
    Then the prompt holds the gate command for REQ-001 through this specgate — `specgate` or `node` with the absolute path of its `bin/specgate.js` — no longer says not to run `specgate`, and the agent's permissions allow that command

  @REQ-862 @SCN-862b
  Scenario: In a sandbox, as before
    Given a harness run whose `sandbox:` names a container image
    When the prompt for REQ-001 is built
    Then it does not name the gate command, and still says not to run `specgate` yourself
