# Discover: studio-acceptance

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Sealed acceptance tests are how a person keeps the agent that writes the code
from also writing, or bending, the test that proves it (REQ-757). Today only a
terminal can seal them, and a person who reviews and approves changes in the
studio cannot see which tests a change lists, whether they are sealed, or
whether one was edited after its seal. Found on 2026-12-02, auditing the studio.

## Use case

1. A person opens an approved change in Changes and sees its acceptance tests: each file, the scenarios it proves, and whether it is sealed.
2. They seal them from the page.
3. The tests run once while the studio keeps answering; the person reads whether they pass and, if not, why.
4. If a sealed file is edited later, Changes says so and offers to seal it again.

## Acceptance criteria

- AC-1: An open change's listed acceptance tests are shown, each with its scenarios and its state: sealed, changed since its seal, or not sealed.
- AC-2: A person can seal them from the page, under the same rules as the command, and only from the page.
- AC-3: Sealing is not offered before the change is approved, and the page says why.
- AC-4: After sealing, the tests run once without holding the studio, and the result is shown with the lines that say why they fail.
