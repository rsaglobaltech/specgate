# Evidence — compat-tools-config

> Written by `specgate evidence compat-tools-config` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-732 — The exam before a release

- No screenshots: `specgate doctor` says how to have the runner keep them

### No run of this version

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No run of this version
  actor A as Developer
  participant S as System
  Note over A,S: runs recorded by an earlier version of Specgate only
  A->>S: the Developer runs `specgate compat check-release`
  S-->>A: it exits non-zero naming claude, codex and opencode as not examined with this version
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Examined and green

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Examined and green
  actor A as Developer
  participant S as System
  Note over A,S: valid runs of the three tools at L0 on deliver with this version, all passed
  A->>S: the Developer runs `specgate compat check-release`
  S-->>A: it exits zero
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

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
    +strength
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
    +cacheRead : number
    +cacheWrite : number
    +cost : number | null
    +promptProfile : string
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
    +profile : string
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
  class ModelPrices {
    <<interface>>
    +input : number
    +output : number
    +cacheRead : number
    +cacheWrite : number
  }
  class ProfileRow {
    <<interface>>
    +task : string
    +tool : CompatTool
    +model : string
    +level : CompatLevel
    +profile : string
    +runs : number
    +passed : number
    +passRate : number | null
    +invalid : number
    +attempts : number | null
    +tokensIn : number | null
    +tokensOut : number | null
    +costPerRun : number | null
    +medianSeconds : number | null
  }
  class CompatTools {
    <<interface>>
    +required : readonly CompatTool[]
    +optional : readonly CompatTool[]
  }
  class LastExam {
    <<interface>>
    +tool : CompatTool
    +specgate : string | null
    +passed : number
    +runs : number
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
    +promptProfile : PromptProfile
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
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  MatrixRow --> "1" Cell : cells
  TaskTable --> "0..*" MatrixRow : rows
  style CompatTools fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style LastExam fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CompatRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style MatrixRow fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Task fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CompatCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `CompatTools`, `LastExam`. Changed: `CompatRun` — added `+strength`. Changed: `MatrixRow` — added `+tool : CompatTool`, `+version : string`, `+model : string`, `+profile : string`, `+cells : Record~CompatLevel, Cell~` — removed `+requirement : string`, `+title : string`, `+scenario : string`, `+group : string`, `+feature : string`, `+tests : string[]`, `+status : string`, `+source : 'spec' | 'change'`. Changed: `Task` — added `+dir : string`, `+requirement : string | null`, `+verdicts : Verdict[]`, `+hidden : string`, `+code : string`, `+test : string`, `+scenarios : boolean`, `+acceptance` — removed `+fixture : string`, `+prompt : string`, `+check : string`, `+check_files : string[] | string`. Changed: `CompatCommand` — `execute()` rewritten.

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
    +attempts : number
    +promptChars : number
    +toolCalls : number
    +testFirst : boolean | null
    +tokensIn : number
    +tokensOut : number
    +cacheRead : number
    +cacheWrite : number
    +cost : number | null
    +promptProfile : string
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
  class ModelPrices {
    <<interface>>
    +input : number
    +output : number
    +cacheRead : number
    +cacheWrite : number
  }
  class ProfileRow {
    <<interface>>
    +task : string
    +tool : CompatTool
    +model : string
    +level : CompatLevel
    +profile : string
    +runs : number
    +passed : number
    +passRate : number | null
    +invalid : number
    +attempts : number | null
    +tokensIn : number | null
    +tokensOut : number | null
    +costPerRun : number | null
    +medianSeconds : number | null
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
    +promptProfile : PromptProfile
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
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  TaskTable --> "0..*" MatrixRow : rows
```

</details>

## REQ-969 — The tools a release must be examined with are configured

- No screenshots: `specgate doctor` says how to have the runner keep them

### An exam with no tool named

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An exam with no tool named
  actor A as Developer
  participant S as System
  Note over A,S: `.specgate/compat.yaml` with `required: [codex]` and `optional: [claude, opencode]`, and a fake codex and a fake claude
  A->>S: the Developer runs `specgate compat run --level L0 --runs 1`
  S-->>A: runs.jsonl has a line for codex and none for another tool
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### An optional tool, named

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An optional tool, named
  actor A as Developer
  participant S as System
  Note over A,S: the same file
  A->>S: the Developer runs `specgate compat run --tool claude --level L0 --runs 1`
  S-->>A: runs.jsonl has a line for claude
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A name that is not a tool

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A name that is not a tool
  actor A as Developer
  participant S as System
  Note over A,S: `.specgate/compat.yaml` with `required: [claude, codexx]`
  A->>S: the Developer runs `specgate compat check-release`
  S-->>A: it exits non-zero with `compat_config_invalid`, naming codexx and the tools there are
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Nothing required

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Nothing required
  actor A as Developer
  participant S as System
  Note over A,S: `.specgate/compat.yaml` with `required: []`
  A->>S: the Developer runs `specgate compat check-release`
  S-->>A: it exits non-zero with `compat_config_invalid`, and does not say the release was examined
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
    +strength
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
    +cacheRead : number
    +cacheWrite : number
    +cost : number | null
    +promptProfile : string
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
    +profile : string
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
  class ModelPrices {
    <<interface>>
    +input : number
    +output : number
    +cacheRead : number
    +cacheWrite : number
  }
  class ProfileRow {
    <<interface>>
    +task : string
    +tool : CompatTool
    +model : string
    +level : CompatLevel
    +profile : string
    +runs : number
    +passed : number
    +passRate : number | null
    +invalid : number
    +attempts : number | null
    +tokensIn : number | null
    +tokensOut : number | null
    +costPerRun : number | null
    +medianSeconds : number | null
  }
  class CompatTools {
    <<interface>>
    +required : readonly CompatTool[]
    +optional : readonly CompatTool[]
  }
  class LastExam {
    <<interface>>
    +tool : CompatTool
    +specgate : string | null
    +passed : number
    +runs : number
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
    +promptProfile : PromptProfile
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
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  MatrixRow --> "1" Cell : cells
  TaskTable --> "0..*" MatrixRow : rows
  style CompatTools fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style LastExam fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CompatRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style MatrixRow fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Task fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CompatCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `CompatTools`, `LastExam`. Changed: `CompatRun` — added `+strength`. Changed: `MatrixRow` — added `+tool : CompatTool`, `+version : string`, `+model : string`, `+profile : string`, `+cells : Record~CompatLevel, Cell~` — removed `+requirement : string`, `+title : string`, `+scenario : string`, `+group : string`, `+feature : string`, `+tests : string[]`, `+status : string`, `+source : 'spec' | 'change'`. Changed: `Task` — added `+dir : string`, `+requirement : string | null`, `+verdicts : Verdict[]`, `+hidden : string`, `+code : string`, `+test : string`, `+scenarios : boolean`, `+acceptance` — removed `+fixture : string`, `+prompt : string`, `+check : string`, `+check_files : string[] | string`. Changed: `CompatCommand` — `execute()` rewritten.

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
    +attempts : number
    +promptChars : number
    +toolCalls : number
    +testFirst : boolean | null
    +tokensIn : number
    +tokensOut : number
    +cacheRead : number
    +cacheWrite : number
    +cost : number | null
    +promptProfile : string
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
  class ModelPrices {
    <<interface>>
    +input : number
    +output : number
    +cacheRead : number
    +cacheWrite : number
  }
  class ProfileRow {
    <<interface>>
    +task : string
    +tool : CompatTool
    +model : string
    +level : CompatLevel
    +profile : string
    +runs : number
    +passed : number
    +passRate : number | null
    +invalid : number
    +attempts : number | null
    +tokensIn : number | null
    +tokensOut : number | null
    +costPerRun : number | null
    +medianSeconds : number | null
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
    +promptProfile : PromptProfile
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
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  TaskTable --> "0..*" MatrixRow : rows
```

</details>
