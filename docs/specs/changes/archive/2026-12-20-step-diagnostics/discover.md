# Discover: step-diagnostics

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

An agent wrote a correct specification three times and was refused three
times (#643, #644). It had put a comment under each scenario's title, and
Specgate read those scenarios as empty. The errors spoke of Cucumber and
letter case, which had nothing to do with it, and none said what to change.

## Use case

1. An agent writes the scenarios of a change, with a comment or with the
   keywords in bold.
2. It validates the change.
3. A comment changes nothing. If a step cannot be read, the error names the
   cause and what to write instead, and the agent fixes it at the first try.

## Acceptance criteria

- AC-1: A comment inside a scenario never hides its steps, and is not lost.
- AC-2: One mistake in a scenario gives one error that stops the change.
- AC-3: What stops an approval says what to change, not only that it must be
  changed.
