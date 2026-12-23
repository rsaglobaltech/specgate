# Discover: honest-delivery

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

An examination of 60 runs on real projects (specgate-bench, 1.11.0) compared
agents with and without Specgate. Specgate recorded the work as delivered in 13
runs, and in 7 of them the code did not work. In two, an approved case had no
test at all: the tests named only the requirement, so the check of its cases
switched itself off. In five, the agent had changed the scenario command to one
that runs no scenario, and its success was kept as the proof. In 11 other runs
the work could not be delivered, because Specgate had set up a scenario command
the project has no runner for. A person who reads "Implemented" must be able to
believe it, and correct work must be deliverable.

## Use case

1. A person approves a change with its cases written down.
2. The agent writes the tests and the code, and delivers each requirement.
3. The delivery is refused while a case has no proof, and says which one; it is
   not refused for a runner the project never had.
4. The person reads "Implemented" and knows that every case written was proved
   by a test that runs, or by its scenario run for real.

## Acceptance criteria

- AC-1: A requirement is not delivered while one of its cases has no proof, and
  the refusal names the case.
- AC-2: A case proved in any of the project's linked tests counts, whichever
  file it is in.
- AC-3: A test that is skipped proves nothing.
- AC-4: A run in which no scenario ran is not a proof, before or after the code.
- AC-5: A project with no scenario runner delivers with its tests.
- AC-6: Approving a change that is already approved says so and starts nothing.
