# Evidence — prompt-profiles

> Written by `specgate evidence prompt-profiles` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-871 — The exam runs the harness with a chosen prompt profile

- No screenshots: `specgate doctor` says how to have the runner keep them

### The lean profile in the copy

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The lean profile in the copy
  actor A as Developer
  participant S as System
  Note over A,S: `specgate compat run --tool claude --level H --task deliver --runs 1 --prompt-profile lean --no-sandbox` with a fake agent
  A->>S: the run starts
  S-->>A: the copy's `harness.config.yaml` says `prompt_profile: lean`, and the run's line in runs.jsonl has `promptProfile` `lean`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### No profile chosen

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No profile chosen
  actor A as Developer
  participant S as System
  Note over A,S: `specgate compat run --tool claude --level H --task deliver --runs 1 --no-sandbox` with a fake agent
  A->>S: the run is recorded
  S-->>A: its line has `promptProfile` `guided` and the copy's `harness.config.yaml` names no profile
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A profile the exam cannot apply

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A profile the exam cannot apply
  actor A as Developer
  participant S as System
  Note over A,S: `specgate compat run --tool claude --level L0 --prompt-profile lean`, or `--level H --prompt-profile terse`
  A->>S: the Developer runs it
  S-->>A: it is refused with `compat_bad_flag` and no agent starts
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  MatrixRow --> "1" Cell : cells
  TaskTable --> "0..*" MatrixRow : rows
  ParsedTraceability --> "0..*" MatrixRow : rows
  style ModelPrices fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ProfileRow fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CompatRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Cell fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style MatrixRow fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Task fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style RunOptions fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CompatCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `ModelPrices`, `ProfileRow`. Changed: `CompatRun` — added `+attempts : number`, `+promptChars : number`, `+cacheRead : number`, `+cacheWrite : number`, `+promptProfile : string`. Changed: `Cell` — added `+attempts : number | null`, `+promptChars : number | null`. Changed: `MatrixRow` — added `+tool : CompatTool`, `+version : string`, `+model : string`, `+profile : string`, `+cells : Record~CompatLevel, Cell~` — removed `+requirement : string`, `+title : string`, `+scenario : string`, `+group : string`, `+feature : string`, `+tests : string[]`, `+status : string`, `+source : 'spec' | 'change'`. Changed: `Task` — added `+dir : string`, `+requirement : string | null`, `+verdicts : Verdict[]`, `+hidden : string`, `+code : string`, `+test : string`, `+scenarios : boolean`, `+acceptance` — removed `+fixture : string`, `+prompt : string`, `+check : string`, `+check_files : string[] | string`. Changed: `RunOptions` — added `+promptProfile : PromptProfile`. Changed: `CompatCommand` — `execute()` rewritten.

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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  TaskTable --> "0..*" MatrixRow : rows
  ParsedTraceability --> "0..*" MatrixRow : rows
