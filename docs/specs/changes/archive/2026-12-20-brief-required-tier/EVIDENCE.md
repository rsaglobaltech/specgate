# Evidence — brief-required-tier

> Written by `specgate evidence brief-required-tier` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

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

Unchanged since the base.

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
