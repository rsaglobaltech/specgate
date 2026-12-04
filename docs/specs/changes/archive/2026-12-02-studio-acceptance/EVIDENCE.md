# Evidence — studio-acceptance

> Written by `specgate evidence studio-acceptance` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-844 — A change's acceptance tests are sealed in the studio

- No before: `specgate evidence before REQ-844`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Sealed from the page

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Sealed from the page
  actor A as Developer
  participant S as System
  Note over A,S: export-csv approved, whose `acceptance-tests.md` lists `tests/acceptance/export.spec.ts — SCN-120a`, not sealed
  A->>S: a person opens it in Changes and seals its acceptance from the page
  S-->>A: Changes showed the file with SCN-120a as not sealed, and now the change's approvals hold the layer `acceptance` with the file's sha256, and the file shows as sealed
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Changed since its seal

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Changed since its seal
  actor A as Developer
  participant S as System
  Note over A,S: export-csv with `tests/acceptance/export.spec.ts` sealed
  A->>S: one byte of the file changes and Changes is read
  S-->>A: the file shows as changed since its seal, and sealing again is offered
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The first run, in the background

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The first run, in the background
  actor A as Developer
  participant S as System
  Note over A,S: `acceptance_cmd` set, and a sealed test that loads `../../../src/fees.js` from two folders deep
  A->>S: its acceptance is sealed in the studio
  S-->>A: the studio answers while the tests run, and then shows they ran once and failed, with `Cannot find module '../../../src/fees.js'`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Not before the change is approved

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Not before the change is approved
  actor A as Developer
  participant S as System
  Note over A,S: export-csv not approved yet, with its acceptance tests listed
  A->>S: Changes is read
  S-->>A: the files are listed, sealing is not offered, and the page says the change is approved first
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Identity {
    <<interface>>
    +name : string
    +email : string
  }
  class ApprovalRecord {
    <<interface>>
    +layer : LayerId
    +by : Identity
    +role : string
    +hash : string
    +at : string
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
  class AcceptanceRecord {
    <<interface>>
    +layer : typeof ACCEPTANCE_LAYER
    +role : 'tester'
    +seals : Record~string, string~
    +by : Identity
    +at : string
  }
  class AcceptanceLine {
    <<interface>>
    +path : string
    +scenarios : string[]
    +text : string
  }
  class AcceptanceVerdict {
    <<interface>>
    +ran : boolean
    +command : string
    +ms : number | null
    +errors : Diagnostic[]
    +warnings : Diagnostic[]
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
  class BuildView {
    <<interface>>
    +ready : Array~
    +agent : boolean
    +installed
    +running
    +estimate
  }
  class HomeView {
    <<interface>>
    +project : string
    +built : number
    +total : number
    +questions : number
    +drafts : number
    +ready : number
    +modules : Array~
    +next
  }
  ApprovalRecord --> "1" Identity : by
  AcceptanceRecord --> "1" Identity : by
  AcceptanceVerdict --> "0..*" Diagnostic : errors
  AcceptanceVerdict --> "0..*" Diagnostic : warnings
  Blocker --> "1" BlockerAction : action
  DraftLayer --> "0..*" ApprovalRecord : approvals
  DraftView --> "0..*" DraftRequirement : requirements
  DraftView --> "0..*" DraftLayer : layers
  DraftView --> "0..*" Blocker : blockers
  DraftView --> "0..*" ReviewNoteRow : notes
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style DraftView fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `DraftView` — added `+requirements : DraftRequirement[]`, `+layers : DraftLayer[]`, `+blockers : Blocker[]`, `+notes : ReviewNoteRow[]` — removed `+requirements : Array~`, `+blockers : Array~`, `+layers : Array~`, `+notes : Array~`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Identity {
    <<interface>>
    +name : string
    +email : string
  }
  class ApprovalRecord {
    <<interface>>
    +layer : LayerId
    +by : Identity
    +role : string
    +hash : string
    +at : string
  }
  class Diagnostic {
    <<interface>>
    +message : string
    +severity : 'error' | 'warning' | 'info'
  }
  class AcceptanceRecord {
    <<interface>>
    +layer : typeof ACCEPTANCE_LAYER
    +role : 'tester'
    +seals : Record~string, string~
    +by : Identity
    +at : string
  }
  class AcceptanceLine {
    <<interface>>
    +path : string
    +scenarios : string[]
    +text : string
  }
  class AcceptanceVerdict {
    <<interface>>
    +ran : boolean
    +command : string
    +ms : number | null
    +errors : Diagnostic[]
    +warnings : Diagnostic[]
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
  class BuildView {
    <<interface>>
    +ready : Array~
    +agent : boolean
    +installed
    +running
    +estimate
  }
  class HomeView {
    <<interface>>
    +project : string
    +built : number
    +total : number
    +questions : number
    +drafts : number
    +ready : number
    +modules : Array~
    +next
  }
  ApprovalRecord --> "1" Identity : by
  AcceptanceRecord --> "1" Identity : by
  AcceptanceVerdict --> "0..*" Diagnostic : errors
  AcceptanceVerdict --> "0..*" Diagnostic : warnings
  Blocker --> "1" BlockerAction : action
  DraftLayer --> "0..*" ApprovalRecord : approvals
```

</details>
