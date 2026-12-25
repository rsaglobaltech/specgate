# Evidence — clear-results

> Written by `specgate evidence clear-results` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1022 — A delivery is called Implemented only once it is

- No before: `specgate evidence before REQ-1022`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A red test refuses the delivery

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A red test refuses the delivery
  actor A as Developer
  participant S as System
  Note over A,S: REQ-003, whose test fails
  A->>S: the Developer runs `specgate apply REQ-003`
  S-->>A: the first line names REQ-003 without "Implemented", and the last says it was not marked Implemented, with the reason
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A green test delivers the requirement

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A green test delivers the requirement
  actor A as Developer
  participant S as System
  Note over A,S: REQ-003, whose test passes, in an approved change
  A->>S: the Developer runs `specgate apply REQ-003`
  S-->>A: the heading names no status, and a line after the checks says `REQ-003 → Implemented`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Several at once, one refused

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Several at once, one refused
  actor A as Developer
  participant S as System
  Note over A,S: REQ-003, which can be delivered, and REQ-004, which no test names
  A->>S: the Developer runs `specgate apply REQ-003 REQ-004`
  S-->>A: the heading names no status, and "Implemented" is the result of REQ-003 only
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-1021 — Checks left off are said when the level is turned on

- No before: `specgate evidence before REQ-1021`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A Node project tested with node --test

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A Node project tested with node --test
  actor A as Developer
  participant S as System
  Note over A,S: a package.json whose test script is `node --test`, with neither Vitest nor Jest
  A->>S: the Developer runs `specgate quality init --level strict`
  S-->>A: it ends with exit code 0, names coverage and mutation as not on, with what each needs, and says that a test which checks nothing is not found
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A project in another language

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A project in another language
  actor A as Developer
  participant S as System
  Note over A,S: a project with a pyproject.toml and no pom.xml, build.gradle or package.json
  A->>S: the Developer runs `specgate quality init --level strict`
  S-->>A: it says that coverage and mutation do not exist for this project, and names no npm package
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Everything on

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Everything on
  actor A as Developer
  participant S as System
  Note over A,S: a Node project with Vitest, its coverage provider and Stryker with its runner
  A->>S: the Developer runs `specgate quality init --level strict`
  S-->>A: it does not name coverage or mutation as not on
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### For a program

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title For a program
  actor A as Developer
  participant S as System
  Note over A,S: the project of SCN-1021a
  A->>S: the Developer runs `specgate quality init --level strict --json`
  S-->>A: `quality.off` lists coverage and mutation, each with its reason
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
  class QualityCommand {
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
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- QualityCommand
  ICommand <|.. BaseCommand
  style QualityCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `QualityCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class QualityCommand {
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
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- QualityCommand
  ICommand <|.. BaseCommand
```

</details>
