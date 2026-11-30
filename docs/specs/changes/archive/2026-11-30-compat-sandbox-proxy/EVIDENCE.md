# Evidence — compat-sandbox-proxy

> Written by `specgate evidence compat-sandbox-proxy` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-736 — The agent runs inside a sandbox that holds its run and nothing else

- No before: `specgate evidence before REQ-736`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Only its own folder

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Only its own folder
  actor A as Developer
  participant S as System
  Note over A,S: `specgate compat run --tool opencode --level L0 --runs 1 --sandbox sbx` with a fake sbx
  A->>S: the run starts
  S-->>A: one sandbox was created whose workspace is the batch's folder, the agent's command was run through `sbx exec` in the run's folder, and its environment names PATH and HOME and none of the host's variables
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### No Specgate at B

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No Specgate at B
  actor A as Developer
  participant S as System
  Note over A,S: a batch at levels B and L0 with a fake sbx
  A->>S: the sandboxes are set up
  S-->>A: Specgate's tarball is installed in the sandbox of L0 and not in the sandbox of B
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### The Developer's own session, never another key

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The Developer's own session, never another key
  actor A as Developer
  participant S as System
  Note over A,S: `specgate compat run --tool opencode --sandbox sbx --auth-opencode` and a host with OPENCODE_API_KEY set
  A->>S: the agent is started in the sandbox
  S-->>A: the Developer's own OpenCode session file is in the sandbox's home, the agent's environment has no OPENCODE_API_KEY, and the session file is gone with the sandbox
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### The Developer's own sandbox

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The Developer's own sandbox
  actor A as Developer
  participant S as System
  Note over A,S: a sandbox my-box the Developer made, with Specgate inside
  A->>S: the Developer runs `specgate compat run --tool opencode --level L0 --runs 1 --sandbox sbx --use-sandbox specgate=my-box`
  S-->>A: the agent runs in my-box, no sandbox is made or removed, and my-box's workspace is empty again
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Nothing left

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Nothing left
  actor A as Developer
  participant S as System
  Note over A,S: a batch that created two sandboxes
  A->>S: the batch ends
  S-->>A: both were removed, and the batch's folder is gone
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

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
  class ExamSandbox {
    <<interface>>
    +name : string
    +tool : string
    +kind : SandboxKind
    +workspace : string
    +home : string
    +open : string[]
    +kept : boolean
  }
  class SbxSecrets {
    <<interface>>
    +services : string[]
    +customHosts : string[]
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  MatrixRow --> "1" Cell : cells
  TaskTable --> "0..*" MatrixRow : rows
  ParsedTraceability --> "0..*" MatrixRow : rows
  style SbxSecrets fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style MatrixRow fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Task fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `SbxSecrets`. Changed: `MatrixRow` — added `+tool : CompatTool`, `+version : string`, `+model : string`, `+cells : Record~CompatLevel, Cell~` — removed `+requirement : string`, `+title : string`, `+scenario : string`, `+group : string`, `+feature : string`, `+tests : string[]`, `+status : string`, `+source : 'spec' | 'change'`. Changed: `Task` — added `+dir : string`, `+requirement : string | null`, `+verdicts : Verdict[]`, `+hidden : string`, `+code : string`, `+test : string`, `+scenarios : boolean`, `+acceptance` — removed `+fixture : string`, `+prompt : string`, `+check : string`, `+check_files : string[] | string`.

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
  class ExamSandbox {
    <<interface>>
    +name : string
    +tool : string
    +kind : SandboxKind
    +workspace : string
    +home : string
    +open : string[]
    +kept : boolean
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  TaskTable --> "0..*" MatrixRow : rows
  ParsedTraceability --> "0..*" MatrixRow : rows
```

</details>
