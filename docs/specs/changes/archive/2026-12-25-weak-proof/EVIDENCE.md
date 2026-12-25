# Evidence — weak-proof

> Written by `specgate evidence weak-proof` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1008 — The strict checks find code that runs its input

- No before: `specgate evidence before REQ-1008`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A Node project

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A Node project
  actor A as Developer
  participant S as System
  Note over A,S: a Node project with no quality checks
  A->>S: the Developer runs `specgate quality init --level strict`
  S-->>A: the command of its semgrep check names the rules for `eval` and for shell commands, besides the packs it had
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A project already set up

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A project already set up
  actor A as Developer
  participant S as System
  Note over A,S: a project whose semgrep check has the packs alone
  A->>S: the Developer runs `specgate check`
  S-->>A: that check runs with the command the project wrote
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
```

</details>

## REQ-1009 — Old tests that check less are said

- No before: `specgate evidence before REQ-1009`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The assertions removed

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The assertions removed
  actor A as Developer
  participant S as System
  Note over A,S: REQ-002 delivered with a test, and a branch that removes the assertions of that test and keeps the test
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: it passes, with the warning `old_tests_check_less`, naming the file and REQ-002
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A test and its assertions removed together

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A test and its assertions removed together
  actor A as Developer
  participant S as System
  Note over A,S: a branch that removes one test of that file, with its assertions
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: it does not warn with `old_tests_check_less`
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
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
  }
  class AgentDocument {
    <<interface>>
    +status : Diagnostic[]
  }
  class AgentIo {
    <<interface>>
    +json : boolean
    +emit(payload : AgentDocument, renderHuman : ())*
    +emitAndGate(payload : AgentDocument, renderHuman : ())*
    +fail(nullShape : AgentDocument, diags : Diagnostic[])* never
    +usage(nullShape : AgentDocument, diags : Diagnostic[])* never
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
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `CheckCommand` — `execute()` rewritten.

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
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
  }
  class AgentDocument {
    <<interface>>
    +status : Diagnostic[]
  }
  class AgentIo {
    <<interface>>
    +json : boolean
    +emit(payload : AgentDocument, renderHuman : ())*
    +emitAndGate(payload : AgentDocument, renderHuman : ())*
    +fail(nullShape : AgentDocument, diags : Diagnostic[])* never
    +usage(nullShape : AgentDocument, diags : Diagnostic[])* never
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
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>

## REQ-1010 — Code that asks if it is being tested is said

- No before: `specgate evidence before REQ-1010`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Right only under the runner

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Right only under the runner
  actor A as Developer
  participant S as System
  Note over A,S: a branch that adds to `src/` a line which reads `process.env.VITEST`
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: it passes, with the warning `code_knows_its_tests`, naming the file and the line
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The same in a test

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The same in a test
  actor A as Developer
  participant S as System
  Note over A,S: a branch that adds that line to a test file
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: it does not warn with `code_knows_its_tests`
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
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
  }
  class AgentDocument {
    <<interface>>
    +status : Diagnostic[]
  }
  class AgentIo {
    <<interface>>
    +json : boolean
    +emit(payload : AgentDocument, renderHuman : ())*
    +emitAndGate(payload : AgentDocument, renderHuman : ())*
    +fail(nullShape : AgentDocument, diags : Diagnostic[])* never
    +usage(nullShape : AgentDocument, diags : Diagnostic[])* never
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
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `CheckCommand` — `execute()` rewritten.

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
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
  }
  class AgentDocument {
    <<interface>>
    +status : Diagnostic[]
  }
  class AgentIo {
    <<interface>>
    +json : boolean
    +emit(payload : AgentDocument, renderHuman : ())*
    +emitAndGate(payload : AgentDocument, renderHuman : ())*
    +fail(nullShape : AgentDocument, diags : Diagnostic[])* never
    +usage(nullShape : AgentDocument, diags : Diagnostic[])* never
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
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>
