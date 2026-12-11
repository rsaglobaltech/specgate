# Evidence — brief-checks

> Written by `specgate evidence brief-checks` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-908 — A rule that holds several conditions

- No screenshots: `specgate doctor` says how to have the runner keep them

### Two conditions, and two obligations

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Two conditions, and two obligations
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose courses rules are "When a course is full and the term has started, joining is refused." and "A student must pay before the lesson and must cancel 24 hours ahead."
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 0 and reports the warning `B21_rule_not_singular` for each rule
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Two names joined by and

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Two names joined by and
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose courses rules are "When a teacher and a student share a lesson, both see its notes." and "A course holds at most 12 students."
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it reports no `B21` finding
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Card {
    <<interface>>
    +text : string
    +line : number
  }
  class ModuleSection {
    <<interface>>
    +name : string
    +line : number
    +source : string
    +prose : string
    +rules : readonly Card[]
    +examples : readonly Card[]
    +questions : readonly Card[]
  }
  class BriefBody {
    <<interface>>
    +text : string
    +modules : readonly ModuleSection[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Card {
    <<interface>>
    +text : string
    +line : number
  }
  class ModuleSection {
    <<interface>>
    +name : string
    +line : number
    +source : string
    +prose : string
    +rules : readonly Card[]
    +examples : readonly Card[]
    +questions : readonly Card[]
  }
  class BriefBody {
    <<interface>>
    +text : string
    +modules : readonly ModuleSection[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
```

</details>

## REQ-909 — An open question has an owner and a date

- No screenshots: `specgate doctor` says how to have the runner keep them

### A question with its owner and its date

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A question with its owner and its date
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose courses question is "Can a student be in two courses at once? — owner: Head of studies — due: 2026-12-20"
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it reports no `B22` finding
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Questions missing their owner or their date

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Questions missing their owner or their date
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose courses questions are "Can a student be in two courses at once?" and "Is there a waiting list? — owner: Ana"
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 0 and reports `B22_question_unowned` naming the owner and the due date for the first, and the due date for the second
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Card {
    <<interface>>
    +text : string
    +line : number
  }
  class ModuleSection {
    <<interface>>
    +name : string
    +line : number
    +source : string
    +prose : string
    +rules : readonly Card[]
    +examples : readonly Card[]
    +questions : readonly Card[]
  }
  class BriefBody {
    <<interface>>
    +text : string
    +modules : readonly ModuleSection[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Card {
    <<interface>>
    +text : string
    +line : number
  }
  class ModuleSection {
    <<interface>>
    +name : string
    +line : number
    +source : string
    +prose : string
    +rules : readonly Card[]
    +examples : readonly Card[]
    +questions : readonly Card[]
  }
  class BriefBody {
    <<interface>>
    +text : string
    +modules : readonly ModuleSection[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
```

</details>

## REQ-910 — The required tier: a Why and a Quality section

- No screenshots: `specgate doctor` says how to have the runner keep them

### A 1.3 brief with neither section still drafts

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A 1.3 brief with neither section still drafts
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief with modules, rules and examples, and no `#35;#35; Why` and no `#35;#35; Quality`
  A->>S: the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses`
  S-->>A: the check exits 0 with the warnings `B23_no_why` and `B23_no_quality`, and the draft opens
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Both sections written, and a section left as a comment

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Both sections written, and a section left as a comment
  actor A as Developer
  participant S as System
  Note over A,S: one Lingo brief whose `#35;#35; Why` says "A student finds today's lesson in under 10 seconds." and whose `#35;#35; Quality` says "- reliability: Available 99.5% of each month.", and another whose `#35;#35; Quality` holds only a comment
  A->>S: the developer runs `specgate propose --from-brief --check` on each
  S-->>A: the first reports no `B23` finding, and the second reports `B23_no_quality`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Card {
    <<interface>>
    +text : string
    +line : number
  }
  class ModuleSection {
    <<interface>>
    +name : string
    +line : number
    +source : string
    +prose : string
    +rules : readonly Card[]
    +examples : readonly Card[]
    +questions : readonly Card[]
  }
  class BriefBody {
    <<interface>>
    +text : string
    +modules : readonly ModuleSection[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Card {
    <<interface>>
    +text : string
    +line : number
  }
  class ModuleSection {
    <<interface>>
    +name : string
    +line : number
    +source : string
    +prose : string
    +rules : readonly Card[]
    +examples : readonly Card[]
    +questions : readonly Card[]
  }
  class BriefBody {
    <<interface>>
    +text : string
    +modules : readonly ModuleSection[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
```

</details>

## REQ-601 — Quality requirements under ISO/IEC 25010

- No before: `specgate evidence before REQ-601`
- Not delivered yet: `specgate apply REQ-601`

### A quality entry no test can check

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A quality entry no test can check
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose `#35;#35; Quality` section says "- performance efficiency: The course list loads fast."
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 1 with `B14_quality_unmeasured` naming the entry's line, and `specgate propose --from-brief courses` refuses with `brief_not_ready`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Measured entries, an alias and an unknown characteristic

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Measured entries, an alias and an unknown characteristic
  actor A as Developer
  participant S as System
  Note over A,S: a `#35;#35; Quality` section saying "- performance (courses): The course list loads in under 2 seconds for 500 students at once.", "- disponibilidad: 99.5% each month." and "- beauty: Every screen uses the school's colours."
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 0, reports `B14_quality_characteristic` for beauty with a fix naming the nine characteristics, and reports nothing for the other two
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### An unknown module and no characteristic

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An unknown module and no characteristic
  actor A as Developer
  participant S as System
  Note over A,S: a `#35;#35; Quality` section saying "- security (billing): Card numbers are never stored." and "- Every page meets WCAG 2.2 AA."
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it reports the error `B14_quality_module` for billing and the warning `B14_quality_shape` for the second item
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Card {
    <<interface>>
    +text : string
    +line : number
  }
  class ModuleSection {
    <<interface>>
    +name : string
    +line : number
    +source : string
    +prose : string
    +rules : readonly Card[]
    +examples : readonly Card[]
    +questions : readonly Card[]
  }
  class BriefBody {
    <<interface>>
    +text : string
    +modules : readonly ModuleSection[]
  }
  class Diagnostic {
    <<interface>>
    +severity : 'error' | 'warning' | 'info'
    +code : string
    +message : string
    +target : string
    +fix : string
    +file : string
    +line : number
  }
  class DraftFiles {
    <<interface>>
    +language : string | null
    +deltas : ReadonlyArray~
    +brief : string
    +assumptions : string
    +archivedAssumptions : string
    +specText : string
    +idsInUse : ReadonlyMap~string, string~
    +questions : string
    +maxRequirements : number
    +specs : ReadonlyArray~
    +useCases : string
    +catalog : string
    +useCaseSpecs : Readonly~Record~string, string~~
    +stateMachines : ReadonlyArray~
  }
  class DraftReport {
    <<interface>>
    +requirements : number
    +scenarios : number
    +skipped : ReadonlyArray~
    +status : Diagnostic[]
  }
  class Req {
    <<interface>>
    +id : string
    +name : string
    +text : string
    +line : number
    +file : string
    +trace : Record~string, string~
    +scenarios : Array~
    +modified : boolean
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
  DraftReport --> "0..*" Diagnostic : status
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Card {
    <<interface>>
    +text : string
    +line : number
  }
  class ModuleSection {
    <<interface>>
    +name : string
    +line : number
    +source : string
    +prose : string
    +rules : readonly Card[]
    +examples : readonly Card[]
    +questions : readonly Card[]
  }
  class BriefBody {
    <<interface>>
    +text : string
    +modules : readonly ModuleSection[]
  }
  class Diagnostic {
    <<interface>>
    +message : string
    +severity : 'error' | 'warning' | 'info'
  }
  class DraftFiles {
    <<interface>>
    +language : string | null
    +deltas : ReadonlyArray~
    +brief : string
    +assumptions : string
    +archivedAssumptions : string
    +specText : string
    +idsInUse : ReadonlyMap~string, string~
    +questions : string
    +maxRequirements : number
    +specs : ReadonlyArray~
    +useCases : string
    +catalog : string
    +useCaseSpecs : Readonly~Record~string, string~~
    +stateMachines : ReadonlyArray~
  }
  class DraftReport {
    <<interface>>
    +requirements : number
    +scenarios : number
    +skipped : ReadonlyArray~
    +status : Diagnostic[]
  }
  class Req {
    <<interface>>
    +id : string
    +name : string
    +text : string
    +line : number
    +file : string
    +trace : Record~string, string~
    +scenarios : Array~
    +modified : boolean
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
  DraftReport --> "0..*" Diagnostic : status
```

</details>

## REQ-602 — Objectives with a success you can measure

- No before: `specgate evidence before REQ-602`
- Not delivered yet: `specgate apply REQ-602`

### A why with no number

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A why with no number
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose `#35;#35; Why` says "Students lose track of their lessons. We want them to find them easily."
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 0 and reports `B15_why_unmeasured`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A measured why, and a brief without one

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A measured why, and a brief without one
  actor A as Developer
  participant S as System
  Note over A,S: one Lingo brief whose `#35;#35; Why` says "A student finds today's lesson in under 10 seconds." and another with no `#35;#35; Why` section
  A->>S: the developer runs `specgate propose --from-brief --check` on each
  S-->>A: neither reports a `B15` finding
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Card {
    <<interface>>
    +text : string
    +line : number
  }
  class ModuleSection {
    <<interface>>
    +name : string
    +line : number
    +source : string
    +prose : string
    +rules : readonly Card[]
    +examples : readonly Card[]
    +questions : readonly Card[]
  }
  class BriefBody {
    <<interface>>
    +text : string
    +modules : readonly ModuleSection[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Card {
    <<interface>>
    +text : string
    +line : number
  }
  class ModuleSection {
    <<interface>>
    +name : string
    +line : number
    +source : string
    +prose : string
    +rules : readonly Card[]
    +examples : readonly Card[]
    +questions : readonly Card[]
  }
  class BriefBody {
    <<interface>>
    +text : string
    +modules : readonly ModuleSection[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
```

</details>
