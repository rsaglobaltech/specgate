Feature: Every agent specgate starts has a time limit

  @REQ-857 @SCN-857a
  Scenario: A drafting agent hangs
    Given `SPECGATE_AGENT_TIMEOUT=1` and a drafting agent that writes outside its change and then never returns
    When specgate runs it
    Then it ends within seconds as failed, says the agent was stopped at its 1 s limit and names `SPECGATE_AGENT_TIMEOUT`, and the file outside the change is put back

  @REQ-857 @SCN-857b
  Scenario: `change author` with an agent that hangs
    Given `SPECGATE_AGENT_TIMEOUT=1` and an agent that never returns
    When the person runs `specgate change author <id> --artifact discover --agent …`
    Then it exits 1 within seconds, saying the agent was stopped at its 1 s limit and naming `SPECGATE_AGENT_TIMEOUT`
