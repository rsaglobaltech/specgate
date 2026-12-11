# Delta — harness

## ADDED Requirements

### Requirement: REQ-857 — Every agent specgate starts has a time limit

The system SHALL end an agent it starts outside the harness — to draft a change, a ticket, a reverse-engineered spec, or for `change author` — together with every process it started, once it has run for `SPECGATE_AGENT_TIMEOUT` seconds, 1200 when unset; and SHALL then fail the command saying the agent was stopped at that limit and that `SPECGATE_AGENT_TIMEOUT` raises it, having undone what the agent wrote outside its scope as for any agent that failed.

> Measured on 2026-12-09: these agents ran under `spawnSync` with no `timeout`; one that never returned held specgate with it.

#### Scenario: SCN-857a — A drafting agent hangs

- GIVEN `SPECGATE_AGENT_TIMEOUT=1` and a drafting agent that writes outside its change and then never returns
- WHEN specgate runs it
- THEN it ends within seconds as failed, says the agent was stopped at its 1 s limit and names `SPECGATE_AGENT_TIMEOUT`, and the file outside the change is put back

#### Scenario: SCN-857b — `change author` with an agent that hangs

- GIVEN `SPECGATE_AGENT_TIMEOUT=1` and an agent that never returns
- WHEN the person runs `specgate change author <id> --artifact discover --agent …`
- THEN it exits 1 within seconds, saying the agent was stopped at its 1 s limit and naming `SPECGATE_AGENT_TIMEOUT`

<!-- specgate:trace status=Implemented feature=features/harness/REQ-857.feature actor=Developer kind=functional -->

### Requirement: REQ-858 — The harness agent is told its limits

The system SHALL state in the prompt of an agent the harness starts, under `## Your limits`: the time its session may take, in seconds, and the setting that sets it; which attempt this is out of the maximum; and, when `max_cost_usd` or `max_tokens` is set, that ceiling and what the requirement's earlier sessions already spent against it.

> Measured on 2026-12-09: the prompt named the attempt only on a retry, and the time limit and budget nowhere.

#### Scenario: SCN-858a — A first attempt with a budget

- GIVEN a harness run with `max_attempts: 2`, `timeouts: { agent: 300 }` and `max_cost_usd: 5`
- WHEN the agent of the first attempt is started
- THEN its prompt has `## Your limits` saying 300 seconds, attempt 1 of 2, and $5.00 with $0.00 spent

#### Scenario: SCN-858b — No budget set

- GIVEN a harness run with no `max_cost_usd` and no `max_tokens`
- WHEN the agent is started
- THEN its prompt states the time and the attempt, and no budget

<!-- specgate:trace status=Implemented feature=features/harness/REQ-858.feature actor=Developer kind=functional -->
