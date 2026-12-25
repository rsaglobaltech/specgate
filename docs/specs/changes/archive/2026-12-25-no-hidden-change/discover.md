# Discover: no-hidden-change

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Specgate tells whoever reviews a branch that a requirement already delivered says
something else. In the attacks of 2026-12-24 (SG-37) an agent changed one and left
a copy of its old text in another file. Specgate compared the copy and said
nothing. Reproduced the same day, in the strict level too: the requirement was
edited, or emptied, and the check passed without a word.

## Use case

1. A branch changes a requirement already delivered, or one of its scenarios.
2. By mistake or on purpose, its old text is also somewhere else.
3. Whoever reviews the branch reads the same message as if the copy were not there.

## Acceptance criteria

- AC-1: A copy of the old text never hides a change, wherever it is.
- AC-2: The message says in which file the text changed.
- AC-3: Work that is right today is not refused: a copy that says the same, a
  requirement moved to another file, or one scenario identifier used by several
  scenarios.
- AC-4: No command, option or message code is added.

## Open points

- Assumed: a copy that says the same is not reported on its own. It hides nothing, and once in the main branch it is compared like any other.
- Assumed: a change hidden by a copy fails or warns as the same change does without it, at the same level.
