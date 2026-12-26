# Discover: verify-on-openspec

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

A team that writes its specifications with OpenSpec can already add
`specgate verify` and change nothing else. It checks little: tried on
2026-12-24 with a small project, it saw a scenario with no test and a requirement
deleted, and passed in silence a comment in place of a test, a skipped test, a
test bent to agree with wrong code, a requirement with another text and a test
command emptied. A project on Specgate's own files has some of these checks and
lacks one: in the bench of the same day, old tests that no longer prove anything
were the weakest point of the gate, 0 of 4.

Specgate keeps working alone, as today. This is for who prefers OpenSpec.

## Use case

1. The team works with OpenSpec as always and archives its change.
2. In the pull request, Specgate compares the branch with its base.
3. It fails when something agreed is gone with no change that says so, or when an
   old test had to change for the code to pass; and it names what a person should
   look at, a text edited by hand among it.

## Acceptance criteria

- AC-1: A scenario called done is proved by a test that runs, not by a comment.
- AC-2: What was agreed does not change unnoticed: gone, it fails; edited by hand, it is said.
- AC-3: Code that breaks what an old test proved does not pass by changing the
  test, with OpenSpec or with Specgate's own files.
- AC-4: A change in how the tests run is said.
- AC-5: Correct work passes: moving a file, renaming a test, adding cases.
- AC-6: No new command, option or file, and nothing written in `openspec/`.

## Open points

- Assumed: an archived change that modifies or removes a requirement is the approval; OpenSpec records no person, so who reviews the pull request is the control.
- Assumed: an old test that cannot even load on the new code, because a file moved, is said and does not fail.
- Assumed: a new test that names its scenario and checks too little still passes; only running the scenario would show it, and OpenSpec does not run them.
- Assumed: without a base to compare with, `verify` does what it does today, except that a comment or a skipped test no longer counts.
