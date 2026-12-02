# Discover: studio-approve-any

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The studio approves only the drafts of the brief's modules. A change opened
any other way — `specgate change new`, or from a ticket — is listed in Changes
with its progress but no Review and no Approve, so a person who works in the
studio has to go to a terminal to approve it. And a change approved in the
studio gets no feature files until it is archived, while one approved with the
command gets them at once (REQ-660): the scenarios are not executable before
the code, and a project with `bdd: required` fails its gate. Found on
2026-12-02, auditing the studio.

## Use case

1. A person opens Changes and picks a change opened with `specgate change new`.
2. They read its requirements and checklist in Review, as for a draft of the brief, and press Approve.
3. It is approved, and its scenarios are feature files, as with the command.

## Acceptance criteria

- AC-1: Every open change not approved shows Review with its requirements, blockers and Approve, whether or not it is a draft of the brief's modules.
- AC-2: An approval made in the studio writes the change's feature files, as `specgate change approve` does.
- AC-3: Drafts of the brief's modules keep their Review as today.
