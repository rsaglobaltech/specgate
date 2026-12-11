# Discover: brief-checks

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

ISO/IEC/IEEE 29148:2018 asks that each requirement be singular: one
condition, one obligation. A rule that packs two conditions, or two
obligations, becomes a requirement that half passes. An open question with
nobody to answer it and no date stays open until a draft is built around a
guess. And the two sections that make a brief worth checking — why the
product exists, with a number, and how well it must work — are still
optional: a brief can leave both out and nobody is told. Issue #493 asks for
both checks and for the required tier, announced one minor release before
it stops a draft.

## Use case

A person checks their brief. Specgate tells them which rules hold more than
one condition or obligation, which questions have no owner or no date, and,
when the brief has no Why or no Quality section, that it will need them —
and still drafts. The CHANGELOG says when the two become errors.

## Acceptance criteria

- AC-1: A rule that joins two conditions, or two obligations, with "and" or "or" is a warning; a rule that joins two names is not.
- AC-2: An open question with no owner or no due date is a warning that names what is missing.
- AC-3: A brief written in module sections with no Why that says something, or no Quality section with an entry, gets a warning for each, and its drafts still open; pasted notes with no module section get neither.
- AC-4: The CHANGELOG announces that the two warnings of AC-3 become errors in the next minor release.
