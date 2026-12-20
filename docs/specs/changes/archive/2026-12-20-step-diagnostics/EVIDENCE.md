# Evidence — step-diagnostics

> Written by `specgate evidence step-diagnostics` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-970 — A comment inside a scenario does not hide its steps

- No before: `specgate evidence before REQ-970`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A comment under the title

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A comment under the title
  actor A as Agent
  participant S as System
  Note over A,S: a delta whose scenario has `<!-- SCN-050a -->` between its title and its three steps
  A->>S: the delta is validated
  S-->>A: the scenario has three steps and no finding is reported
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A comment of several lines between two steps

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A comment of several lines between two steps
  actor A as Agent
  participant S as System
  Note over A,S: a scenario with a comment of three lines between its GIVEN and its WHEN
  A->>S: the delta is read
  S-->>A: the scenario has its three steps, and no line of the comment is a step
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Archiving a commented scenario

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Archiving a commented scenario
  actor A as Agent
  participant S as System
  Note over A,S: a delta whose scenario has a comment under its title
  A->>S: the delta is applied to its capability
  S-->>A: the capability's scenario has the three steps, and the comment is in the file
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-971 — A step that is not read says why

- No before: `specgate evidence before REQ-971`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Keywords in bold

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Keywords in bold
  actor A as Agent
  participant S as System
  Note over A,S: a change whose scenario has the steps `- **GIVEN** …`, `- **WHEN** …` and `- **THEN** …`
  A->>S: an agent runs `specgate change validate`
  S-->>A: one `change_not_approvable` names the bold and says to write `- GIVEN …` without it
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A scenario with no steps

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A scenario with no steps
  actor A as Agent
  participant S as System
  Note over A,S: a change whose scenario has only a sentence of prose
  A->>S: an agent runs `specgate change validate`
  S-->>A: `scenario_without_steps` is the only finding about that scenario
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A missing When

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A missing When
  actor A as Agent
  participant S as System
  Note over A,S: a change whose scenario has a GIVEN and a THEN
  A->>S: an agent runs `specgate change validate`
  S-->>A: `change_not_approvable` says to add a `When` step naming the action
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
  class DeltaValidateOptions {
    <<interface>>
    +file : string
    +specSource : string | null
    +strict : boolean
  }
  class AppliedDelta {
    <<interface>>
    +markdown : string
    +spec : SpecNode
    +applied
    +retired : boolean
  }
  class DeltaSpec {
    +validate(deltaSource : string, opts : DeltaValidateOptions)$
    -stripOp(req : RequirementNode)$ Omit~RequirementNode, 'op'~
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  ICommand <|.. BaseCommand
  DraftReport --> "0..*" Diagnostic : status
  DeltaSpec ..> DeltaValidateOptions
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class DeltaValidateOptions {
    <<interface>>
    +file : string
    +specSource : string | null
    +strict : boolean
  }
  class AppliedDelta {
    <<interface>>
    +markdown : string
    +spec : SpecNode
    +applied
    +retired : boolean
  }
  class DeltaSpec {
    +validate(deltaSource : string, opts : DeltaValidateOptions)$
    -stripOp(req : RequirementNode)$ Omit~RequirementNode, 'op'~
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  ICommand <|.. BaseCommand
  DraftReport --> "0..*" Diagnostic : status
  DeltaSpec ..> DeltaValidateOptions
```

</details>
