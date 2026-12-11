# Discover: brief-context

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

A brief says what each module must do, and not what surrounds the product:
the other systems it talks to, the personal data it keeps and for how long,
what could go wrong, and whether the brief itself is a draft or has been
approved, and by whom. An enterprise client asks for these before signing,
and today they live in emails. Issue #493 is the third slice of #485, after
ISO/IEC/IEEE 29148:2018 (external interfaces), GDPR / ISO 27001 (data
classification and retention) and common project practice (a risk register,
document control).

## Use case

A person lists, in the brief, each external system with its direction, its
protocol and its owner; each piece of data the product keeps with its
classification and its retention; each risk with its likelihood, its impact
and its mitigation; and gives the brief a version, a status and who approved
it. Specgate says what each entry is missing, and each draft has the
integrations and the data at hand. None of it is mandatory: a brief without
these parts drafts as before.

## Acceptance criteria

- AC-1: An integration names its direction, its protocol and its owner; one that does not, or gives a direction that is not in, out or both, is a warning; every draft is handed the integrations.
- AC-2: A piece of data names its classification, and personal or sensitive data its retention with a number; otherwise a warning; every draft is handed the data entries.
- AC-3: A risk names its likelihood, its impact and its mitigation; one that does not is a warning.
- AC-4: The brief's version, status and approvers are read from the front matter; a status that is not draft, reviewed or approved, and an approved brief that names no approver, are warnings.
- AC-5: The new brief's template shows every new part as a comment, and a brief with none of them gets no new finding.
