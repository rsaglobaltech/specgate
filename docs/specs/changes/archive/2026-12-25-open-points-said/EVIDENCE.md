# Evidence — open-points-said

> Written by `specgate evidence open-points-said` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1005 — A proposal says what the request leaves open

- No before: `specgate evidence before REQ-1005`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The section as the template left it

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The section as the template left it
  actor A as Developer
  participant S as System
  Note over A,S: a new change whose discover.md is written except for its open points
  A->>S: the Developer runs `specgate change approve`
  S-->>A: it is refused with `open_points_unwritten`, naming discover.md
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A change opened before this

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A change opened before this
  actor A as Developer
  participant S as System
  Note over A,S: an open change whose discover.md has no such section
  A->>S: the Developer runs `specgate change approve`
  S-->>A: it is approved, with the warning `open_points_unwritten`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A discover.md nobody wrote

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A discover.md nobody wrote
  actor A as Developer
  participant S as System
  Note over A,S: a new change with its delta written and its discover.md as `propose` left it
  A->>S: the Developer runs `specgate change approve`
  S-->>A: it is approved, with the warning `open_points_unwritten`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class ChangeLayer {
    <<interface>>
    +id : LayerId
    +file : string
    +owner : 'product' | 'architect' | 'developer'
    +purpose : string
  }
  class AcceptanceCriterion {
    <<interface>>
    +id : string
    +text : string
  }
  class LayerFiles {
    <<interface>>
    +changeId : string
    +discover : string | null
    +discoverFile : string
    +design : string | null
    +tasks : string | null
    +rigor : string
    +deltas : string
  }
  class OpenPoints {
    <<interface>>
    +present : boolean
    +questions
    +assumed : string[]
    +none : string
    +other : string[]
  }
  class WorkspaceRepo {
    <<interface>>
    +name : string
    +path : string
    +url : string
    +role : WorkspaceRole
    +capabilities : string[]
  }
  class WorkspaceConfig {
    <<interface>>
    +name : string
    +repos : WorkspaceRepo[]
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
  class ICommand {
    <<interface>>
    +execute(args : string[])* Promise~void~| void
  }
  class BaseCommand {
    <<abstract>>
    #args : string[]
    +BaseCommand(args : string[])
    +execute()* Promise~void~| void
    #error(msg : string)
    #info(msg : string)
  }
  class LoadedWorkspace {
    <<interface>>
    +dir : string
    +config : WorkspaceConfig
    +dirs : Record~string, string~
  }
  class MemberRequirements {
    <<interface>>
    +total : number
    +done : number
    +pending : number
    +ids : string[]
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  ICommand <|.. BaseCommand
  WorkspaceConfig --> "0..*" WorkspaceRepo : repos
  Blocker --> "1" BlockerAction : action
  LoadedWorkspace --> "1" WorkspaceConfig : config
  style OpenPoints fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `OpenPoints`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class ChangeLayer {
    <<interface>>
    +id : LayerId
    +file : string
    +owner : 'product' | 'architect' | 'developer'
    +purpose : string
  }
  class AcceptanceCriterion {
    <<interface>>
    +id : string
    +text : string
  }
  class LayerFiles {
    <<interface>>
    +changeId : string
    +discover : string | null
    +discoverFile : string
    +design : string | null
    +tasks : string | null
    +rigor : string
    +deltas : string
  }
  class WorkspaceRepo {
    <<interface>>
    +name : string
    +path : string
    +url : string
    +role : WorkspaceRole
    +capabilities : string[]
  }
  class WorkspaceConfig {
    <<interface>>
    +name : string
    +repos : WorkspaceRepo[]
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
  class ICommand {
    <<interface>>
    +execute(args : string[])* Promise~void~| void
  }
  class BaseCommand {
    <<abstract>>
    #args : string[]
    +BaseCommand(args : string[])
    +execute()* Promise~void~| void
    #error(msg : string)
    #info(msg : string)
  }
  class LoadedWorkspace {
    <<interface>>
    +dir : string
    +config : WorkspaceConfig
    +dirs : Record~string, string~
  }
  class MemberRequirements {
    <<interface>>
    +total : number
    +done : number
    +pending : number
    +ids : string[]
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  ICommand <|.. BaseCommand
  WorkspaceConfig --> "0..*" WorkspaceRepo : repos
  Blocker --> "1" BlockerAction : action
  LoadedWorkspace --> "1" WorkspaceConfig : config
```

</details>

## REQ-1006 — Whoever approves sees what was assumed

- No before: `specgate evidence before REQ-1006`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A question with no answer

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A question with no answer
  actor A as Developer
  participant S as System
  Note over A,S: a change whose discover.md says `- Q: Does asking again extend how long the code is valid?` and no answer
  A->>S: the Developer runs `specgate change approve`
  S-->>A: it is refused with `approve_question_open`, naming the question
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### An assumption

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An assumption
  actor A as Developer
  participant S as System
  Note over A,S: a change whose discover.md says `- Assumed: a repeated code keeps its wrong attempts`
  A->>S: the Developer runs `specgate change approve`
  S-->>A: the assumption is shown, and the change is approved
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class OpenPoints {
    <<interface>>
    +present : boolean
    +questions
    +assumed : string[]
    +none : string
    +other : string[]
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
  class ICommand {
    <<interface>>
    +execute(args : string[])* Promise~void~| void
  }
  class BaseCommand {
    <<abstract>>
    #args : string[]
    +BaseCommand(args : string[])
    +execute()* Promise~void~| void
    #error(msg : string)
    #info(msg : string)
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  ICommand <|.. BaseCommand
  Blocker --> "1" BlockerAction : action
  DraftView --> "0..*" DraftRequirement : requirements
  DraftView --> "0..*" DraftLayer : layers
  DraftView --> "0..*" Blocker : blockers
  DraftView --> "0..*" ReviewNoteRow : notes
  style OpenPoints fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style DraftView fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `OpenPoints`. Changed: `DraftView` — added `+requirements : DraftRequirement[]`, `+layers : DraftLayer[]`, `+blockers : Blocker[]`, `+notes : ReviewNoteRow[]` — removed `+requirements : Array~`, `+blockers : Array~`, `+layers : Array~`, `+notes : Array~`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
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
  class ICommand {
    <<interface>>
    +execute(args : string[])* Promise~void~| void
  }
  class BaseCommand {
    <<abstract>>
    #args : string[]
    +BaseCommand(args : string[])
    +execute()* Promise~void~| void
    #error(msg : string)
    #info(msg : string)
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  ICommand <|.. BaseCommand
  Blocker --> "1" BlockerAction : action
```

</details>
