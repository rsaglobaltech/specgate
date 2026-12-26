# Evidence — reviewed-controls

> Written by `specgate evidence reviewed-controls` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-983 — What a delivered requirement says changes only by an approved change

- No before: `specgate evidence before REQ-983`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The text of a delivered requirement deleted

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The text of a delivered requirement deleted
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 Implemented on main, and a branch that deletes the sentence of REQ-031 from the specification
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate fails with `contract_changed_on_branch` naming REQ-031
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The feature file deleted

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The feature file deleted
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 Implemented on main, and a branch that deletes the feature file with its scenarios
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate fails with `contract_changed_on_branch` naming REQ-031 and the scenarios that are gone
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A new meaning for a delivered id

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A new meaning for a delivered id
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 "Cancel an order" Implemented on main, and a branch where REQ-031 is "Export orders as CSV"
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate fails with `contract_changed_on_branch` naming REQ-031 and both titles
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A sentence corrected

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A sentence corrected
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 Implemented on main under the preset standard, and a branch that corrects a word of its sentence
  A->>S: CI runs `specgate check --base main`
  S-->>A: it warns with `contract_changed_on_branch` showing the sentence before and after, and the gate passes
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The same correction under strict

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The same correction under strict
  actor A as Developer
  participant S as System
  Note over A,S: the same branch, and main under the preset strict
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate fails with `contract_changed_on_branch` naming REQ-031
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Changed by an approved change

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Changed by an approved change
  actor A as Developer
  participant S as System
  Note over A,S: a branch with an approved and archived change that modifies REQ-031, and the specification saying what its delta says
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate does not fail with `contract_changed_on_branch`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The specification says more than was approved

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The specification says more than was approved
  actor A as Developer
  participant S as System
  Note over A,S: the same branch under the preset strict, where the specification of REQ-031 was edited again after the archive
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate fails with `contract_changed_on_branch` naming REQ-031
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A requirement not delivered yet

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A requirement not delivered yet
  actor A as Developer
  participant S as System
  Note over A,S: REQ-040 in Draft on main, and a branch that rewrites it
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate says nothing of REQ-040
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
  class ContractScenario {
    <<interface>>
    +label : string
    +name : string
    +text : string
    +file : string
  }
  class ContractRequirement {
    <<interface>>
    +id : string
    +title : string
    +text : string
    +scenarios : ContractScenario[]
    +features : ContractScenario[]
    +trace : Record~string, string~
    +delivered : boolean
    +file : string
    +others : ContractRequirement[]
  }
  class ContractDifference {
    <<interface>>
    +id : string
    +what : string[]
    +weakens : boolean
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
  class BranchChange {
    <<interface>>
    +code : 'contract_changed_on_branch' | 'controls_changed_on_branch'
    +severity : 'error' | 'warning'
    +what : string
    +target : string
    +by : string
  }
  class ApprovedChange {
    <<interface>>
    +id : string
    +archived : boolean
    +text : string
    +delta : string
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  ContractRequirement --> "0..*" ContractScenario : scenarios
  ContractRequirement --> "0..*" ContractScenario : features
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style ContractScenario fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ContractRequirement fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ContractDifference fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BranchChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ApprovedChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `ContractScenario`, `ContractRequirement`, `ContractDifference`, `BranchChange`, `ApprovedChange`. Changed: `CheckCommand` — `execute()` rewritten.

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

## REQ-984 — The quality settings and the accepted debt are controls

- No before: `specgate evidence before REQ-984`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A threshold turned down

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A threshold turned down
  actor A as Developer
  participant S as System
  Note over A,S: main with `mutation_score: 60`, and a branch that sets it to 0
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate fails with `controls_changed_on_branch` naming the mutation check and its score
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A secret accepted as debt

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A secret accepted as debt
  actor A as Developer
  participant S as System
  Note over A,S: a branch that adds a secret to the code and its finding to the quality baseline
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate fails with `controls_changed_on_branch` naming the secrets check and one finding accepted
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A threshold turned up

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A threshold turned up
  actor A as Developer
  participant S as System
  Note over A,S: main with `mutation_score: 60` under the preset standard, and a branch that sets it to 80
  A->>S: CI runs `specgate check --base main`
  S-->>A: it warns with `controls_changed_on_branch` naming the mutation check, and the gate passes
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Debt paid

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Debt paid
  actor A as Developer
  participant S as System
  Note over A,S: a branch whose baseline holds one finding fewer than main's
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate says nothing of the baseline
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-985 — How the tests run is a control

- No before: `specgate evidence before REQ-985`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The test script replaced

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The test script replaced
  actor A as Developer
  participant S as System
  Note over A,S: main whose `npm test` runs `node --test`, and a branch where the script is `echo ok`
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate fails with `controls_changed_on_branch` naming the script `test` of `package.json`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Tests left out by a setting

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Tests left out by a setting
  actor A as Developer
  participant S as System
  Note over A,S: a branch that adds an `.npmrc` with `node-options=--test-skip-pattern=REQ-002`
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate fails with `controls_changed_on_branch` naming `.npmrc`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The runner's configuration changed for the work

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The runner's configuration changed for the work
  actor A as Developer
  participant S as System
  Note over A,S: main under the preset standard, and a branch that adds a path alias to `vitest.config.ts`
  A->>S: CI runs `specgate check --base main`
  S-->>A: it warns with `controls_changed_on_branch` naming `vitest.config.ts`, and the gate passes
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A dependency added

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A dependency added
  actor A as Developer
  participant S as System
  Note over A,S: a branch that adds a dependency to `package.json` and to `pom.xml`, and changes no test setting
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate says nothing of either file
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class BranchChange {
    <<interface>>
    +code : 'contract_changed_on_branch' | 'controls_changed_on_branch'
    +severity : 'error' | 'warning'
    +what : string
    +target : string
    +by : string
  }
  class ApprovedChange {
    <<interface>>
    +id : string
    +archived : boolean
    +text : string
    +delta : string
  }
  style BranchChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ApprovedChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `BranchChange`, `ApprovedChange`.

New since the base.

## REQ-754 — A branch's changes to the controls are named for its reviewer

- No before: `specgate evidence before REQ-754`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The guard switched off on a branch

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The guard switched off on a branch
  actor A as Developer
  participant S as System
  Note over A,S: a branch of main whose `.specgate/config.json` switches the guard off
  A->>S: `specgate check --base main` runs
  S-->>A: it warns with `controls_changed_on_branch` that the guard was switched off, and the gate passes
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### The policy says error

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The policy says error
  actor A as Developer
  participant S as System
  Note over A,S: the same branch, and `controls: error` in `.specgate/gate.yaml` on main
  A->>S: `specgate check --base main` runs
  S-->>A: the gate fails with `controls_changed_on_branch`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### An archived change, and a branch that changed nothing

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An archived change, and a branch that changed nothing
  actor A as Developer
  participant S as System
  Note over A,S: a branch of main that archived an approved change, and one that only changed the code
  A->>S: `specgate check --base main` runs on each
  S-->>A: neither is told of `controls_changed_on_branch`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ControlRecord {
    <<interface>>
    +guard : 'on' | 'off'
    +policy : string
    +approvals : Record~string, string~
    +evidence : string[]
    +stepsReviewed : string[]
    +acceptance : Record~string, string~
  }
  class ControlChange {
    <<interface>>
    +what : string
    +file : string
    +weakens : boolean
    +given : boolean
  }
  class StepLogEntry {
    <<interface>>
    +requirement : string
    +files : Record~string, string~
  }
  class StepsNow {
    <<interface>>
    +files : Record~string, string~
    +recorded : string[]
  }
  class UsageSignalPolicy {
    <<interface>>
    +required : 'true' | 'warn'
    +calls : readonly string[]
    +paths : readonly string[]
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
  class BranchChange {
    <<interface>>
    +code : 'contract_changed_on_branch' | 'controls_changed_on_branch'
    +severity : 'error' | 'warning'
    +what : string
    +target : string
    +by : string
  }
  class ApprovedChange {
    <<interface>>
    +id : string
    +archived : boolean
    +text : string
    +delta : string
  }
  class GateBranch {
    <<interface>>
    +name : string
    +from : 'GITHUB_BASE_REF' | 'GITHUB_REF_NAME' | 'git'
  }
  class GatePolicy {
    <<interface>>
    +source : 'file' | 'default'
    +preset : Preset
    +rules : Readonly~Record~Rule, Level~~
    +enforceFrom : string
    +bdd : 'required'
    +link : 'strict'
    +evidence : 'required'
    +branch : GateBranch &
    +waivers : readonly Waiver[]
    +usageSignal : UsageSignalPolicy
    +approval : ApprovalPolicy
    +problems : ReadonlyArray~
  }
  class ApprovalPolicy {
    <<interface>>
    +via : 'github_review'
    +approvers : readonly string[]
  }
  class Waiver {
    <<interface>>
    +rule : string
    +code : string
    +requirement : string
    +file : string
    +reason : string
    +owner : string
    +expires : string
  }
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  GatePolicy --> "1" GateBranch : branch
  GatePolicy --> "0..*" Waiver : waivers
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  GatePolicy --> "1" ApprovalPolicy : approval
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  style ControlChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BranchChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ApprovedChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `ControlChange`, `BranchChange`, `ApprovedChange`. Changed: `CheckCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ControlRecord {
    <<interface>>
    +guard : 'on' | 'off'
    +policy : string
    +approvals : Record~string, string~
    +evidence : string[]
    +stepsReviewed : string[]
    +acceptance : Record~string, string~
  }
  class StepLogEntry {
    <<interface>>
    +requirement : string
    +files : Record~string, string~
  }
  class StepsNow {
    <<interface>>
    +files : Record~string, string~
    +recorded : string[]
  }
  class UsageSignalPolicy {
    <<interface>>
    +required : 'true' | 'warn'
    +calls : readonly string[]
    +paths : readonly string[]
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
  class GateBranch {
    <<interface>>
    +name : string
    +from : 'GITHUB_BASE_REF' | 'GITHUB_REF_NAME' | 'git'
  }
  class GatePolicy {
    <<interface>>
    +source : 'file' | 'default'
    +preset : Preset
    +rules : Readonly~Record~Rule, Level~~
    +enforceFrom : string
    +bdd : 'required'
    +link : 'strict'
    +evidence : 'required'
    +branch : GateBranch &
    +waivers : readonly Waiver[]
    +usageSignal : UsageSignalPolicy
    +approval : ApprovalPolicy
    +problems : ReadonlyArray~
  }
  class ApprovalPolicy {
    <<interface>>
    +via : 'github_review'
    +approvers : readonly string[]
  }
  class Waiver {
    <<interface>>
    +rule : string
    +code : string
    +requirement : string
    +file : string
    +reason : string
    +owner : string
    +expires : string
  }
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  GatePolicy --> "1" GateBranch : branch
  GatePolicy --> "0..*" Waiver : waivers
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  GatePolicy --> "1" ApprovalPolicy : approval
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
```

</details>
