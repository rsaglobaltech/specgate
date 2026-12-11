Feature: The harness agent is told its limits

  @REQ-858 @SCN-858a
  Scenario: A first attempt with a budget
    Given a harness run with `max_attempts: 2`, `timeouts: { agent: 300 }` and `max_cost_usd: 5`
    When the agent of the first attempt is started
    Then its prompt has `## Your limits` saying 300 seconds, attempt 1 of 2, and $5.00 with $0.00 spent

  @REQ-858 @SCN-858b
  Scenario: No budget set
    Given a harness run with no `max_cost_usd` and no `max_tokens`
    When the agent is started
    Then its prompt states the time and the attempt, and no budget
