# Discover: usage-signal

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The gate proves that each delivered requirement has a scenario, a test that names it, and a passing run. It says nothing about what happens after release: whether anyone uses the behaviour the scenario describes. A feature nobody uses looks exactly like a feature that works, and support tickets rarely say "nobody used it". specgate never sees production, so it cannot measure use; it can check, at review time, that each delivered behaviour ships with its own usage event, named after its scenario, so "shipped" (the matrix) and "used" (the team's analytics) share one key. Issue #572, from a community discussion with a team that instruments every feature at build time.

## Use case

1. A team that sends product events (PostHog, Segment, OpenTelemetry, a log line) writes in `.specgate/gate.yaml` which calls emit an event in its code and where its code lives, starting with `required: warn`.
2. A developer delivers SCN-142a and writes `posthog.capture("checkout_completed", { scenario: "SCN-142a" })` in the code.
3. `specgate check` finds the call, and lists SCN-142a's signal with its file and line.
4. Another delivered scenario has no such call: the gate warns, naming the scenario and what it searched; once the team has reviewed the findings it sets `required: true`, and the gate fails on it.
5. A scenario with nothing to observe (an internal rule, an error path) is tagged `@no-usage-signal` with a reason in its description; the gate lists it as exempt, with that reason.

## Acceptance criteria

- AC-1: With no `usage_signal` in the policy nothing changes, under every preset; a value the policy does not know is a problem of the policy, with the value to write.
- AC-2: A delivered scenario whose id appears in a listed call in the code under the listed paths has a signal, and the result names the call's file and line; a call in a test file does not count.
- AC-3: A requirement's id in a call covers all of its scenarios, and the result says they share that one signal.
- AC-4: A call written across several lines, or with `?.`, counts; one inside a comment or a string does not.
- AC-5: A delivered scenario with no signal fails the gate under `required: true` and is reported under `required: warn`; the finding names the scenario, the calls and the paths searched.
- AC-6: A scenario tagged `@no-usage-signal` is listed as exempt with the reason its description gives, not hidden; one with no reason is reported.
- AC-7: Every outcome reaches what the gate reports to people and to the tools that read its verdict, each with its own code.
