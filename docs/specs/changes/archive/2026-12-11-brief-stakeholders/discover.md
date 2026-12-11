# Discover: brief-stakeholders

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

A brief names who uses the product (its actors) and nobody else. The people
who ask for a rule and never touch the product — the sponsor, a regulator,
operations, legal — have no place, so a rule's source and reason are lost on
the way to the draft, and a reviewer cannot trace a requirement back to who
asked. The limits the project lives within (a mandated stack, a budget, a
deadline, a regulation), what it takes for granted and what it waits on are
written in the notes or nowhere. Issue #493 is the second slice of #485,
after ISO/IEC/IEEE 29148:2018 (stakeholder requirements, requirement
attributes §5.2.8).

## Use case

A person names, in the brief, the stakeholders behind it with their role and
interest, and gives a rule, when they want to, an id, a MoSCoW priority, the
reason it exists and who asked for it. They list the constraints, the
assumptions and the dependencies. Specgate checks that a rule's source is a
stakeholder or an actor the brief declares, and each draft carries the rule's
attributes into the requirement it becomes, with the constraints,
assumptions and dependencies at hand. A brief written without any of this
drafts as before.

## Acceptance criteria

- AC-1: Stakeholders are declared in the front matter with a name, a role and an interest; they are not actors: nothing asks for their surfaces or a scenario for them, and a stakeholder with no role is a warning.
- AC-2: A rule may carry an id, a MoSCoW priority, a rationale and a source; its statement alone is checked as a rule, and a source that is neither a stakeholder nor an actor, a priority outside MoSCoW and an id used twice are warnings.
- AC-3: The draft of the module carries each rule's attributes into the requirement it becomes, and says who each source is.
- AC-4: Constraints, assumptions and dependencies are read from their own sections and handed to every draft; a constraint naming a technology is not a finding.
- AC-5: The new brief's template shows every new part as a comment, and a brief with none of them gets no new finding and drafts as before.
