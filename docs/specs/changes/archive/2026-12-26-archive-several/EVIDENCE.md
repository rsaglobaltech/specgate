# Evidence — archive-several

> Written by `specgate evidence archive-several` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1035 — Several changes are closed with one run

- No before: `specgate evidence before REQ-1035`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Three changes, one run

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Three changes, one run
  actor A as Developer
  participant S as System
  Note over A,S: three approved changes whose requirements are Implemented, and a test command that has not run on this code
  A->>S: the Developer runs `specgate archive` with the three identifiers
  S-->>A: the test command runs once and the three changes are archived
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The same result as one by one

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The same result as one by one
  actor A as Developer
  participant S as System
  Note over A,S: two copies of a project with the same three delivered changes, two of them of the same capability
  A->>S: the Developer archives them together in one copy and one by one, in the same order, in the other
  S-->>A: the specifications, the matrix, `features/` and the archive folders are the same in both
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### What it would do, and the answer for a program

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title What it would do, and the answer for a program
  actor A as Developer
  participant S as System
  Note over A,S: two delivered changes
  A->>S: the Developer runs `specgate archive` on both with `--dry-run` and `--json`
  S-->>A: the answer has one entry per change, in the order given, and nothing is written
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
  class ArchiveOptions {
    <<interface>>
    +force : boolean
    +draft : boolean
    +gated : boolean
    +stamp : string
    +now : Date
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
  class Archivable {
    <<interface>>
    +id : string
    +isDraft : boolean
    +ticketKey : string | undefined
    +evidenceOn : boolean
    +noBefore : string[]
    +notes : Diagnostic[]
    +options : ArchiveOptions
  }
  class PlanRefused {
    +diagnostics : Diagnostic[]
    +PlanRefused(diagnostics : Diagnostic[])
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
  Archivable --> "0..*" Diagnostic : notes
  Archivable --> "1" ArchiveOptions : options
  PlanRefused --> "0..*" Diagnostic : diagnostics
  style Archivable fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style PlanRefused fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `Archivable`, `PlanRefused`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class ArchiveOptions {
    <<interface>>
    +force : boolean
    +draft : boolean
    +gated : boolean
    +stamp : string
    +now : Date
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
```

</details>

## REQ-1036 — All of them are closed, or none

- No before: `specgate evidence before REQ-1036`
- No screenshots: `specgate doctor` says how to have the runner keep them

### One is not delivered

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title One is not delivered
  actor A as Developer
  participant S as System
  Note over A,S: two delivered changes and a third with a requirement still Draft
  A->>S: the Developer runs `specgate archive` with the three
  S-->>A: it refuses with `archive_requirements_pending`, naming the third, the test command does not run and the three stay open
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The suite fails

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The suite fails
  actor A as Developer
  participant S as System
  Note over A,S: two delivered changes and a failing test of another requirement
  A->>S: the Developer runs `specgate archive` with both
  S-->>A: it refuses with `archive_suite_failed` and both stay open
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Two change the same requirement

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Two change the same requirement
  actor A as Developer
  participant S as System
  Note over A,S: two delivered changes that both modify REQ-010
  A->>S: the Developer runs `specgate archive` with both
  S-->>A: it refuses naming both changes and REQ-010, and both stay open
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Writing the second one fails

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Writing the second one fails
  actor A as Developer
  participant S as System
  Note over A,S: two delivered changes, and a disk that refuses a file of the second
  A->>S: the Developer runs `specgate archive` with both
  S-->>A: it refuses with `archive_spec_update_failed`, and the files of the project are the ones it had before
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
  class ArchiveOptions {
    <<interface>>
    +force : boolean
    +draft : boolean
    +gated : boolean
    +stamp : string
    +now : Date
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
  class Archivable {
    <<interface>>
    +id : string
    +isDraft : boolean
    +ticketKey : string | undefined
    +evidenceOn : boolean
    +noBefore : string[]
    +notes : Diagnostic[]
    +options : ArchiveOptions
  }
  class PlanRefused {
    +diagnostics : Diagnostic[]
    +PlanRefused(diagnostics : Diagnostic[])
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
  Archivable --> "0..*" Diagnostic : notes
  Archivable --> "1" ArchiveOptions : options
  PlanRefused --> "0..*" Diagnostic : diagnostics
  style Archivable fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style PlanRefused fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `Archivable`, `PlanRefused`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class ArchiveOptions {
    <<interface>>
    +force : boolean
    +draft : boolean
    +gated : boolean
    +stamp : string
    +now : Date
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
```

</details>
