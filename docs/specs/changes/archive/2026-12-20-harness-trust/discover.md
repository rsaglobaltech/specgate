# Discover: harness-trust

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Three gaps showed while driving the harness from another tool (#645, #646,
#647). A run told to resume went on with work already delivered, or ended
without saying why. The file that judges the work in CI was protected for one
provider only. And the tests an agent writes ran on the person's computer,
outside the isolation the agent itself is kept in.

## Use case

1. A person leaves the harness working, or another tool starts it.
2. The run is resumed, whatever state it was left in, and either goes on or
   says why it cannot.
3. The agent cannot change what judges it, whichever provider the team uses.
4. If the person asks for it, nothing the agent wrote runs on their computer.

## Acceptance criteria

- AC-1: Resuming never builds on work already delivered, and never ends without a reason.
- AC-2: Every CI file Specgate can write is protected, and a team can protect more without losing any.
- AC-3: A person can keep all of the project's commands isolated, and they never run on the computer instead.
- AC-4: Without asking for it, nothing changes.
