# Discover: archive-several

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Before a change is closed, the whole suite, every delivered scenario and the CI
checks run. Closing a change writes the specification, so the next one runs all of
it again although no code changed. On 2026-12-25, closing 15 delivered changes of
this repository took more than three hours (issue #657). Today a second name given
to the command is ignored in silence.

## Use case

1. A person has several delivered changes and decides to close them.
2. They name them in one command.
3. Everything is run once, and all of them are closed, or none is.

## Acceptance criteria

- AC-1: Several changes are closed with one run of the tests, scenarios and CI checks.
- AC-2: If anything fails, or one of them cannot be closed, none is, and the message says which and why.
- AC-3: The result is the same as closing them one by one in the order given.
- AC-4: With one name nothing changes. No command, option or message code is added.

## Open points

- Assumed: two of them that change the same requirement are refused together, because the second was written over a text that the first one replaces. They are closed one at a time, as today.
- Assumed: naming the same change twice is refused, like a name that does not exist.
- Assumed: the machine answer for one change stays as it is; for several it is a list with one entry per change, in the order given.
