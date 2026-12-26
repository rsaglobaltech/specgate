# Evidence — affected-by-default

> Written by `specgate evidence affected-by-default` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-996 — No change is closed without the whole suite

- No before: `specgate evidence before REQ-996`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A failure the short runs did not see

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A failure the short runs did not see
  actor A as Developer
  participant S as System
  Note over A,S: an approved change whose requirements are Implemented, and a test of another requirement that fails and that no short run selected
  A->>S: a person runs `specgate archive`
  S-->>A: it refuses with `archive_suite_failed`, naming the test command, and the change stays open
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### It passed already

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title It passed already
  actor A as Developer
  participant S as System
  Note over A,S: the same change with everything passing, and `specgate check` run on the same code
  A->>S: a person runs `specgate archive`
  S-->>A: the change is archived, and the test command did not run again
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### End-to-end tests nobody runs

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title End-to-end tests nobody runs
  actor A as Developer
  participant S as System
  Note over A,S: a project with `playwright.config.ts` and no command that runs Playwright
  A->>S: a person runs `specgate archive`
  S-->>A: it warns with `e2e_not_run`, and the change is archived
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
  class ClosingChecks {
    <<interface>>
    +errors : Diagnostic[]
    +warnings : Diagnostic[]
    +output : string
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
  ClosingChecks --> "0..*" Diagnostic : errors
  ClosingChecks --> "0..*" Diagnostic : warnings
  style ClosingChecks fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `ClosingChecks`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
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
