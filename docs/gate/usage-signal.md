# Usage signals

The gate proves a delivered behaviour has a scenario, a test that names it,
and a passing run. It says nothing about whether anyone uses it, and a feature
nobody uses looks exactly like a feature that works. At the end of this page
each delivered scenario ships with its own usage event, named after the
scenario, and the gate checks that it is there.

**You need:** the gate running ([The gate](index.md)) and code that already
sends product events or telemetry.

specgate runs in the repository and in CI, never in production. It does not
read analytics, install an SDK or send anything: it checks only that the
event is wired and named, the way it checks that a test names a requirement.

## Turn it on

The rule is off under every preset, `strict` included. Write it in
`.specgate/gate.yaml`:

```yaml
usage_signal:
  required: warn            # or true: a missing signal fails the gate
  calls: ["analytics.track(", "posthog.capture("]
  paths: ["src/**"]
```

| Key | What it says |
| --- | --- |
| `required` | `warn` reports a delivered scenario with no signal and passes; `true` fails the gate. Before `enforce_from`, `true` reports too |
| `calls` | The calls that emit a usage event in your code: your tool's, or your own wrapper (`track(`) |
| `paths` | Where your code is, as globs. Test files never count, whatever `paths` says |

Start with `warn`, read the findings, then set `true`.

## Name the event after the scenario

A delivered scenario (its row `Implemented`, `Verified` or `Released`) has a
signal when a call of `calls` in a file under `paths` names its id in its
arguments:

```ts
analytics.track("SCN-142a", { plan });
posthog.capture("checkout_completed", { scenario: "SCN-142a" });
```

The property form keeps dashboards readable and still joins "shipped" (the
matrix) with "used" (your analytics) on one key. A requirement's id covers all
of its scenarios when none of them has its own call: those scenarios are said
to share the requirement's signal (`usage_signal_shared`). Use a scenario id
for each behaviour you want to measure separately.

| Tool | The call |
| --- | --- |
| PostHog | `posthog.capture("note_saved", { scenario: "SCN-142a" })` |
| Mixpanel, Amplitude | `mixpanel.track("note_saved", { scenario: "SCN-142a" })` |
| Segment | `analytics.track("note_saved", { scenario: "SCN-142a" })` |
| OpenTelemetry | `counter.add(1, { scenario: "SCN-142a" })` |
| A log line | `logger.info({ event: "note_saved", scenario: "SCN-142a" })` |

## What counts as a call

- The call and its arguments up to its closing parenthesis, across line
  breaks: a formatter that splits the call does not hide it.
- `posthog?.capture(` counts as `posthog.capture(`.
- A call inside a comment or a string does not count. The id inside the
  call's string arguments does.
- A test file, as the traceability matrix means it (`*.test.ts`, `test_*.py`,
  `*Test.java`, files under `test/` or `tests/`), never counts.
- The finding points at the line where the call starts. Whether the event
  fires at the right moment is the scenario's own test's job: assert it
  against a fake tracker if you want it checked.

## A scenario with nothing to observe

An internal rule, a migration, an error path: tag the scenario
`@no-usage-signal` and say why in its description, under its title:

```gherkin
  @REQ-142 @SCN-142c @no-usage-signal
  Scenario: A replayed save writes nothing
    A retry of the same request: nothing a person does.

    Given a save already accepted
```

The gate lists it as exempt with that reason, never hides it. With no reason
it warns `usage_signal_exempt_no_reason`.

## What the gate says

`check` says the count under the specification stage, and each missing
signal:

```text
  ✔  Specification   validate --strict
  ▲  SCN-142b (REQ-142) is delivered and has no usage signal: no call of `analytics.track(` under `src/**` names SCN-142b or REQ-142.
  ·  Usage signal (warn): 3 found, 1 shared, 1 exempt, 1 missing — `analytics.track(` under `src/**`.
```

| Code | Severity | What it says |
| --- | --- | --- |
| `usage_signal_found` | info | The scenario's own call: `file` and `line` |
| `usage_signal_shared` | info | The requirement's call covers the scenario: `file` and `line` |
| `usage_signal_exempt` | info | Tagged `@no-usage-signal`, with its reason |
| `usage_signal_exempt_no_reason` | warning | Tagged, and no reason written |
| `usage_signal_missing` | error with `required: true`, else warning | No call names the scenario; the message names `calls` and `paths`, the fix the call to add, and `file` the requirement's code under `paths` when it has one |
| `usage_signal_summary` | info | How many found, shared, exempt and missing |

With `--json` (`validate --strict --json`, `check --json`), each is in
`status`, its `target` the scenario id. A `usage_signal:` the gate cannot read
fails it with `gate_policy_invalid`, naming what to write.

## When usage disagrees with a scenario

Your analytics show SCN-142a is never reached, or reached in a way the
scenario did not expect. That is not a bug in the code: the specification is
what is wrong. Open a change — a new or modified scenario, or a requirement
removed — with `specgate change new`, and let the gate hold the code to it.

## Next

- [Configure the gate](policy.md)
- [Read a failure](failures.md)
