# Discover: brief-required-tier

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Since 1.10 a brief without a reason or without a quality need is warned that
the next minor release stops it (#640). This is that release.

## Use case

1. An analyst writes a brief with modules and rules, and leaves out why it is
   wanted or how well it must work.
2. They check it. The check fails, names the missing section and shows a line
   to start from.
3. They add it, and the draft opens.

## Acceptance criteria

- AC-1: A brief without a reason, or without a quality need, opens no draft.
- AC-2: Notes pasted with no module keep working as they do today.
