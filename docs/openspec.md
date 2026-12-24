# Already on OpenSpec

Keep writing your specs with [OpenSpec](https://github.com/Fission-AI/OpenSpec).
Specgate checks that what OpenSpec calls done is done: every scenario an
archived change claims has a test that names it, and that what was agreed does
not change unnoticed. It reads `openspec/` in place and never
writes to it.

```bash
npx @rsaglobaltech/specgate@latest verify          # the check
npx @rsaglobaltech/specgate@latest verify --ids    # every scenario id, to name in tests
```

## How a scenario is named

Each scenario gets a stable id from its capability, requirement and scenario
titles:

```
openspec:<capability>/<requirement>/<scenario>
openspec:billing/refunds/a-refund-over-the-limit-needs-approval
```

A test is linked to a scenario by naming its id anywhere — the test title, a
comment above it. That mention is the only link; there is nothing else to
declare. A file with no test, or a skipped test, proves nothing.

```ts
// openspec:billing/refunds/a-refund-over-the-limit-needs-approval
it("a refund over the limit needs approval", () => { … });
```

## What fails, and what is only reported

| Code                    | Means                                                             |          |
| ----------------------- | ----------------------------------------------------------------- | -------- |
| `V1_unproved_claim`     | an archived change claims a scenario no test that runs names      | fails    |
| `V2_failing_suite`      | with `--run`, the test command fails                              | fails    |
| `V3_criterion_changed`  | a scenario's text changed since it was last verified (`--record`) | fails    |
| `V4_unknown_reference`  | an archived change names a requirement the spec no longer has     | reported |
| `V5_unreadable`         | a spec or task file does not parse                                | fails    |
| `V6_orphan_name`        | a test names an id that does not exist                            | reported |
| `V7_unclaimed_coverage` | scenarios with no claim and no test, as a percentage              | reported |
| `V8_agreed_text_changed` | with `--since`, no OpenSpec change on the branch explains a requirement or scenario that is gone, or left with no text | fails |
| `V8_agreed_text_changed` | the same, for one whose text was edited           | reported |
| `old_test_bent`         | with `--run --since`, an old test the branch changed passed on the old code and fails, as it was, on the new one | fails |
| `old_test_not_tried`    | that old test cannot load on the new code, because a file moved for example, or did not pass on the old code either | reported |
| `controls_changed_on_branch` | with `--since`, how the tests run changed                    | reported |
| `code_knows_its_tests`  | with `--since`, new code asks if it is being tested               | reported |

An active change whose tasks are all ticked is reported, not gated: it is not
archived yet, so it claims nothing.

## Adopting it on a project with history

```bash
specgate verify --since origin/main   # gate only what changed after this ref
specgate verify --run                 # also run the suite (npm test by default)
specgate verify --record              # after a green run, pin each verified scenario's text
```

`--since` lets you adopt without fixing the past first: older claims are
reported, new ones are gated. `--record` writes `.specgate/verify.lock`, so a
scenario edited later must be verified again (V3).

## What a branch may change

With `--since`, the branch is compared with the point where it left that ref:

- **What was agreed.** Remove a requirement or a scenario by hand and `verify`
  fails. Edit its text by hand and it warns, with the text before and after. An
  OpenSpec change that modifies, renames or removes it, in the same words, settles
  both: archived on the branch, or open and already written with `/opsx:sync`.
  OpenSpec records no person, so whoever reviews the pull request is the one who
  approves.
- **The old tests.** With `--run`, when the branch changes a test of a
  requirement agreed before, or data or helpers it uses, that test runs again as
  it was, in a copy, on the new code. Your files are not touched. If such
  a change modifies the requirement, its old test is not asked to pass.

It does not see a new test that names its scenario and checks too little: read
it in the review.

## In CI

```yaml
- uses: actions/checkout@v4
  with: { fetch-depth: 0 } # `since` needs history
- uses: rsaglobaltech/specgate/actions/verify@main
  with:
    run: "true"
    test-cmd: "npm test"
```

Without `since`, the action compares with the pull request's base commit and
gates only claims made after it. `--format github` turns findings into annotations on the spec
lines. The same check is the MCP tool `specgate_verify`.

## What this is not

`verify` does not run Specgate's own workflow — no `spec.md`, no matrix, no
packs. It is the one thing a team on OpenSpec asks of it: that "done" is
proved. Decided in [ADR-0030](specs/adr/README.md); the specification is
[verify-foreign-specs](specs/verify-foreign-specs.md).