```

</details>

## REQ-872 — The report compares the prompt profiles

- No screenshots: `specgate doctor` says how to have the runner keep them

### Guided and lean side by side

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Guided and lean side by side
  actor A as Developer
  participant S as System
  Note over A,S: valid runs of claude sonnet at level H on `recover`: three guided, all passed, with 2, 1 and 1 attempts, and three lean, two passed, with 1 attempt each
  A->>S: the report is made
  S-->>A: the profiles table has a `guided` row with 3/3, 100 % and attempts 1, and a `lean` row with 2/3, 67 % and attempts 1, each with its median tokens, cost and seconds
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Lean runs apart in the matrix

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Lean runs apart in the matrix
  actor A as Developer
  participant S as System
  Note over A,S: the runs of SCN-872a
  A->>S: the report is made
  S-->>A: the matrix has a row `sonnet` whose H cell is 3/3, and a row `sonnet (lean prompt)` whose H cell is 2/3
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
  style ModelPrices fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ProfileRow fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CompatRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Cell fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style MatrixRow fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `ModelPrices`, `ProfileRow`. Changed: `CompatRun` — added `+attempts : number`, `+promptChars : number`, `+cacheRead : number`, `+cacheWrite : number`, `+promptProfile : string`. Changed: `Cell` — added `+attempts : number | null`, `+promptChars : number | null`. Changed: `MatrixRow` — added `+tool : CompatTool`, `+version : string`, `+model : string`, `+profile : string`, `+cells : Record~CompatLevel, Cell~` — removed `+requirement : string`, `+title : string`, `+scenario : string`, `+group : string`, `+feature : string`, `+tests : string[]`, `+status : string`, `+source : 'spec' | 'change'`.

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

## REQ-873 — API-equivalent cost, from the tool or a price table, never invented

- No screenshots: `specgate doctor` says how to have the runner keep them

### Codex priced from the table

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Codex priced from the table
  actor A as Developer
  participant S as System
  Note over A,S: a valid codex run on model `gpt-5.6-terra` with 1,000,000 tokens in, of which 400,000 cache reads, and 100,000 out, no cost stated, and `.specgate/prices.json` giving that model input 1.25, output 10 and cacheRead 0.125
  A->>S: the report is made
  S-->>A: the run's API-equivalent cost is 0.75 + 0.05 + 1 = 1.8 dollars
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### No price, no cost

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No price, no cost
  actor A as Developer
  participant S as System
  Note over A,S: the same run and no `.specgate/prices.json`
  A->>S: the report is made
  S-->>A: its cost is unknown — `—` in the table and null in the JSON — and no number is shown for it
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The cost the tool stated wins

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The cost the tool stated wins
  actor A as Developer
  participant S as System
  Note over A,S: a valid claude run that stated a cost of 0.42 and a table that prices its model
  A->>S: the report is made
  S-->>A: its API-equivalent cost is 0.42
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Named for what it is

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Named for what it is
  actor A as Developer
  participant S as System
  Note over A,S: a harness run whose profiles declare token prices
  A->>S: the Developer runs `specgate harness report`
  S-->>A: the money from the tokens is labelled `API-equivalent cost`, and the exam's matrix names its cost column `API-equivalent cost`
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
  class SessionCall {
    <<interface>>
    +tool : string
    +target : string
    +wrote : string[]
  }
  class Session {
    <<interface>>
    +calls : SessionCall[]
    +mcpCalls : number
    +tokensIn : number
    +tokensOut : number
    +cacheRead : number
    +cacheWrite : number
    +cost : number | null
    +providerError : string | null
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
  class HarnessReportOptions {
    <<interface>>
    +projectDir : string
    +json : boolean
    +last : number | null
    +markFalseFailure : string | null
    +classify : string | null
    +gap : Gap | null
    +reason : string
    +capability : string | null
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
  MatrixRow --> "1" Cell : cells
  TaskTable --> "0..*" MatrixRow : rows
  Session --> "0..*" SessionCall : calls
  style ModelPrices fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ProfileRow fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CompatRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Cell fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style MatrixRow fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Session fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Task fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style RunOptions fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CompatCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `ModelPrices`, `ProfileRow`. Changed: `CompatRun` — added `+attempts : number`, `+promptChars : number`, `+cacheRead : number`, `+cacheWrite : number`, `+promptProfile : string`. Changed: `Cell` — added `+attempts : number | null`, `+promptChars : number | null`. Changed: `MatrixRow` — added `+tool : CompatTool`, `+version : string`, `+model : string`, `+profile : string`, `+cells : Record~CompatLevel, Cell~` — removed `+requirement : string`, `+title : string`, `+scenario : string`, `+group : string`, `+feature : string`, `+tests : string[]`, `+status : string`, `+source : 'spec' | 'change'`. Changed: `Session` — added `+cacheRead : number`, `+cacheWrite : number`. Changed: `Task` — added `+dir : string`, `+requirement : string | null`, `+verdicts : Verdict[]`, `+hidden : string`, `+code : string`, `+test : string`, `+scenarios : boolean`, `+acceptance` — removed `+fixture : string`, `+prompt : string`, `+check : string`, `+check_files : string[] | string`. Changed: `RunOptions` — added `+promptProfile : PromptProfile`. Changed: `CompatCommand` — `execute()` rewritten.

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
  class SessionCall {
    <<interface>>
    +tool : string
    +target : string
    +wrote : string[]
  }
  class Session {
    <<interface>>
    +calls : SessionCall[]
    +mcpCalls : number
    +tokensIn : number
    +tokensOut : number
    +cost : number | null
    +providerError : string | null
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
  class HarnessReportOptions {
    <<interface>>
    +projectDir : string
    +json : boolean
    +last : number | null
    +markFalseFailure : string | null
    +classify : string | null
    +gap : Gap | null
    +reason : string
    +capability : string | null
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
  TaskTable --> "0..*" MatrixRow : rows
  Session --> "0..*" SessionCall : calls
```

