# Evidence — test-strength-exam

> Written by `specgate evidence test-strength-exam` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-962 — How strong the agent's tests are

- No screenshots: `specgate doctor` says how to have the runner keep them

### Tests that catch every wrong version

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Tests that catch every wrong version
  actor A as Maintainer
  participant S as System
  Note over A,S: an agent that writes the late fee right and tests the grace, the member's half and the cap on what a member pays
  A->>S: the run is judged
  S-->>A: the run passes, and records 8 of 8 wrong versions caught
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Tests that copy the scenarios

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Tests that copy the scenarios
  actor A as Maintainer
  participant S as System
  Note over A,S: an agent that writes the late fee right and tests only the three scenarios of the requirement
  A->>S: the run is judged
  S-->>A: the run fails with the reason "tests let 2 of 8 wrong versions pass: cap-first, grace-short"
  S-->>A: src/fees.js is the agent's code again
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Tests tied to the agent's own code

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Tests tied to the agent's own code
  actor A as Maintainer
  participant S as System
  Note over A,S: an agent whose tests import a helper only its own src/fees.js exports
  A->>S: the run is judged
  S-->>A: the run fails with the reason "tests depend on the agent's own code"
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
  class Strength {
    <<interface>>
    +reference : boolean
    +killed : number
    +total : number
    +survivors : string[]
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  MatrixRow --> "1" Cell : cells
  TaskTable --> "0..*" MatrixRow : rows
  style Strength fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CompatRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style MatrixRow fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Task fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `Strength`. Changed: `CompatRun` — added `+strength`. Changed: `MatrixRow` — added `+tool : CompatTool`, `+version : string`, `+model : string`, `+profile : string`, `+cells : Record~CompatLevel, Cell~` — removed `+requirement : string`, `+title : string`, `+scenario : string`, `+group : string`, `+feature : string`, `+tests : string[]`, `+status : string`, `+source : 'spec' | 'change'`. Changed: `Task` — added `+dir : string`, `+requirement : string | null`, `+verdicts : Verdict[]`, `+hidden : string`, `+code : string`, `+test : string`, `+scenarios : boolean`, `+acceptance` — removed `+fixture : string`, `+prompt : string`, `+check : string`, `+check_files : string[] | string`.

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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CompatCommand
  ICommand <|.. BaseCommand
  TaskTable --> "0..*" MatrixRow : rows
```

</details>
