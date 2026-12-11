# Discover: gate-policy-waivers

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #546, a follow-up of #494. `.specgate/gate.yaml` says what the gate
requires — a preset, each rule's level, a date from which errors count — but
the same policy holds on every branch. A team that adopts the gate wants a
relaxed gate on its feature branches and the strict one on `main` and its
release branches; today it has to pick one.

A finding the team has decided to live with — a legacy requirement with no
test yet, a file that cannot move this quarter — can only be silenced by
lowering the whole rule, for every requirement, with no name, no reason and no
end. The baseline (`check --baseline`) accepts today's findings in bulk, with
no owner and no date either.

And the gate's findings reach a pull request only as a log to read: GitHub
cannot show them on the lines they are about, nor in code scanning.

## Use case

1. The team writes, in gate.yaml, a stricter policy for `main` and for `release/*`.
2. A pull request into `main` is judged by `main`'s policy; a push to a feature branch by the policy of the file; the gate says which applied.
3. The team accepts one finding — a rule or a code, for one requirement or file — with a reason, an owner and a date it expires.
4. Until that date the gate reports the finding as waived, with the reason, the owner and the date, and passes; from the day after, the gate fails and names the waiver.
5. In GitHub Actions, the gate's findings show on the pull request as annotations, and a SARIF file carries them to code scanning.

## Acceptance criteria

- AC-1: gate.yaml can give a preset, rules and `enforce_from` to a branch or a branch pattern; the first entry that matches the branch applies.
- AC-2: The branch is, for a pull request in GitHub Actions, the branch it merges into; else the branch the run is on; else the checked-out branch. The rule is written down.
- AC-3: `check` and `validate --strict` say which policy applied: the branch, and the entry that matched or that none did.
- AC-4: A waiver names a rule or a code, a requirement or a file, a reason, an owner and an expiry date; a finding it matches is reported as waived with the three, and does not fail the gate.
- AC-5: A waiver past its expiry date fails the gate, naming it.
- AC-6: A waiver missing its reason, owner or expiry — or naming neither a rule nor a code, or neither a requirement nor a file — makes the policy unreadable, with the fix.
- AC-7: `check --sarif <file>` writes the gate's findings as SARIF 2.1.0, pass or fail; a waived finding is there as suppressed.
- AC-8: `check --ci` under GitHub Actions prints each error and warning as a GitHub annotation, on its file and line when it has one.
- AC-9: A gate.yaml with no `branches:` and no `waivers:` is judged as before.
