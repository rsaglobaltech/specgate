# Evidence — brief-context

> Written by `specgate evidence brief-context` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-904 — The systems the product talks to

- No screenshots: `specgate doctor` says how to have the runner keep them

### A complete integration reaches every draft

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A complete integration reaches every draft
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose `#35;#35; Integrations` says "- Stripe — direction: out — protocol: REST — owner: Finance"
  A->>S: the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses` and `specgate propose --from-brief lessons`
  S-->>A: the check reports no `B17` finding, and each `DRAFTING.md` lists the Stripe entry
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### An incomplete integration and an unknown direction

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An incomplete integration and an unknown direction
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose `#35;#35; Integrations` says "- School register — direction: sideways"
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 0 and reports the warnings `B17_integration_direction` for sideways and `B17_integration_incomplete` naming the protocol and the owner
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
  class DraftingGuideInput {
    <<interface>>
    +module : string
    +changeId : string
    +brief : string
    +reqRange : [string, string]
    +firstScenario : string
    +lastScenario : string
    +maxRequirements : number
    +actors : Map~string, string[]~
    +cards : ModuleCards
    +ucRange : [string, string]
    +model : string | null
    +modelFlows : number
    +language : string | null
    +context : BriefContext
  }
  class BriefContext {
    <<interface>>
    +stakeholders : Array~
    +constraints : string[]
    +assumptions : string[]
    +dependencies : string[]
    +integrations : string[]
    +data : string[]
  }
  class RuleWithAttributes {
    <<interface>>
    +id : string
    +priority : string
    +statement : string
    +why : string
    +from : string
  }
  class ModuleCards {
    <<interface>>
    +source : string
    +values : string[]
    +questions : string[]
    +quality : string[]
    +attributes : RuleWithAttributes[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
  DraftingGuideInput --> "1" ModuleCards : cards
  DraftingGuideInput --> "1" BriefContext : context
  ModuleCards --> "0..*" RuleWithAttributes : attributes
  style BriefContext fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style RuleWithAttributes fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style DraftingGuideInput fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style ModuleCards fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `BriefContext`, `RuleWithAttributes`. Changed: `DraftingGuideInput` — added `+context : BriefContext`. Changed: `ModuleCards` — added `+attributes : RuleWithAttributes[]`.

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
  class DraftingGuideInput {
    <<interface>>
    +module : string
    +changeId : string
    +brief : string
    +reqRange : [string, string]
    +firstScenario : string
    +lastScenario : string
    +maxRequirements : number
    +actors : Map~string, string[]~
    +cards : ModuleCards
    +ucRange : [string, string]
    +model : string | null
    +modelFlows : number
    +language : string | null
  }
  class ModuleCards {
    <<interface>>
    +source : string
    +values : string[]
    +questions : string[]
    +quality : string[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
  DraftingGuideInput --> "1" ModuleCards : cards
```

</details>

## REQ-905 — The data the product keeps, its class and its retention

- No screenshots: `specgate doctor` says how to have the runner keep them

### Classified data with its retention reaches the drafts

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Classified data with its retention reaches the drafts
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose `#35;#35; Data and privacy` says "- A student's email — class: personal — retention: 2 years after the last lesson"
  A->>S: the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses`
  S-->>A: the check reports no `B18` finding, and the `DRAFTING.md` lists the entry
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Personal data kept with no retention, and an unknown class

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Personal data kept with no retention, and an unknown class
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose `#35;#35; Data and privacy` says "- A student's address — class: personal" and "- Lesson notes — class: secret — retention: forever"
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 0 and reports the warnings `B18_data_retention` for the address and `B18_data_class` for secret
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
  class DraftingGuideInput {
    <<interface>>
    +module : string
    +changeId : string
    +brief : string
    +reqRange : [string, string]
    +firstScenario : string
    +lastScenario : string
    +maxRequirements : number
    +actors : Map~string, string[]~
    +cards : ModuleCards
    +ucRange : [string, string]
    +model : string | null
    +modelFlows : number
    +language : string | null
    +context : BriefContext
  }
  class BriefContext {
    <<interface>>
    +stakeholders : Array~
    +constraints : string[]
    +assumptions : string[]
    +dependencies : string[]
    +integrations : string[]
    +data : string[]
  }
  class RuleWithAttributes {
    <<interface>>
    +id : string
    +priority : string
    +statement : string
    +why : string
    +from : string
  }
  class ModuleCards {
    <<interface>>
    +source : string
    +values : string[]
    +questions : string[]
    +quality : string[]
    +attributes : RuleWithAttributes[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
  DraftingGuideInput --> "1" ModuleCards : cards
  DraftingGuideInput --> "1" BriefContext : context
  ModuleCards --> "0..*" RuleWithAttributes : attributes
  style BriefContext fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style RuleWithAttributes fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style DraftingGuideInput fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style ModuleCards fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `BriefContext`, `RuleWithAttributes`. Changed: `DraftingGuideInput` — added `+context : BriefContext`. Changed: `ModuleCards` — added `+attributes : RuleWithAttributes[]`.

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
  class DraftingGuideInput {
    <<interface>>
    +module : string
    +changeId : string
    +brief : string
    +reqRange : [string, string]
    +firstScenario : string
    +lastScenario : string
    +maxRequirements : number
    +actors : Map~string, string[]~
    +cards : ModuleCards
    +ucRange : [string, string]
    +model : string | null
    +modelFlows : number
    +language : string | null
  }
  class ModuleCards {
    <<interface>>
    +source : string
    +values : string[]
    +questions : string[]
    +quality : string[]
  }
  ModuleSection --> "0..*" Card : rules
  ModuleSection --> "0..*" Card : examples
  ModuleSection --> "0..*" Card : questions
  BriefBody --> "0..*" ModuleSection : modules
  DraftingGuideInput --> "1" ModuleCards : cards
```

</details>

## REQ-906 — A register of risks

- No screenshots: `specgate doctor` says how to have the runner keep them

### A complete risk

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A complete risk
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose `#35;#35; Risks` says "- The payment provider is late — likelihood: medium — impact: high — mitigation: courses open without payment for 1 month"
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it reports no `B19` finding
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A risk with no impact and no mitigation

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A risk with no impact and no mitigation
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose `#35;#35; Risks` says "- Teachers do not adopt it — likelihood: high"
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 0 and reports the warning `B19_risk_incomplete` naming the impact and the mitigation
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

## REQ-907 — The brief's version, status and approvers

- No screenshots: `specgate doctor` says how to have the runner keep them

### An approved brief with its approvers

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An approved brief with its approvers
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose front matter says "version: 1.2", "status: approved" and "approved_by: [Finance, Head of studies]"
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it reports no `B20` finding
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### An unknown status, and an approval with no approver

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An unknown status, and an approval with no approver
  actor A as Developer
  participant S as System
  Note over A,S: one Lingo brief whose front matter says "status: final" and another whose front matter says "status: approved" and no `approved_by:`
  A->>S: the developer runs `specgate propose --from-brief --check` on each
  S-->>A: the first reports the warning `B20_status` and the second the warning `B20_approved_by`, and both exit 0
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The new brief shows them as comments

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The new brief shows them as comments
  actor A as Developer
  participant S as System
  Note over A,S: a project with no brief
  A->>S: the developer runs `specgate propose --from-brief --new-brief`
  S-->>A: `docs/brief.md` has commented `version:`, `status:` and `approved_by:` fields and commented `#35;#35; Integrations`, `#35;#35; Data and privacy` and `#35;#35; Risks` sections, and `specgate propose --from-brief --check` reports no `B17`, `B18`, `B19` or `B20` finding on it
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
