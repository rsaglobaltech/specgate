# Discover: studio-person-writes

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Approving a change is a person's act: the command refuses it when it does not
run in a terminal (REQ-746). The studio's Approve did not hold the same line: a
process with a shell, such as an agent, could approve through a running studio
by posting the approval itself, with the token the studio's page carries.
Found on 2026-12-02, auditing the studio.

## Use case

1. A person opens Review in the studio and presses Approve: it is recorded, as today.
2. An agent posts the same approval from a shell: it is refused, and nothing is recorded.

## Acceptance criteria

- AC-1: Approve pressed in the studio's page still records the approval, alone or in a team behind its proxy.
- AC-2: An approval posted without a browser's origin is refused and records nothing.
- AC-3: The studio's other writes (answers, notes, settings) are unchanged.
