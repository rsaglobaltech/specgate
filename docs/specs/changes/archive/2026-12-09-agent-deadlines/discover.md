# Discover: agent-deadlines

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #588. Specgate starts an agent for more than the harness: drafting a
change from a brief, a ticket, reverse-engineering, `change author`. None of
those has a time limit, so an agent that hangs hangs specgate with it, with
nothing on screen to say why.

The harness agent does have limits — a time limit per session, a number of
attempts, a cost or token budget — but its prompt never says them. It cannot
pace itself against a limit it does not know, and learns of one only by
being stopped.

## Use case

1. A person runs a specgate command that starts an agent.
2. The agent stops answering.
3. At its time limit specgate ends it and says which agent, the limit, and how to raise it.
4. In the harness, the agent's prompt says how long its session may take, which attempt this is of how many, and the budget when one is set.

## Acceptance criteria

- AC-1: Every agent specgate starts outside the harness has a time limit, 20 minutes unless the person sets another.
- AC-2: An agent ended at its limit is reported as such: the limit, and how to raise it; nothing it was not allowed to write is left behind.
- AC-3: The harness agent's prompt states its session's time limit and the attempt number out of the maximum.
- AC-4: When a cost or token budget is set, the prompt states it and what is already spent.
