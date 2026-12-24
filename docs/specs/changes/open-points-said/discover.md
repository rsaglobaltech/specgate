# Discover: open-points-said

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

In the exam of 1.11.0, three tasks left a decision open on purpose. One agent
asked in all three. The other asked in none: it wrote proposals that read as
complete, and the person approved them without learning that something had been
decided for them. One left a security hole (SG-25).

That agent had been told that what the request leaves open is a question. It did
not follow the rule, and it did fill in every section of the page it was given.
So the page gets a section for it, and the person sees it when approving.

## Use case

1. An agent writes a proposal. The page asks what the request does not say.
2. The agent writes each point it finds, with a question for the person or with
   what it assumes.
3. The person approves. They are shown every assumption, and are not asked to
   approve while a question has no answer.
4. If the agent says nothing is open, it says why, and the person sees that too.

## Acceptance criteria

- AC-1: A new proposal says what the request leaves open, or why nothing is.
- AC-2: A proposal with a question unanswered is not approved.
- AC-3: Whoever approves sees what was assumed, without opening a file.
- AC-4: Proposals already open can be approved as before.

## Limits

- Nobody can check that the list is complete: an agent may miss a point, or say
  that nothing is open. The person sees that it said so.
- It adds one short section to each proposal, and no command.
- Whether agents write better proposals with it is not known until it is
  measured, on tasks that were not read to design it.
