# Evidence — live-progress

> Written by `specgate evidence live-progress` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-992 — A command that takes time shows that it works

- No before: `specgate evidence before REQ-992`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The tests of a delivery

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The tests of a delivery
  actor A as Developer
  participant S as System
  Note over A,S: a terminal, and a project whose tests take ten seconds
  A->>S: a person runs `specgate apply REQ-031`
  S-->>A: while the tests run the screen shows the time they have run, growing, and once they end only the line `Tests` with its result and time
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Any other command

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Any other command
  actor A as Developer
  participant S as System
  Note over A,S: a terminal, and an agent that takes a minute to draft a module
  A->>S: a person runs `specgate propose --from-brief orders --agent "<command>"`
  S-->>A: the screen shows the step, the time it has run and the last thing the agent said
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### In CI

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title In CI
  actor A as Developer
  participant S as System
  Note over A,S: the same project, with `CI` set
  A->>S: `specgate check` runs
  S-->>A: its output is byte for byte the one it gives today
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A quick command

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A quick command
  actor A as Developer
  participant S as System
  Note over A,S: a terminal
  A->>S: a person runs a command that ends in less than a second
  S-->>A: no live line is drawn
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Stopped by hand

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Stopped by hand
  actor A as Developer
  participant S as System
  Note over A,S: the live lines on the screen
  A->>S: the person presses Ctrl-C
  S-->>A: the lines are erased, the cursor is visible, and nothing the command started is left running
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
  class VerifyOptions {
    <<interface>>
    +projectDir : string
    +from : string
    +run : boolean
    +testCmd : string
    +since : string
    +record : boolean
    +ids : boolean
    +json : boolean
    +format : 'text' | 'github' | 'json'
  }
  class VerifyCommand {
    +execute()
  }
  class Recording {
    <<interface>>
    +schemaVersion : number
    +recordedWith
    +recordedAt : string
    +title : string
    +cols : number
    +streamsMerged : boolean
    +steps : Step[]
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
  class LiveState {
    <<interface>>
    +since : number
    +last : number | null
    +logs : string[]
    +label : string | null
    +ascii : boolean
  }
  class Step {
    <<interface>>
    +dir : string
    +started : number
    +state : LiveState
    +drawer : ChildProcess
    +noteBefore : string | undefined
    +held : boolean
  }
  class LiveCommand {
    <<interface>>
    +label : string
    +key : string
    +merged : boolean
  }
  class HarnessInterrupted {
    +HarnessInterrupted()
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- VerifyCommand
  ICommand <|.. BaseCommand
  Recording --> "0..*" Step : steps
  Step --> "1" LiveState : state
  style LiveState fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style LiveCommand fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style VerifyCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Step fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `LiveState`, `LiveCommand`. Changed: `VerifyCommand` — `execute()` rewritten. Changed: `Step` — added `+dir : string`, `+started : number`, `+state : LiveState`, `+drawer : ChildProcess`, `+noteBefore : string | undefined`, `+held : boolean` — removed `+id : string`, `+caption : string`, `+cwd : string`, `+command : string`, `+surface : string | null`, `+exit : number`, `+typeMs : number`, `+holdMs : number`, `+truncated : boolean`, `+omitted : number`, `+lines : Line[]`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class VerifyOptions {
    <<interface>>
    +projectDir : string
    +from : string
    +run : boolean
    +testCmd : string
    +since : string
    +record : boolean
    +ids : boolean
    +json : boolean
    +format : 'text' | 'github' | 'json'
  }
  class VerifyCommand {
    +execute()
  }
  class Recording {
    <<interface>>
    +schemaVersion : number
    +recordedWith
    +recordedAt : string
    +title : string
    +cols : number
    +streamsMerged : boolean
    +steps : Step[]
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
  class Step {
    <<interface>>
    +id : string
    +caption : string
    +cwd : string
    +command : string
    +surface : string | null
    +exit : number
    +typeMs : number
    +holdMs : number
    +truncated : boolean
    +omitted : number
    +lines : Line[]
  }
  class HarnessInterrupted {
    +HarnessInterrupted()
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- VerifyCommand
  ICommand <|.. BaseCommand
  Recording --> "0..*" Step : steps
```

</details>

## REQ-993 — The time left is an estimate from the last run

- No before: `specgate evidence before REQ-993`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The first run

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The first run
  actor A as Developer
  participant S as System
  Note over A,S: a project whose tests never ran through specgate on this machine
  A->>S: a person runs `specgate check`
  S-->>A: the live lines show the time run and no time left
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The second

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The second
  actor A as Developer
  participant S as System
  Note over A,S: tests that took 3 minutes in the last run that passed, and have run for 1
  A->>S: the live lines are drawn
  S-->>A: they show a bar a third full and `~2m left`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Slower than before

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Slower than before
  actor A as Developer
  participant S as System
  Note over A,S: tests that took 3 minutes in the last run, and have run for 4
  A->>S: the live lines are drawn
  S-->>A: they show `longer than last time (3m)` and no bar
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Recording {
    <<interface>>
    +schemaVersion : number
    +recordedWith
    +recordedAt : string
    +title : string
    +cols : number
    +streamsMerged : boolean
    +steps : Step[]
  }
  class LiveState {
    <<interface>>
    +since : number
    +last : number | null
    +logs : string[]
    +label : string | null
    +ascii : boolean
  }
  class Step {
    <<interface>>
    +dir : string
    +started : number
    +state : LiveState
    +drawer : ChildProcess
    +noteBefore : string | undefined
    +held : boolean
  }
  class LiveCommand {
    <<interface>>
    +label : string
    +key : string
    +merged : boolean
  }
  Recording --> "0..*" Step : steps
  Step --> "1" LiveState : state
  style LiveState fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style LiveCommand fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Step fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `LiveState`, `LiveCommand`. Changed: `Step` — added `+dir : string`, `+started : number`, `+state : LiveState`, `+drawer : ChildProcess`, `+noteBefore : string | undefined`, `+held : boolean` — removed `+id : string`, `+caption : string`, `+cwd : string`, `+command : string`, `+surface : string | null`, `+exit : number`, `+typeMs : number`, `+holdMs : number`, `+truncated : boolean`, `+omitted : number`, `+lines : Line[]`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Recording {
    <<interface>>
    +schemaVersion : number
    +recordedWith
    +recordedAt : string
    +title : string
    +cols : number
    +streamsMerged : boolean
    +steps : Step[]
  }
  class Step {
    <<interface>>
    +id : string
    +caption : string
    +cwd : string
    +command : string
    +surface : string | null
    +exit : number
    +typeMs : number
    +holdMs : number
    +truncated : boolean
    +omitted : number
    +lines : Line[]
  }
  Recording --> "0..*" Step : steps
```

</details>

## REQ-994 — What the step is on

- No before: `specgate evidence before REQ-994`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A runner that names its files

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A runner that names its files
  actor A as Developer
  participant S as System
  Note over A,S: tests that print `PASS src/orders/cancel.spec.ts` while they run
  A->>S: the live lines are drawn
  S-->>A: they show `PASS src/orders/cancel.spec.ts`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A line that would break the screen

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A line that would break the screen
  actor A as Developer
  participant S as System
  Note over A,S: tests that print a line of 400 characters with colours and a cursor movement
  A->>S: the live lines are drawn on a terminal 80 wide
  S-->>A: one line of at most 80 characters is shown, without either
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.
