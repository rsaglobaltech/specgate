# Discover: agent-commits

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

When the harness runs an agent, it judges what the agent changed by looking at
the work it has not saved into the history. An agent that saves its own work
gets the wrong answer in both directions. If the work is right, it is failed as
if it had written nothing. If it changed the agreed rules, which it may not
touch, nobody sees it and the work is delivered. Both happened in the exam of
1.11.0, and an agent does it without meaning to: saving one's work is a habit.

## Use case

1. An agent works on a requirement and saves its work itself, once or several
   times.
2. The harness judges everything it changed since it began, saved or not.
3. Right work is delivered. Work that touches what the agent may not change is
   refused, and the agent is told which files.
4. If the agent told the history to hide some files, they are seen all the same,
   or the run stops and says why.

## Acceptance criteria

- AC-1: Right work is delivered whether the agent saved it or not.
- AC-2: No way of saving or hiding a change takes it out of the harness's sight.
- AC-3: A reviewer's session leaves nothing behind, saved or not.
- AC-4: An agent that saves nothing sees no difference.

## Limits

- The agent's own notes on what it saved are lost: the harness writes one entry
  for the whole requirement, as it does today.
- Without a sandbox an agent can still write outside its copy of the project:
  that is another finding, SG-13.
