# Discover: review-prompts

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #587. Besides the agent that implements a requirement, the harness can
start agents that only judge the work: a reviewer that answers PASS or FAIL
(`builtin:review`), an adversary that writes one test to break it
(`builtin:adversary`, and the probe after a green gate), and an advisory
reviewer that reads the previous attempt before the next one starts.

Each of them is handed the implementer's prompt. It opens with "Implement
REQ-NNN", carries the implementer's Definition of done (write the test first,
implement, the gate must pass) and, for the advisory reviewer, nothing else:
no word that its job is to review. Its task, when it has one, sits in a
section titled "Suggested approach". The agent is told two jobs at once and
the one that is not its own comes first and in full. What such an agent
writes is undone afterwards, so an advisory reviewer that implements wastes
its whole session.

## Use case

1. The harness starts an agent to review, to try to break, or to advise on a requirement's work.
2. That agent's prompt says, first, what its job is, and asks for exactly what the harness reads back.
3. It still has the requirement, its scenarios and the project's rules to judge against.
4. It has none of the implementer's instructions.

## Acceptance criteria

- AC-1: A reviewer's prompt opens with reviewing the requirement, says to change no file, and asks for the verdict line and its reasons.
- AC-2: An adversary's prompt opens with trying to break the requirement and asks for one test and nothing else.
- AC-3: An advisory reviewer's prompt opens with reviewing the previous attempt, says to change no file, and that what it says is handed to the implementer as advice.
- AC-4: None of these prompts carries the implementer's title, its Definition of done, or other reviewers' findings.
- AC-5: Each keeps the requirement, its scenarios and the project's rules.
