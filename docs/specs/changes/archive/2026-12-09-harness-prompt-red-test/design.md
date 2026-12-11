# Design: harness-prompt-red-test

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

`packages/core/src/domain/AgentPrompt.ts`: the prompt's opening paragraph.

## Mechanisms

- AC-1, AC-2, AC-3 — the opening paragraph's last sentence, "Do not touch unrelated files.", becomes: "Keep to the files this requirement needs, with one exception: the gate runs the whole test suite, so a test of a requirement delivered before that is red is repaired in that requirement's code, within this attempt — never by changing that test or the specification."

## Channels

None.

## Decisions

- Always said, not only when the harness finds a red test before the agent starts: knowing which test is red needs a test run before every attempt, and the rule costs one sentence.
- In the opening paragraph rather than the Definition of done: the sentence it replaces is there, and the conflict was between those two places.
- Measured again at H on `recover` after the change, per model, in the pull request.
