# Evidence — brief-stakeholders

> Written by `specgate evidence brief-stakeholders` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-900 — Stakeholders, apart from the actors

- No screenshots: `specgate doctor` says how to have the runner keep them

### A sponsor and a regulator are not actors

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A sponsor and a regulator are not actors
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose front matter lists the stakeholders "{ name: Finance, role: sponsor, interest: invoices match the courses sold }" and "{ name: Data protection officer, role: regulator, interest: GDPR }"
  A->>S: the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses`
  S-->>A: the check exits 0 with no finding naming either stakeholder, and the draft's `DRAFTING.md` asks for scenarios of Teacher and Student only
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A stakeholder with no role

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A stakeholder with no role
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose stakeholders list "{ name: Legal }"
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 0 and reports the warning `B16_stakeholder_shape` for Legal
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
  class BriefProblem {
    <<interface>>
    +code : string
    +message : string
    +fix : string
    +field : string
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
  DraftReport --> "0..*" Diagnostic : status
  DraftingGuideInput --> "1" ModuleCards : cards
  DraftingGuideInput --> "1" BriefContext : context
  ModuleCards --> "0..*" RuleWithAttributes : attributes
  style BriefContext fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style RuleWithAttributes fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style DraftingGuideInput fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style ModuleCards fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `BriefContext`, `RuleWithAttributes`. Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `DraftingGuideInput` — added `+context : BriefContext`. Changed: `ModuleCards` — added `+attributes : RuleWithAttributes[]`.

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
  class BriefProblem {
    <<interface>>
    +code : string
    +message : string
    +fix : string
    +field : string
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
  DraftReport --> "0..*" Diagnostic : status
  DraftingGuideInput --> "1" ModuleCards : cards
```

</details>

## REQ-901 — A rule's id, priority, rationale and source

- No screenshots: `specgate doctor` says how to have the runner keep them

### The attributes are read and the statement is checked alone

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The attributes are read and the statement is checked alone
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief with the stakeholder Finance and the courses rule "R1 [must] A course holds at most 12 students. — why: teachers find big groups hard and slow to follow — from: Finance"
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 0 and reports no `B16` and no `B5_vague` finding for the rule
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### An unknown source, an unknown priority and an id used twice

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An unknown source, an unknown priority and an id used twice
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose courses rules are "R1 [must] A course holds at most 12 students. — from: Marketing" and "R1 [urgent] A course has one teacher."
  A->>S: the developer runs `specgate propose --from-brief --check`
  S-->>A: it exits 0 and reports the warnings `B16_rule_source` for Marketing, `B16_rule_priority` for urgent and `B16_rule_id` for R1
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

## REQ-902 — A rule's attributes reach its requirement

- No screenshots: `specgate doctor` says how to have the runner keep them

### The attributes are handed to the draft

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The attributes are handed to the draft
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief with the stakeholder "{ name: Finance, role: sponsor, interest: invoices match the courses sold }" and the courses rule "R1 [must] A course holds at most 12 students. — why: the rooms seat 12 — from: Finance"
  A->>S: the developer runs `specgate propose --from-brief courses`
  S-->>A: its `DRAFTING.md` lists R1 with `priority=must`, `source="Finance"` and "the rooms seat 12", and names Finance as the sponsor
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A brief without attributes drafts as before

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A brief without attributes drafts as before
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief whose rules carry no attributes and which lists no stakeholders
  A->>S: the developer runs `specgate propose --from-brief courses`
  S-->>A: its `DRAFTING.md` has no list of rule attributes and no stakeholders
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  DraftingGuideInput --> "1" ModuleCards : cards
```

</details>

## REQ-903 — Constraints, assumptions and dependencies

- No screenshots: `specgate doctor` says how to have the runner keep them

### The three sections reach every draft

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The three sections reach every draft
  actor A as Developer
  participant S as System
  Note over A,S: a Lingo brief with `#35;#35; Constraints` saying "- The school's servers run Spring Boot." and "- GDPR applies to every student's data.", `#35;#35; Assumptions` saying "- Every student has an email address." and `#35;#35; Dependencies` saying "- The school's payment provider is live before June."
  A->>S: the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses` and `specgate propose --from-brief lessons`
  S-->>A: the check reports no finding about them, and each `DRAFTING.md` lists both constraints, the assumption and the dependency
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
  S-->>A: `docs/brief.md` has a commented `stakeholders:` field, commented `#35;#35; Constraints`, `#35;#35; Assumptions` and `#35;#35; Dependencies` sections, a comment showing a rule with its attributes, and `specgate propose --from-brief --check` reports no `B16` finding on it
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
