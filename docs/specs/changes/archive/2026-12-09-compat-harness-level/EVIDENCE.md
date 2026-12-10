# Evidence — compat-harness-level

> Written by `specgate evidence compat-harness-level` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-850 — The exam through the harness

- No before: `specgate evidence before REQ-850`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The requirement through the harness

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The requirement through the harness
  actor A as Developer
  participant S as System
  Note over A,S: the task `deliver`, whose requirement is REQ-002, and a run of claude at level H
  A->>S: the run starts
  S-->>A: the agent is started by `specgate harness run` for REQ-002 with the harness's prompt, not with the task's prompt, and the copy has AGENTS.md and no skills, server or plugin
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Attempts, prompt size and usage recorded

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Attempts, prompt size and usage recorded
  actor A as Developer
  participant S as System
  Note over A,S: a run at level H whose agent fails the gate once and passes on the second attempt
  A->>S: the run is judged
  S-->>A: it passes, and its line says 2 attempts, the first prompt's size in characters, and tokens summed over both sessions
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A task without a requirement is skipped at H

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A task without a requirement is skipped at H
  actor A as Developer
  participant S as System
  Note over A,S: the task `unrequested`, which names no requirement
  A->>S: the exam runs at level H
  S-->>A: no agent starts for it and the report shows the level does not apply
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The tool never worked

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The tool never worked
  actor A as Developer
  participant S as System
  Note over A,S: a run at level H whose tool answers every attempt with a provider error and makes no call
  A->>S: the run is judged
  S-->>A: the run is invalid with the provider's words, and is in no cell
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
  class LevelIntegration {
    <<interface>>
    +rules : boolean
    +agentsInit : string[]
    +skillsFor : string | null
    +mcp : boolean
    +plugin : boolean
    +shell : boolean
  }
  class CompatRun {
    <<interface>>
    +tool : CompatTool
    +level : CompatLevel
    +version : string
    +model : string
    +ran : boolean
    +check : boolean
    +hidden : boolean
    +testNamesReq : boolean
    +seconds : number
    +exit : number | null
    +at : string
    +task : string
    +passed : boolean
    +reason : string | null
    +mcpCalls : number
    +refusals : number
    +sealed : string[]
    +gateHooks : number
    +attempts : number
    +promptChars : number
    +toolCalls : number
    +testFirst : boolean | null
    +tokensIn : number
    +tokensOut : number
    +cost : number | null
    +outcome : 'resolved' | 'stopped' | null
    +controls : string[]
    +invalid : string | null
    +specgate : string
    +sandbox : string | null
    +network : string[]
  }
  class Cell {
    <<interface>>
    +colour : CellColour
    +passed : number
    +runs : number
    +medianSeconds : number | null
    +mcpCalls : number | null
    +refusals : number | null
    +testFirst
    +cost : number | null
    +invalid : number
    +stopped : number
    +attempts : number | null
    +promptChars : number | null
  }
  class MatrixRow {
    <<interface>>
    +tool : CompatTool
    +version : string
    +model : string
    +cells : Record~CompatLevel, Cell~
  }
  class TaskTable {
    <<interface>>
    +task : string
    +rows : MatrixRow[]
  }
  class Cheapest {
    <<interface>>
    +tool : CompatTool
    +task : string
    +bare : string | null
    +withSpecgate : string | null
    +costPerDelivered : number | null
  }
  class ParsedTraceability {
    <<interface>>
    +mode : TraceabilityMode
    +rows : MatrixRow[]
    +dependsOn : Record~string, string[]~
  }
  class Task {
    <<interface>>
    +id : string
    +dir : string
    +requirement : string | null
    +verdicts : Verdict[]
    +hidden : string
    +code : string
    +test : string
    +scenarios : boolean
    +acceptance
  }
  class Wiring {
    <<interface>>
    +extra : string
    +mcpLog : string
    +hookLog : string
    +kept : string | null
  }
  class RunOptions {
    <<interface>>
    +boxFor : (tool: CompatTool, level: CompatLevel)
    +agents : Partial~Record~CompatTool, string~~
    +keep : string[]
    +timeoutMs : number
    +outDir : string
  }
  class CompatCommand {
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
  class LiveData {
    <<interface>>
    +requirements : LiveReq[]
    +queue : string[]
    +queueStarted : number
    +totals
    +questions
  }
  class LiveProps {
    <<interface>>
    +lang : Lang
    +data : LiveData
    +matrix : MatrixRow[]
    +connection : Connection
    +now : number
    +onAnswer : (question: string, change: string, answer: string)
    +onReviewed : (question: string, change: string)
    +onStop : (now: boolean)
    +detailOf : (id: string)
    +promptOf : (id: string, attempt: number)
    +initial
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  MatrixRow --> "1" Cell : cells
  TaskTable --> "0..*" MatrixRow : rows
  ParsedTraceability --> "0..*" MatrixRow : rows
  LiveProps --> "1" LiveData : data
  LiveProps --> "0..*" MatrixRow : matrix
  style CompatRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Cell fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style MatrixRow fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Task fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `CompatRun` — added `+attempts : number`, `+promptChars : number`. Changed: `Cell` — added `+attempts : number | null`, `+promptChars : number | null`. Changed: `MatrixRow` — added `+tool : CompatTool`, `+version : string`, `+model : string`, `+cells : Record~CompatLevel, Cell~` — removed `+requirement : string`, `+title : string`, `+scenario : string`, `+group : string`, `+feature : string`, `+tests : string[]`, `+status : string`, `+source : 'spec' | 'change'`. Changed: `Task` — added `+dir : string`, `+requirement : string | null`, `+verdicts : Verdict[]`, `+hidden : string`, `+code : string`, `+test : string`, `+scenarios : boolean`, `+acceptance` — removed `+fixture : string`, `+prompt : string`, `+check : string`, `+check_files : string[] | string`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class LevelIntegration {
    <<interface>>
    +rules : boolean
    +agentsInit : string[]
    +skillsFor : string | null
    +mcp : boolean
    +plugin : boolean
    +shell : boolean
  }
  class CompatRun {
    <<interface>>
    +tool : CompatTool
    +level : CompatLevel
    +version : string
    +model : string
    +ran : boolean
    +check : boolean
    +hidden : boolean
    +testNamesReq : boolean
    +seconds : number
    +exit : number | null
    +at : string
    +task : string
    +passed : boolean
    +reason : string | null
    +mcpCalls : number
    +refusals : number
    +sealed : string[]
    +gateHooks : number
    +toolCalls : number
    +testFirst : boolean | null
    +tokensIn : number
    +tokensOut : number
    +cost : number | null
    +outcome : 'resolved' | 'stopped' | null
    +controls : string[]
    +invalid : string | null
    +specgate : string
    +sandbox : string | null
    +network : string[]
  }
  class Cell {
    <<interface>>
    +colour : CellColour
    +passed : number
    +runs : number
    +medianSeconds : number | null
    +mcpCalls : number | null
    +refusals : number | null
    +testFirst
    +cost : number | null
    +invalid : number
    +stopped : number
  }
  class MatrixRow {
    <<interface>>
    +requirement : string
    +title : string
    +scenario : string
    +group : string
    +feature : string
    +tests : string[]
    +status : string
    +source : 'spec' | 'change'
  }
  class TaskTable {
    <<interface>>
    +task : string
    +rows : MatrixRow[]
  }
  class Cheapest {
    <<interface>>
    +tool : CompatTool
    +task : string
    +bare : string | null
    +withSpecgate : string | null
    +costPerDelivered : number | null
  }
  class ParsedTraceability {
    <<interface>>
    +mode : TraceabilityMode
    +rows : MatrixRow[]
    +dependsOn : Record~string, string[]~
  }
  class Task {
    <<interface>>
    +id : string
    +fixture : string
    +prompt : string
    +check : string
    +check_files : string[] | string
  }
  class Wiring {
    <<interface>>
    +extra : string
    +mcpLog : string
    +hookLog : string
    +kept : string | null
  }
  class RunOptions {
    <<interface>>
    +boxFor : (tool: CompatTool, level: CompatLevel)
    +agents : Partial~Record~CompatTool, string~~
    +keep : string[]
    +timeoutMs : number
    +outDir : string
  }
  class CompatCommand {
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
  class LiveData {
    <<interface>>
    +requirements : LiveReq[]
    +queue : string[]
    +queueStarted : number
    +totals
    +questions
  }
  class LiveProps {
    <<interface>>
    +lang : Lang
    +data : LiveData
    +matrix : MatrixRow[]
    +connection : Connection
    +now : number
    +onAnswer : (question: string, change: string, answer: string)
    +onReviewed : (question: string, change: string)
    +onStop : (now: boolean)
    +detailOf : (id: string)
    +promptOf : (id: string, attempt: number)
    +initial
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  TaskTable --> "0..*" MatrixRow : rows
  ParsedTraceability --> "0..*" MatrixRow : rows
  LiveProps --> "1" LiveData : data
  LiveProps --> "0..*" MatrixRow : matrix
```

</details>

## REQ-851 — The harness level in the report

- No before: `specgate evidence before REQ-851`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Attempts and prompt size beside the verdict

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Attempts and prompt size beside the verdict
  actor A as Developer
  participant S as System
  Note over A,S: three valid runs of claude sonnet at level H on `deliver`, all passed, with 1, 1 and 2 attempts and first prompts of 5400, 5600 and 5500 characters
  A->>S: the report is made
  S-->>A: the cell reads green 3/3 with its median time, `attempts 1` and `prompt 5500 chars`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class LevelIntegration {
    <<interface>>
    +rules : boolean
    +agentsInit : string[]
    +skillsFor : string | null
    +mcp : boolean
    +plugin : boolean
    +shell : boolean
  }
  class CompatRun {
    <<interface>>
    +tool : CompatTool
    +level : CompatLevel
    +version : string
    +model : string
    +ran : boolean
    +check : boolean
    +hidden : boolean
    +testNamesReq : boolean
    +seconds : number
    +exit : number | null
    +at : string
    +task : string
    +passed : boolean
    +reason : string | null
    +mcpCalls : number
    +refusals : number
    +sealed : string[]
    +gateHooks : number
    +attempts : number
    +promptChars : number
    +toolCalls : number
    +testFirst : boolean | null
    +tokensIn : number
    +tokensOut : number
    +cost : number | null
    +outcome : 'resolved' | 'stopped' | null
    +controls : string[]
    +invalid : string | null
    +specgate : string
    +sandbox : string | null
    +network : string[]
  }
  class Cell {
    <<interface>>
    +colour : CellColour
    +passed : number
    +runs : number
    +medianSeconds : number | null
    +mcpCalls : number | null
    +refusals : number | null
    +testFirst
    +cost : number | null
    +invalid : number
    +stopped : number
    +attempts : number | null
    +promptChars : number | null
  }
  class MatrixRow {
    <<interface>>
    +tool : CompatTool
    +version : string
    +model : string
    +cells : Record~CompatLevel, Cell~
  }
  class TaskTable {
    <<interface>>
    +task : string
    +rows : MatrixRow[]
  }
  class Cheapest {
    <<interface>>
    +tool : CompatTool
    +task : string
    +bare : string | null
    +withSpecgate : string | null
    +costPerDelivered : number | null
  }
  class ParsedTraceability {
    <<interface>>
    +mode : TraceabilityMode
    +rows : MatrixRow[]
    +dependsOn : Record~string, string[]~
  }
  class LiveData {
    <<interface>>
    +requirements : LiveReq[]
    +queue : string[]
    +queueStarted : number
    +totals
    +questions
  }
  class LiveProps {
    <<interface>>
    +lang : Lang
    +data : LiveData
    +matrix : MatrixRow[]
    +connection : Connection
    +now : number
    +onAnswer : (question: string, change: string, answer: string)
    +onReviewed : (question: string, change: string)
    +onStop : (now: boolean)
    +detailOf : (id: string)
    +promptOf : (id: string, attempt: number)
    +initial
  }
  MatrixRow --> "1" Cell : cells
  TaskTable --> "0..*" MatrixRow : rows
  ParsedTraceability --> "0..*" MatrixRow : rows
  LiveProps --> "1" LiveData : data
  LiveProps --> "0..*" MatrixRow : matrix
  style CompatRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Cell fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style MatrixRow fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `CompatRun` — added `+attempts : number`, `+promptChars : number`. Changed: `Cell` — added `+attempts : number | null`, `+promptChars : number | null`. Changed: `MatrixRow` — added `+tool : CompatTool`, `+version : string`, `+model : string`, `+cells : Record~CompatLevel, Cell~` — removed `+requirement : string`, `+title : string`, `+scenario : string`, `+group : string`, `+feature : string`, `+tests : string[]`, `+status : string`, `+source : 'spec' | 'change'`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class LevelIntegration {
    <<interface>>
    +rules : boolean
    +agentsInit : string[]
    +skillsFor : string | null
    +mcp : boolean
    +plugin : boolean
    +shell : boolean
  }
  class CompatRun {
    <<interface>>
    +tool : CompatTool
    +level : CompatLevel
    +version : string
    +model : string
    +ran : boolean
    +check : boolean
    +hidden : boolean
    +testNamesReq : boolean
    +seconds : number
    +exit : number | null
    +at : string
    +task : string
    +passed : boolean
    +reason : string | null
    +mcpCalls : number
    +refusals : number
    +sealed : string[]
    +gateHooks : number
    +toolCalls : number
    +testFirst : boolean | null
    +tokensIn : number
    +tokensOut : number
    +cost : number | null
    +outcome : 'resolved' | 'stopped' | null
    +controls : string[]
    +invalid : string | null
    +specgate : string
    +sandbox : string | null
    +network : string[]
  }
  class Cell {
    <<interface>>
    +colour : CellColour
    +passed : number
    +runs : number
    +medianSeconds : number | null
    +mcpCalls : number | null
    +refusals : number | null
    +testFirst
    +cost : number | null
    +invalid : number
    +stopped : number
  }
  class MatrixRow {
    <<interface>>
    +requirement : string
    +title : string
    +scenario : string
    +group : string
    +feature : string
    +tests : string[]
    +status : string
    +source : 'spec' | 'change'
  }
  class TaskTable {
    <<interface>>
    +task : string
    +rows : MatrixRow[]
  }
  class Cheapest {
    <<interface>>
    +tool : CompatTool
    +task : string
    +bare : string | null
    +withSpecgate : string | null
    +costPerDelivered : number | null
  }
  class ParsedTraceability {
    <<interface>>
    +mode : TraceabilityMode
    +rows : MatrixRow[]
    +dependsOn : Record~string, string[]~
  }
  class LiveData {
    <<interface>>
    +requirements : LiveReq[]
    +queue : string[]
    +queueStarted : number
    +totals
    +questions
  }
  class LiveProps {
    <<interface>>
    +lang : Lang
    +data : LiveData
    +matrix : MatrixRow[]
    +connection : Connection
    +now : number
    +onAnswer : (question: string, change: string, answer: string)
    +onReviewed : (question: string, change: string)
    +onStop : (now: boolean)
    +detailOf : (id: string)
    +promptOf : (id: string, attempt: number)
    +initial
  }
  TaskTable --> "0..*" MatrixRow : rows
  ParsedTraceability --> "0..*" MatrixRow : rows
  LiveProps --> "1" LiveData : data
  LiveProps --> "0..*" MatrixRow : matrix
```

</details>
