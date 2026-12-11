# Discover: feedback-files

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

An agent whose attempt the gate refused is told why in its next prompt, cut to fit: the last 4,000 characters of the gate's output, and of the reviewer's findings. On a long output the first error — usually the one that matters — is the part dropped. The reviewer gets the whole change inlined in its prompt, up to 60,000 characters, on every review, whether it needs all of it or not.

Issue #586, from the review of microsoft/FreeHand: give the model the whole of what was said, where it can read or search it, and a short summary in the prompt.

## Use case

1. The gate refuses an attempt with a long output.
2. The next prompt says where the full output is, how long it is, and the first place in the code it points at, and shows its first lines.
3. The agent reads or searches the file for what it needs and fixes the failure.
4. The reviewer is told where the change is and what it touches, and reads it from there.
5. None of those files reaches a commit, and none counts as something the agent wrote.

## Acceptance criteria

- AC-1: The retry prompt names the file with the gate's full output and the first place it points at; nothing of the output is cut from its end.
- AC-2: The reviewer's findings reach the next prompt the same way.
- AC-3: The reviewer's prompt names the file with the change instead of inlining it.
- AC-4: The files are not committed and are not counted by the lane or write-scope checks.
- AC-5: A short failure is still shown whole in the prompt, as before.
