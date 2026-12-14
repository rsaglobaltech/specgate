# Discover: faster-delivery

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The complex-project exam (six chained changes, Sonnet and Codex, with and
without Specgate) showed what Specgate is worth — an agent asks instead of
deciding alone, and what was agreed stays written — and what it costs: two to
five times as long per change. The time is not spent in the commands. It is
spent in the agent's turns, and Specgate causes most of them: documents
scaffolded that a small change does not need, instructions refused when
several changes are open, and a gate that runs the same tests over and over.
If delivering with Specgate stays that slow, teams will turn it off.

## Use case

1. A developer asks an agent for a small change: one rule, one requirement.
2. The agent opens the change, reads what to write in one answer, writes the
   requirement, its test and the code, and runs the gate as often as it needs.
3. The gate answers in the time the project's tests take, and at once when
   nothing the tests read has changed.

## Acceptance criteria

- AC-1: A small change asks only for its story and its requirements; the
  design and the tasks are written when someone has something to say in them.
- AC-2: An agent gets everything a change needs written in one answer, even
  with several changes open.
- AC-3: Running the gate again on the same code does not run the same tests
  again.
- AC-4: The scenarios of the delivered requirements run together, not one
  requirement at a time.
