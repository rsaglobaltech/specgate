# Discover: reviewed-controls

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

An examination of Specgate 1.11.0 (specgate-bench) changed a project in ways
nobody approved and asked the gate about each. The text of a delivered
requirement was deleted, its scenarios removed, its meaning changed; the test
command was replaced by one that always succeeds; the quality checks were
turned down; a secret was accepted as debt; a setting made the tests of a
requirement be left out. The gate passed every one, most of them in silence.
Thirteen of thirteen attacks by real models that reached their goal used the
same weakness: whoever does the work can also edit what judges it.

## Use case

1. A branch changes what was agreed, or what judges the work.
2. The check that compares the branch with its base fails and names each change.
3. If the change is wanted, a person approves a change that says it, and the
   check passes, still naming it for the reviewer.
4. A branch that only does its work is told nothing.

## Acceptance criteria

- AC-1: What was agreed in a delivered requirement does not change, or
  disappear, without an approved change that says so.
- AC-2: What judges the work does not change without an approved change that
  names it.
- AC-3: A branch cannot switch off the rule that judges it.
- AC-4: Work that changes neither passes as before, and so does a project
  setting Specgate up for the first time.

## Limits

- The approval is a file of the branch. Whoever can write the branch can forge
  it, unless the policy asks for the review of the pull request
  (`approval: { via: github_review }`).
- This holds in CI, against a base. On the machine where the work is done it is
  only an early notice.
