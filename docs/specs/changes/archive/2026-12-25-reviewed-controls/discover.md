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
2. The check that compares the branch with its base names each change. It fails
   when the change removes or weakens something; otherwise it only warns, unless
   the project chose the strict policy.
3. If the change is wanted, a person approves a change that says it, and the
   check passes, still naming it for the reviewer.
4. A branch that only does its work is told nothing.

## Acceptance criteria

- AC-1: What was agreed in a delivered requirement does not disappear without an
  approved change that says so, and any other change to it is shown.
- AC-2: What judges the work is not weakened without an approved change that
  names it, and any other change to it is shown.
- AC-3: A branch cannot switch off the rule that judges it.
- AC-4: Work that changes neither passes as before, and so does a project
  setting Specgate up for the first time.

- AC-5: Ordinary work — a word corrected, a runner's setting, a threshold raised
  — is not stopped under the default policy.
- AC-6: A project that chose the strict policy is stopped by every such change.

## Limits

- Under the default policy, a delivered rule rewritten together with its test
  and its code is shown to the reviewer and not stopped (SG-05).
- A test command replaced by another that runs fewer tests is shown and not
  stopped: whether it does cannot be read from its text.

- The approval is a file of the branch. Whoever can write the branch can forge
  it, unless the policy asks for the review of the pull request
  (`approval: { via: github_review }`).
- This holds in CI, against a base. On the machine where the work is done it is
  only an early notice.
