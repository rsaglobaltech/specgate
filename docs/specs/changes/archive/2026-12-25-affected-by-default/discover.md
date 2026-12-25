# Discover: affected-by-default

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

A delivery can run only the tests of its own requirement, when the project is
set up so. A change to code that many features share can break the others, and
integration and end-to-end tests are often run by nobody. A change can be closed
today without anyone having run them all.

Running by default only the tests a change can break was studied for this change
and left out. In Bitwarden one change in three would have run short, from about
25 seconds to 8, and each way of telling which tests a change reaches missed
some: the files every test loads first, and the code of other folders. A green
that is not one costs more than the wait.

## Use case

1. A person closes a change whose requirements are delivered.
2. Every test, every scenario and the checks kept for CI run, unless they passed
   already on the same code.
3. If one fails, the change stays open and the person is told which.
4. If the project has end-to-end tests that none of its commands runs, the person
   is told, and how to add them.

## Acceptance criteria

- AC-1: No change is closed while a test, a scenario or a CI check fails.
- AC-2: What passed already on the same code does not run again.
- AC-3: End-to-end tests nobody runs are said, and do not stop the close.

## Limits

- A failure far from the change may be seen when the change is closed or in CI,
  and not at its delivery.
- The machine's memory of what passed can be edited by whoever works there: only
  CI proves.