</details>

## REQ-870 — Two prompt profiles, guided and lean

- No screenshots: `specgate doctor` says how to have the runner keep them

### No profile chosen: the prompt as it was

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No profile chosen: the prompt as it was
  actor A as Developer
  participant S as System
  Note over A,S: a project whose `harness.config.yaml` names no `prompt_profile`
  A->>S: the harness builds the prompt for a requirement
  S-->>A: the prompt is the same, character for character, as with `prompt_profile: guided`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The lean prompt

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The lean prompt
  actor A as Developer
  participant S as System
  Note over A,S: a project with `prompt_profile: lean`, `prompt_precedents: true`, an accepted precedent, and an AGENTS.md whose Specgate block has a header, `#35;#35; Never` and `#35;#35; Project rules`
  A->>S: the harness builds the prompt for a requirement
  S-->>A: the prompt quotes the `#35;#35; Never` and `#35;#35; Project rules` sections and not the block's header, its Definition of done ends with the three hard rules in one line each, it has no precedent section, and it is shorter than the guided prompt
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A profile that does not exist

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A profile that does not exist
  actor A as Developer
  participant S as System
  Note over A,S: `prompt_profile: terse` in `harness.config.yaml`
  A->>S: the harness reads its configuration
  S-->>A: it refuses, saying that `prompt_profile` is `guided` or `lean`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The preview names the profile

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The preview names the profile
  actor A as Developer
  participant S as System
  Note over A,S: a project with `prompt_profile: lean`
  A->>S: the Developer runs `specgate harness prompt REQ-001`
  S-->>A: the output says `Prompt` and `lean` before the prompt
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class GenerateAgentPromptUseCase {
    -configRepo : IHarnessConfigRepository
    +GenerateAgentPromptUseCase(configRepo : IHarnessConfigRepository)
    -otherScenarios(req : PromptRequirement, projectDir : string, own : string | null)
  }
  class PromptRequirement {
    <<interface>>
    +requirement : string
    +scenarioId : string
    +scenario_id : string
    +category : string
    +featureFile : string
    +feature_file : string
    +testArtifact : string
    +test_artifact : string
    +technicalArtifact : string
    +technical_artifact : string
    +status : string
  }
  class PromptOptions {
    <<interface>>
    +profile : PromptProfile
    +testCmd : string
    +e2eDir : string
    +promptPrefix : string
    +hint : string
    +previousFailure : string
    +reviewFindings : string
    +attempt : number
    +maxAttempts : number
    +featureContent : string | null
    +aiRulesContent : string | null
    +rulesFile : string
    +stageRules : string[]
    +decisionRights : string | null
    +withPrecedents : boolean
    +precedent
    +requirementText : string
    +otherScenarios : Array~
  }
  class AgentPrompt {
    -section(title : string, body : string)$ string
  }
  class HarnessSettings {
    <<interface>>
    +agent : string
    +agentProfile : string
    +quality : QualityConfig
    +testCmd : string
    +testCmdAffected : string
    +fullOn : string[]
    +gateParallel : boolean
    +archCmd : string
    +bddCmd : string
    +draftProfile : string
    +archSarif : string
    +setupCmd : string
    +maxAttempts : number
    +concurrency : number
    +promptPrefix : string
    +push : boolean
    +remote : string
    +prCmd : string
    +attemptProfiles : string[]
    +reviewProfile : string
    +lanes : Array~'tester' | 'implementer'~
    +maxCostUsd : number
    +maxRunCostUsd : number
    +maxTokens : number
    +requireKnownCost : boolean
    +timeouts : Partial~Record~TimeoutKind, number~~
    +agentEnv : string[]
    +sandbox : SandboxConfig
    +dependencyCache : boolean
    +adversaryProfile : string
    +promptPrecedents : boolean
    +promptProfile : PromptProfile
    +profileAgents : Record~string, string~
    +protectedPaths : string[]
    +allowPaths : string[]
    +messageReport : string
    +e2eDir : string
    +appUrl : string
    +drift : 'report' | 'gate' | 'off'
    +costPerRunHint : Record~string, number~
    +profileRules : Array~
  }
  class HarnessConfig {
    +FILENAME$
    +DEFAULT_SETTINGS : HarnessSettings$
    +settings : HarnessSettings
    +HarnessConfig(settings : HarnessSettings)
    +merge(fileConfig : Partial~HarnessSettings~| null, cliArgs : Partial~HarnessSettings~)$ HarnessConfig
  }
  class HarnessProfile {
    <<interface>>
    +agent : unknown
    +match : unknown
    +cost_per_run_hint : unknown
    +advisory : unknown
    +price_per_input_token : unknown
    +price_per_output_token : unknown
    +price_per_cache_read_token : unknown
    +price_per_cache_write_token : unknown
  }
  class ResumeAt {
    <<interface>>
    +attempt : number
    +previousFailure : string
  }
  class AttemptContext {
    <<interface>>
    +worktreeDir : string
    +resumeAt : ResumeAt | null
    +matchedProfile : string | null
  }
  class AttemptEnv {
    <<interface>>
    +req : HarnessRequirement
    +ctx : AttemptContext
    +eventsFile : string
    +controlsBefore : ControlRecord
  }
  class RequirementState {
    <<interface>>
    +previousFailure : string
    +reviewFindings : string
    +budget : AttemptBudget
    +costUnknownSaid : boolean
    +retriedEmpty : boolean
  }
  class AttemptTally {
    <<interface>>
    +attempt : number
    +agentMs : number
    +profilesUsed : string[]
    +usageUsed : StepUsage[]
  }
  class AgentRun {
    <<interface>>
    +role : string
    +status : number | null
    +output : string
    +timedOut : boolean
    +used : StepUsage | null
    +keepToLane : ()
  }
  class AskedQuestion {
    <<interface>>
    +text : string
    +id : string
    +change : string
    +file : string
  }
  class PlanDocument {
    <<interface>>
    +requirements : HarnessRequirement[]
    +next_steps : Array~
  }
  class KeySpec {
    <<interface>>
    +key : string
    +description : string
    +values : string[] | null
    +pattern : string | null
    +default : Value | null
    +file : string
    +kind : 'string' | 'number' | 'boolean' | 'names'
    +check : (value: string, projectDir: string)
  }
  HarnessConfig --> "1" HarnessSettings : settings
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" AttemptContext : ctx
  GenerateAgentPromptUseCase ..> PromptRequirement
  style PromptOptions fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style HarnessSettings fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style HarnessConfig fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style AgentRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `PromptOptions` — added `+profile : PromptProfile`, `+testCmd : string`. Changed: `HarnessSettings` — added `+promptProfile : PromptProfile`. Changed: `HarnessConfig` — `merge()` rewritten. Changed: `AgentRun` — added `+role : string`, `+status : number | null`, `+output : string`, `+used : StepUsage | null`, `+keepToLane : ()` — removed `+code : number | null`, `+stdout : string`, `+stderr : string`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class GenerateAgentPromptUseCase {
    -configRepo : IHarnessConfigRepository
    +GenerateAgentPromptUseCase(configRepo : IHarnessConfigRepository)
    -otherScenarios(req : PromptRequirement, projectDir : string, own : string | null)
  }
  class PromptRequirement {
    <<interface>>
    +requirement : string
    +scenarioId : string
    +scenario_id : string
    +category : string
    +featureFile : string
    +feature_file : string
    +testArtifact : string
    +test_artifact : string
    +technicalArtifact : string
    +technical_artifact : string
    +status : string
  }
  class PromptOptions {
    <<interface>>
    +e2eDir : string
    +promptPrefix : string
    +hint : string
    +previousFailure : string
    +reviewFindings : string
    +attempt : number
    +maxAttempts : number
    +featureContent : string | null
    +aiRulesContent : string | null
    +rulesFile : string
    +stageRules : string[]
    +decisionRights : string | null
    +withPrecedents : boolean
    +precedent
    +requirementText : string
    +otherScenarios : Array~
  }
  class AgentPrompt {
    -section(title : string, body : string)$ string
  }
  class HarnessSettings {
    <<interface>>
    +agent : string
    +agentProfile : string
    +quality : QualityConfig
    +testCmd : string
    +testCmdAffected : string
    +fullOn : string[]
    +gateParallel : boolean
    +archCmd : string
    +bddCmd : string
    +draftProfile : string
    +archSarif : string
    +setupCmd : string
    +maxAttempts : number
    +concurrency : number
    +promptPrefix : string
    +push : boolean
    +remote : string
    +prCmd : string
    +attemptProfiles : string[]
    +reviewProfile : string
    +lanes : Array~'tester' | 'implementer'~
    +maxCostUsd : number
    +maxRunCostUsd : number
    +maxTokens : number
    +requireKnownCost : boolean
    +timeouts : Partial~Record~TimeoutKind, number~~
    +agentEnv : string[]
    +sandbox : SandboxConfig
    +dependencyCache : boolean
    +adversaryProfile : string
    +promptPrecedents : boolean
    +profileAgents : Record~string, string~
    +protectedPaths : string[]
    +allowPaths : string[]
    +messageReport : string
    +e2eDir : string
    +appUrl : string
    +drift : 'report' | 'gate' | 'off'
    +costPerRunHint : Record~string, number~
    +profileRules : Array~
  }
  class HarnessConfig {
    +FILENAME$
    +DEFAULT_SETTINGS : HarnessSettings$
    +settings : HarnessSettings
    +HarnessConfig(settings : HarnessSettings)
    +merge(fileConfig : Partial~HarnessSettings~| null, cliArgs : Partial~HarnessSettings~)$ HarnessConfig
  }
  class HarnessProfile {
    <<interface>>
    +agent : unknown
    +match : unknown
    +cost_per_run_hint : unknown
    +advisory : unknown
    +price_per_input_token : unknown
    +price_per_output_token : unknown
    +price_per_cache_read_token : unknown
    +price_per_cache_write_token : unknown
  }
  class ResumeAt {
    <<interface>>
    +attempt : number
    +previousFailure : string
  }
  class AttemptContext {
    <<interface>>
    +worktreeDir : string
    +resumeAt : ResumeAt | null
    +matchedProfile : string | null
  }
  class AttemptEnv {
    <<interface>>
    +req : HarnessRequirement
    +ctx : AttemptContext
    +eventsFile : string
    +controlsBefore : ControlRecord
  }
  class RequirementState {
    <<interface>>
    +previousFailure : string
    +reviewFindings : string
    +budget : AttemptBudget
    +costUnknownSaid : boolean
    +retriedEmpty : boolean
  }
  class AttemptTally {
    <<interface>>
    +attempt : number
    +agentMs : number
    +profilesUsed : string[]
    +usageUsed : StepUsage[]
  }
  class AgentRun {
    <<interface>>
    +code : number | null
    +stdout : string
    +stderr : string
    +timedOut : boolean
  }
  class AskedQuestion {
    <<interface>>
    +text : string
    +id : string
    +change : string
    +file : string
  }
  class PlanDocument {
    <<interface>>
    +requirements : HarnessRequirement[]
    +next_steps : Array~
  }
  class KeySpec {
    <<interface>>
    +key : string
    +description : string
    +values : string[] | null
    +pattern : string | null
    +default : Value | null
    +file : string
    +kind : 'string' | 'number' | 'boolean' | 'names'
    +check : (value: string, projectDir: string)
  }
  HarnessConfig --> "1" HarnessSettings : settings
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" AttemptContext : ctx
  GenerateAgentPromptUseCase ..> PromptRequirement
```

</details>
