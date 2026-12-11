# Discover: harness-prompt-red-test

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #594. The harness asks an agent to implement exactly one requirement
and "not touch unrelated files". Its gate then runs the project's whole test
suite. When a test of a requirement delivered earlier is already red, the two
cannot both be met.

Measured with the compatibility exam at level H on 2026-12-09, task `recover`:
all seven models (Claude haiku, sonnet and opus; Codex luna, terra, sol and
astra) took two attempts on every run. In the first attempt each delivered the
requirement, saw the old red test and left it, as told; the gate failed. In the
second, with the gate's output in front of it, each repaired it. Claude opus
asked instead, in two runs of three: "that file belongs to REQ-001, outside
REQ-002's scope, and I was told not to touch unrelated files". One attempt in
every run, around 100,000 input tokens, went on a rule the gate contradicts.

The project's AGENTS.md already says what holds: a red test of a requirement
delivered before is repaired in its code, within the change.

## Use case

1. The harness hands the agent one requirement in a project where an older test is red.
2. The prompt tells the agent that the gate runs the whole suite, and that an older red test is repaired in its code within this attempt.
3. The agent delivers the requirement and repairs the old test in one attempt.

## Acceptance criteria

- AC-1: The prompt says that the gate runs the whole test suite.
- AC-2: The prompt says that a test of a requirement delivered before that is red is repaired in its code, within this attempt, and that its test and the specification are not changed to make it pass.
- AC-3: The prompt still asks the agent to keep to the files the requirement and such a repair need.
