# Discover: brief-template-actor

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #559. A person runs `specgate propose --from-brief` on a brief whose front
matter has no modules and an actor called Customer. Specgate says "The actor
Customer looks like the template's". Specgate's own template has no Customer:
it writes `<Actor>`, and its examples are Teacher and Student. So the person
reads a warning about a template they never used, next to examples that say
otherwise. When their product does have customers, the warning is plainly wrong.

The warning exists for forja's template, which writes `Customer` as the only
actor and `modules: []` (REQ-246). It does not say so.

## Use case

1. The person writes a brief, or gets one from forja, and runs `specgate propose --from-brief`.
2. The front matter is incomplete; Specgate lists the fixes and explains the four fields.
3. If the actors are exactly forja's (`Customer`, alone), Specgate says that this
   actor is the one forja's template writes, and to keep it only if the brief has customers.
4. If Customer is one of several actors, nothing is said about it.

## Acceptance criteria

- AC-1: The warning names where the actor comes from (forja's template), not "the template".
- AC-2: The warning says to keep Customer if the brief describes customers.
- AC-3: The warning appears only when Customer is the only actor and there are no modules.
- AC-4: A brief whose actors include Customer and others gets no warning about Customer.
