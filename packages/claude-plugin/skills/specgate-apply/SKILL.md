---
name: specgate-apply
description: "Deliver one requirement: the test first, then the code, then the gate. Use when: A requirement — in `spec.md` or in an open change — has a real scenario and no implementation yet."
---

# specgate-apply

Deliver one requirement: the test first, then the code, then the gate.

**Use when:** A requirement — in `spec.md` or in an open change — has a real scenario and no implementation yet.

## Run

```bash
specgate status --json
specgate change instructions apply --json
specgate apply <REQ-NNN> --json
```

## Guidance

- Write one requirement at a time — `status` is the queue —, running only the tests it touches; then deliver the finished ones of the change with one `specgate apply REQ-007 REQ-008`, not a `check` after each: the whole suite runs once.
- Write the test first and **name the requirement in it** (`REQ-007` in the test's name; a comment counts only while `.specgate/gate.yaml` does not say `link: strict`). That mention is the link: no `req link`, no matrix edit.
- Every scenario of the requirement needs a test that names it (`SCN-007a`) and runs: `apply` refuses naming the ones left. A test that names only `REQ-007`, or is skipped, proves none.
- With `bdd: required`, once the test is written and before the code, run `specgate evidence before REQ-NNN`: what the flow did before the change, kept beside what `apply` keeps after.
- Mention the requirement in the code that implements it too, so its row points at the code.
- Never change `spec.md`, a delta or a `.feature` to make a test pass.
- `specgate apply` refuses a requirement no test names and runs the gate; a refusal changes nothing. Green, it records Implemented.

> The authoritative rules come from `specgate change instructions <artifact> --json`.
> If this file and the engine disagree, the engine is right — say so and continue.
