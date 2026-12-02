# Evidence — studio-person-writes

> Written by `specgate evidence studio-person-writes` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-206 — A draft is approved by a person

- No before: `specgate evidence before REQ-206`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Approving a ready draft

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Approving a ready draft
  actor A as Developer
  participant S as System
  Note over A,S: draft-garaje passes its checklist and has no open question
  A->>S: `specgate change approve draft-garaje` runs
  S-->>A: change.yaml says approved with today's date, and the draft leaves Review
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A draft with an open question is not approved

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A draft with an open question is not approved
  actor A as Developer
  participant S as System
  Note over A,S: draft-garaje has an open question
  A->>S: it is approved
  S-->>A: it is refused naming the question, and change.yaml is unchanged
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Every blocker with its action

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Every blocker with its action
  actor A as Developer
  participant S as System
  Note over A,S: draft-garaje with Q1 open and Q10 answered by hand but still blocking REQ-214
  A->>S: Review is read
  S-->>A: Approve is disabled, Q1 is listed with "answer" and Q10 with "it is in the spec", each once
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ChangePaths {
    <<interface>>
    +root : string
    +specs : string
    +capabilities : string
    +changes : string
    +archive : string
    +traceability : string
    +change : (id: string)
    +changeSpecs : (id: string)
    +changeFeatures : (id: string)
    +capabilitySpec : (cap: string)
  }
  class ChangeConfig {
    <<interface>>
    +specgate_change_version : number
    +schema : string
    +created : string
    +rigor : string
    +skip_specs : boolean
    +retire_capabilities : boolean
    +req_range : string[]
    +kind : string
  }
  class ChangeDelta {
    <<interface>>
    +capability : string
    +file : string
    +relative : string
  }
  class ChangeFeature {
    <<interface>>
    +file : string
    +relative : string
  }
  class ChangeTask {
    <<interface>>
    +done : boolean
    +description : string
  }
  class TaskProgress {
    <<interface>>
    +total : number
    +complete : number
    +remaining : number
    +tasks : ChangeTask[]
  }
  class ChangeOptions {
    <<interface>>
    +projectDir : string
    +json : boolean
    +strict : boolean
    +rebased : boolean
    +dryRun : boolean
    +force : boolean
    +full : boolean
    +capability : string | null
    +fromValueDrift : string | null
    +req : string
    +layer : string
    +modify : string[]
    +schema : string
    +reserve : number
    +kind : string
    +yes : boolean
    +artifact : string
    +agent : string
    +agentProfile : string
    +positional : string[]
  }
  class CliCommand {
    +CliCommand(args : string[], verb : 'propose' | 'archive' | null)
    +execute()
  }
  class BlockerAction {
    <<interface>>
    +kind : 'answer' | 'confirm' | 'open'
    +question : string
    +requirement : string
  }
  class Blocker {
    <<interface>>
    +code : string
    +message : string
    +fix : string
    +target : string
    +action : BlockerAction
  }
  class ReviewNoteRow {
    <<interface>>
    +date : string
    +requirement : string
    +text : string
  }
  class DraftRequirement {
    <<interface>>
    +id : string
    +title : string
    +statement : string
    +status : string
    +scenarios : Array~
  }
  class DraftLayer {
    <<interface>>
    +id : string
    +owner : string
    +file : string
    +written : boolean
    +approvals : ApprovalRecord[]
    +quorum : number
    +approved : boolean
    +mine : boolean
  }
  class DraftView {
    <<interface>>
    +change : string
    +module : string
    +requirements : DraftRequirement[]
    +layers : DraftLayer[]
    +blockers : Blocker[]
    +notes : ReviewNoteRow[]
    +questions : Array~
  }
  class ChangeView {
    <<interface>>
    +id : string
    +module : string | null
    +approved : string
    +requirements : Array~
    +delivered : number
    +tasks
    +proposal : string
    +canArchive : boolean
    +ticket : string | null
    +ticketUrl : string | null
  }
  class QuestionsView {
    <<interface>>
    +open : Array~
    +toReview : Array~
  }
  TaskProgress --> "0..*" ChangeTask : tasks
  Blocker --> "1" BlockerAction : action
  DraftView --> "0..*" DraftRequirement : requirements
  DraftView --> "0..*" DraftLayer : layers
  DraftView --> "0..*" Blocker : blockers
  DraftView --> "0..*" ReviewNoteRow : notes
  style ChangeFeature fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style DraftView fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `ChangeFeature` — added `+relative : string` — removed `+requirement : string`, `+contents : string`, `+scenarios : string[]`. Changed: `DraftView` — added `+requirements : DraftRequirement[]`, `+layers : DraftLayer[]`, `+blockers : Blocker[]`, `+notes : ReviewNoteRow[]` — removed `+requirements : Array~`, `+blockers : Array~`, `+layers : Array~`, `+notes : Array~`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ChangePaths {
    <<interface>>
    +root : string
    +specs : string
    +capabilities : string
    +changes : string
    +archive : string
    +traceability : string
    +change : (id: string)
    +changeSpecs : (id: string)
    +changeFeatures : (id: string)
    +capabilitySpec : (cap: string)
  }
  class ChangeConfig {
    <<interface>>
    +specgate_change_version : number
    +schema : string
    +created : string
    +rigor : string
    +skip_specs : boolean
    +retire_capabilities : boolean
    +req_range : string[]
    +kind : string
  }
  class ChangeDelta {
    <<interface>>
    +capability : string
    +file : string
    +relative : string
  }
  class ChangeFeature {
    <<interface>>
    +requirement : string
    +file : string
    +contents : string
    +scenarios : string[]
  }
  class ChangeTask {
    <<interface>>
    +done : boolean
    +description : string
  }
  class TaskProgress {
    <<interface>>
    +total : number
    +complete : number
    +remaining : number
    +tasks : ChangeTask[]
  }
  class ChangeOptions {
    <<interface>>
    +projectDir : string
    +json : boolean
    +strict : boolean
    +rebased : boolean
    +dryRun : boolean
    +force : boolean
    +full : boolean
    +capability : string | null
    +fromValueDrift : string | null
    +req : string
    +layer : string
    +modify : string[]
    +schema : string
    +reserve : number
    +kind : string
    +yes : boolean
    +artifact : string
    +agent : string
    +agentProfile : string
    +positional : string[]
  }
  class CliCommand {
    +CliCommand(args : string[], verb : 'propose' | 'archive' | null)
    +execute()
  }
  class BlockerAction {
    <<interface>>
    +kind : 'answer' | 'confirm' | 'open'
    +question : string
    +requirement : string
  }
  class Blocker {
    <<interface>>
    +code : string
    +message : string
    +fix : string
    +target : string
    +action : BlockerAction
  }
  class ReviewNoteRow {
    <<interface>>
    +date : string
    +requirement : string
    +text : string
  }
  class DraftRequirement {
    <<interface>>
    +id : string
    +title : string
    +statement : string
    +status : string
    +scenarios : Array~
  }
  class DraftLayer {
    <<interface>>
    +id : string
    +owner : string
    +file : string
    +written : boolean
    +approvals : ApprovalRecord[]
    +quorum : number
    +approved : boolean
    +mine : boolean
  }
  class DraftView {
    <<interface>>
    +change : string
    +module : string
    +requirements : Array~
    +blockers : Array~
    +layers : Array~
    +notes : Array~
    +questions : Array~
  }
  class ChangeView {
    <<interface>>
    +id : string
    +module : string | null
    +approved : string
    +requirements : Array~
    +delivered : number
    +tasks
    +proposal : string
    +canArchive : boolean
    +ticket : string | null
    +ticketUrl : string | null
  }
  class QuestionsView {
    <<interface>>
    +open : Array~
    +toReview : Array~
  }
  TaskProgress --> "0..*" ChangeTask : tasks
  Blocker --> "1" BlockerAction : action
```

</details>
