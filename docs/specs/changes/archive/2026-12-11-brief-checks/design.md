# Design: brief-checks

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

`packages/core/src/domain/BriefCards.ts` (rules B21 to B23),
`CHANGELOG.md`, `docs/from-a-brief.md` and its Spanish page.

## Mechanisms

- AC-1 — `notSingular(statement)`, on the rule's statement (REQ-901) with
  quoted labels out. Two shapes:
  - the rule opens with a condition (the `OPENS_WITH_CONDITION` words B11
    already uses) and the condition — up to the first comma — joins two
    clauses with and/or/y/o, each holding a verb from a short list (is, are,
    has, have, was, can, does, está, es, tiene, ha, hay…). "When a teacher
    and a student share a lesson" joins two names: the left side has no verb.
  - two obligations (must, shall, should, cannot, will, debe, deben, puede,
    pueden, tiene que…) with "and" or "y" between them.
  `B21_rule_not_singular` (warning), fix: one rule per condition.
- AC-2 — `entryAttributes` (from `brief-context`) reads `— owner:` and
  `— due:` on a question card; `due` also `fecha`, `plazo`, `vence`.
  `B22_question_unowned` (warning) names the missing keys. The card's text
  is unchanged: `DRAFTING.md` hands the question, owner and date included.
- AC-3 — `B23_no_why`: `briefWhy` is absent or says nothing.
  `B23_no_quality`: `readBriefQuality` is empty. Both warnings, so
  `briefReady` still opens the draft; the fix says the check stops the draft
  from the next minor release. Not reported over a brief with no
  `## Module:` section: pasted notes are a brief still to write, and
  REQ-137's "a pasted email keeps working" must hold in 1.11 too.
- AC-4 — `CHANGELOG.md` under Unreleased, "Deprecated"-style note: in the
  next minor release `B23_no_why` and `B23_no_quality` become errors.
  REQ-601 and REQ-602 change their last sentence: an absent section gets no
  B14 or B15 finding, and the required tier reports it.

## Channels

`propose --from-brief --check` (text and `--json`) shows the warnings. No new
command or flag.

## Decisions

- New codes, not `B14_quality_missing` / `B15_why_missing`: tooling that
  filters B14 and B15 keeps meaning what it meant in 1.3.
- B21 is a heuristic over a short verb list, tuned to stay quiet on nouns
  joined by "and": a false warning on every rule would teach people to ignore
  it.
