# Discover: affected-by-default

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The first check after each change of code runs every test: about 90 seconds in
Bitwarden, in each check and each delivery of an afternoon's work. Running only
the tests a change can break exists, but it has to be set up by hand, and none
of the projects of the exam we looked at had done it. When it is set up, a
delivery runs only the tests of its own requirement: a change to code that many
features share can break them, and nobody sees it until later.

## Use case

1. The agent changes some code and checks its work. Only the tests that reach
   that code run, whichever requirement they belong to.
2. When the change reaches much of the project, or nobody can tell what it
   reaches, every test runs, as today.
3. Before a change is closed, and always in CI, every test runs.
4. If that finds a failure the short run had not seen, the project is told, and
   goes back to running everything on that machine.

## Acceptance criteria

- AC-1: On a machine, check and delivery run the tests that reach what changed,
  with nothing to set up, where Specgate knows how to ask for them.
- AC-2: What it cannot tell runs everything, and says why.
- AC-3: No change is closed, and nothing passes CI, without every test.
- AC-4: On real changes of three projects, with faults added in shared code, the
  short run misses no failure the whole suite sees; a kind of project where it
  misses one keeps running everything.
- AC-5: What an agent reads in the same work — instructions and answers — grows
  by 3 % at most.

## Limits

- Tests that reach the code from outside, as a person or another system does, cannot
  be told from what they import: they run by module, or all of them.
- A failure far from the change may be seen when the change is closed or in CI,
  and not at its delivery.
- The machine's memory of what passed can be edited by whoever works there: only
  CI proves.
