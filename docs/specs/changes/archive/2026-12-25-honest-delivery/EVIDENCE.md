# Evidence — honest-delivery

> Written by `specgate evidence honest-delivery` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-977 — A requirement is delivered when each of its scenarios is proved

- No before: `specgate evidence before REQ-977`
- No screenshots: `specgate doctor` says how to have the runner keep them

### One case without a test

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title One case without a test
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 with SCN-031a and SCN-031b, and one test, which names SCN-031a
  A->>S: the Developer runs `specgate apply REQ-031`
  S-->>A: apply refuses with `apply_scenario_not_proved` naming SCN-031b, and REQ-031 is not Implemented
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The test names only the requirement

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The test names only the requirement
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 with SCN-031a and SCN-031b, and one test, which names REQ-031 and neither scenario
  A->>S: the Developer runs `specgate apply REQ-031`
  S-->>A: apply refuses with `apply_scenario_not_proved` naming SCN-031a and SCN-031b
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Each case in its own test file

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Each case in its own test file
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 with SCN-031a named in one test file and SCN-031b in another
  A->>S: the Developer runs `specgate apply REQ-031`
  S-->>A: REQ-031 is Implemented, and `specgate check` reports no `scenario_not_covered` for it
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A single case

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A single case
  actor A as Developer
  participant S as System
  Note over A,S: REQ-032 with the one scenario SCN-032a, and a test that names REQ-032 only
  A->>S: the Developer runs `specgate apply REQ-032`
  S-->>A: apply refuses with `apply_scenario_not_proved` naming SCN-032a, and delivers once the test names it
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Delivered by hand on a branch

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Delivered by hand on a branch
  actor A as Developer
  participant S as System
  Note over A,S: a branch that writes REQ-031 as Implemented in the specification while no test names SCN-031b
  A->>S: CI runs `specgate check --base main`
  S-->>A: the gate fails naming SCN-031b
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
  class UnprovedScenario {
    <<interface>>
    +id : string
    +title : string
    +feature : string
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
  class ValidateSpecsCommand {
    -io : AgentIo | null
    -notes : Diagnostic[]
    -reportedOnly
    -failsOnTemplateObligations
    -policyNote
    -waivers : readonly Waiver[]
    +return
    -checkStateMachines(targetDir : string, traceContent : string)
    -checkApprovedRequirements(targetDir : string, ids : string[])
    -agent() AgentIo
    -logInfo(msg : string)
    -logError(msg : string)
    -usage()
    -logFix(lines : string | string[])
    -failOnOldFormat(targetDir : string)
    -warnUnreadTraces(targetDir : string)
    -logWarn(msg : string)
    -checkUseCases(targetDir : string, traceContent : string)
    -judge(rule : Rule, findings : readonly Diagnostic[]) Diagnostic[]
    -checkUsageSignal(targetDir : string, traceContent : string, delivering : string, policy : GatePolicy)
    +if()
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
  class UnprovedCases {
    <<interface>>
    +scenarios : UnprovedScenario[]
    +excusedBy : string | null
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CheckCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  ValidateSpecsCommand --> "0..*" Waiver : waivers
  AgentDocument --> "0..*" Diagnostic : status
  GatePolicy --> "1" GateBranch : branch
  GatePolicy --> "0..*" Waiver : waivers
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  GatePolicy --> "1" ApprovalPolicy : approval
  UnprovedCases --> "0..*" UnprovedScenario : scenarios
  CheckCommand ..> AgentIo
  ValidateSpecsCommand ..> GatePolicy
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style UnprovedScenario fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style UnprovedCases fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style ValidateSpecsCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `UnprovedScenario`, `UnprovedCases`. Changed: `CheckCommand` — `execute()` rewritten. Changed: `ValidateSpecsCommand` — `failOnOldFormat()` rewritten.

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
  class ValidateSpecsCommand {
    -io : AgentIo | null
    -notes : Diagnostic[]
    -reportedOnly
    -failsOnTemplateObligations
    -policyNote
    -waivers : readonly Waiver[]
    +return
    -checkStateMachines(targetDir : string, traceContent : string)
    -checkApprovedRequirements(targetDir : string, ids : string[])
    -agent() AgentIo
    -logInfo(msg : string)
    -logError(msg : string)
    -usage()
    -logFix(lines : string | string[])
    -failOnOldFormat(targetDir : string)
    -warnUnreadTraces(targetDir : string)
    -logWarn(msg : string)
    -checkUseCases(targetDir : string, traceContent : string)
    -judge(rule : Rule, findings : readonly Diagnostic[]) Diagnostic[]
    -checkUsageSignal(targetDir : string, traceContent : string, delivering : string, policy : GatePolicy)
    +if()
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CheckCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  ValidateSpecsCommand --> "0..*" Waiver : waivers
  AgentDocument --> "0..*" Diagnostic : status
  GatePolicy --> "1" GateBranch : branch
  GatePolicy --> "0..*" Waiver : waivers
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  GatePolicy --> "1" ApprovalPolicy : approval
  CheckCommand ..> AgentIo
  ValidateSpecsCommand ..> GatePolicy
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>

## REQ-978 — A skipped test proves nothing

- No before: `specgate evidence before REQ-978`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The only test is skipped

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The only test is skipped
  actor A as Developer
  participant S as System
  Note over A,S: REQ-032 whose only test is `test.skip("REQ-032 …")`
  A->>S: the Developer runs `specgate apply REQ-032`
  S-->>A: apply refuses, naming the file and saying that the test is skipped
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A skipped test next to one that runs

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A skipped test next to one that runs
  actor A as Developer
  participant S as System
  Note over A,S: REQ-032 whose scenario SCN-032a is named by a test that runs and by another, skipped
  A->>S: the Developer runs `specgate apply REQ-032`
  S-->>A: REQ-032 is Implemented
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The test of a delivered requirement is skipped

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The test of a delivered requirement is skipped
  actor A as Developer
  participant S as System
  Note over A,S: a delivered REQ-032 whose only test is then marked skipped
  A->>S: CI runs `specgate check`
  S-->>A: the gate fails naming REQ-032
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
  class SourceFile {
    <<interface>>
    +path : string
    +source : string
  }
  class DerivationSources {
    <<interface>>
    +spec : string
    +features : ReadonlyArray~SourceFile~
    +tests : ReadonlyArray~SourceFile~
    +capabilities : ReadonlyArray~SourceFile~
    +code : ReadonlyArray~SourceFile~
    +links : 'strict'
  }
  class DerivedRequirement {
    <<interface>>
    +id : string
    +title : string
    +trace : Record~string, string~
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
  class UsageSignalPolicy {
    <<interface>>
    +required : 'true' | 'warn'
    +calls : readonly string[]
    +paths : readonly string[]
  }
  class ValidateSpecsCommand {
    -io : AgentIo | null
    -notes : Diagnostic[]
    -reportedOnly
    -failsOnTemplateObligations
    -policyNote
    -waivers : readonly Waiver[]
    +return
    -checkStateMachines(targetDir : string, traceContent : string)
    -checkApprovedRequirements(targetDir : string, ids : string[])
    -agent() AgentIo
    -logInfo(msg : string)
    -logError(msg : string)
    -usage()
    -logFix(lines : string | string[])
    -failOnOldFormat(targetDir : string)
    -warnUnreadTraces(targetDir : string)
    -logWarn(msg : string)
    -checkUseCases(targetDir : string, traceContent : string)
    -judge(rule : Rule, findings : readonly Diagnostic[]) Diagnostic[]
    -checkUsageSignal(targetDir : string, traceContent : string, delivering : string, policy : GatePolicy)
    +if()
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  DerivationSources --> "0..*" SourceFile : features
  DerivationSources --> "0..*" SourceFile : tests
  DerivationSources --> "0..*" SourceFile : capabilities
  DerivationSources --> "0..*" SourceFile : code
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  ValidateSpecsCommand --> "0..*" Waiver : waivers
  AgentDocument --> "0..*" Diagnostic : status
  GatePolicy --> "1" GateBranch : branch
  GatePolicy --> "0..*" Waiver : waivers
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  GatePolicy --> "1" ApprovalPolicy : approval
  ValidateSpecsCommand ..> GatePolicy
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style ValidateSpecsCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `ValidateSpecsCommand` — `failOnOldFormat()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class SourceFile {
    <<interface>>
    +path : string
    +source : string
  }
  class DerivationSources {
    <<interface>>
    +spec : string
    +features : ReadonlyArray~SourceFile~
    +tests : ReadonlyArray~SourceFile~
    +capabilities : ReadonlyArray~SourceFile~
    +code : ReadonlyArray~SourceFile~
    +links : 'strict'
  }
  class DerivedRequirement {
    <<interface>>
    +id : string
    +title : string
    +trace : Record~string, string~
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
  class UsageSignalPolicy {
    <<interface>>
    +required : 'true' | 'warn'
    +calls : readonly string[]
    +paths : readonly string[]
  }
  class ValidateSpecsCommand {
    -io : AgentIo | null
    -notes : Diagnostic[]
    -reportedOnly
    -failsOnTemplateObligations
    -policyNote
    -waivers : readonly Waiver[]
    +return
    -checkStateMachines(targetDir : string, traceContent : string)
    -checkApprovedRequirements(targetDir : string, ids : string[])
    -agent() AgentIo
    -logInfo(msg : string)
    -logError(msg : string)
    -usage()
    -logFix(lines : string | string[])
    -failOnOldFormat(targetDir : string)
    -warnUnreadTraces(targetDir : string)
    -logWarn(msg : string)
    -checkUseCases(targetDir : string, traceContent : string)
    -judge(rule : Rule, findings : readonly Diagnostic[]) Diagnostic[]
    -checkUsageSignal(targetDir : string, traceContent : string, delivering : string, policy : GatePolicy)
    +if()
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  DerivationSources --> "0..*" SourceFile : features
  DerivationSources --> "0..*" SourceFile : tests
  DerivationSources --> "0..*" SourceFile : capabilities
  DerivationSources --> "0..*" SourceFile : code
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  ValidateSpecsCommand --> "0..*" Waiver : waivers
  AgentDocument --> "0..*" Diagnostic : status
  GatePolicy --> "1" GateBranch : branch
  GatePolicy --> "0..*" Waiver : waivers
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  GatePolicy --> "1" ApprovalPolicy : approval
  ValidateSpecsCommand ..> GatePolicy
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>

## REQ-979 — A run in which no scenario ran is not a proof

- No before: `specgate evidence before REQ-979`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A command that ignores the scenarios

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A command that ignores the scenarios
  actor A as Developer
  participant S as System
  Note over A,S: a Maven project with no Cucumber, `bdd: required`, and `bdd_cmd: mvn test -Dcucumber.filter.tags="{tags}"`, which passes
  A->>S: the Developer runs `specgate apply REQ-031`
  S-->>A: apply refuses with `apply_no_scenario_ran`, and no evidence of a delivery is kept
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The runner found none

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The runner found none
  actor A as Developer
  participant S as System
  Note over A,S: a `bdd_cmd` that runs Cucumber, passes, and prints `0 scenarios`
  A->>S: the Developer runs `specgate apply REQ-031`
  S-->>A: apply refuses with `apply_no_scenario_ran`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The before could not run

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The before could not run
  actor A as Developer
  participant S as System
  Note over A,S: a `bdd_cmd` that fails before any scenario starts
  A->>S: the Developer runs `specgate evidence before REQ-031`
  S-->>A: `before/run.json` says that no scenario ran, and the command does not call it red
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
  class ScenarioRun {
    <<interface>>
    +command : string
    +exitCode : number
    +ms : number
    +output : string
    +startedAt : number
    +ran : 'ran' | 'none' | 'unknown'
  }
  class Attempt {
    <<interface>>
    +n : number
    +command : string
    +exitCode : number
    +at : string
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style ScenarioRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `CheckCommand` — `execute()` rewritten. Changed: `ScenarioRun` — added `+ran : 'ran' | 'none' | 'unknown'`.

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
  class ScenarioRun {
    <<interface>>
    +command : string
    +exitCode : number
    +ms : number
    +output : string
    +startedAt : number
  }
  class Attempt {
    <<interface>>
    +n : number
    +command : string
    +exitCode : number
    +at : string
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

## REQ-980 — Approving a change gives its scenarios their ids

- No before: `specgate evidence before REQ-980`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Scenarios with no id

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Scenarios with no id
  actor A as Developer
  participant S as System
  Note over A,S: a change whose REQ-031 has a scenario SCN-031a and another with only a title
  A->>S: a person runs `specgate change approve draft-orders`
  S-->>A: the second is SCN-031b in the delta and in REQ-031's feature file, and the change is approved
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Identity {
    <<interface>>
    +name : string
    +email : string
  }
  class ApprovalRecord {
    <<interface>>
    +layer : LayerId
    +by : Identity
    +role : string
    +hash : string
    +at : string
  }
  class LayerApproval {
    <<interface>>
    +layer : LayerId
    +owner : string
    +file : string
    +present : boolean
    +quorum : number
    +approvals : ApprovalRecord[]
    +stale : ApprovalRecord[]
    +approved : boolean
  }
  class SealRecord {
    <<interface>>
    +layer : typeof SEALS_LAYER
    +seals : Seals
    +by : Identity
    +at : string
  }
  class SealFinding {
    <<interface>>
    +requirement : string
    +what : 'changed' | 'added' | 'gone'
  }
  class ChangeApprovals {
    <<interface>>
    +change : string
    +schema : string
    +required : boolean
    +layers : LayerApproval[]
    +approved : boolean
    +approvedAt : string
    +recorded : boolean
  }
  ApprovalRecord --> "1" Identity : by
  LayerApproval --> "0..*" ApprovalRecord : approvals
  LayerApproval --> "0..*" ApprovalRecord : stale
  SealRecord --> "1" Identity : by
  ChangeApprovals --> "0..*" LayerApproval : layers
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Identity {
    <<interface>>
    +name : string
    +email : string
  }
  class ApprovalRecord {
    <<interface>>
    +layer : LayerId
    +by : Identity
    +role : string
    +hash : string
    +at : string
  }
  class LayerApproval {
    <<interface>>
    +layer : LayerId
    +owner : string
    +file : string
    +present : boolean
    +quorum : number
    +approvals : ApprovalRecord[]
    +stale : ApprovalRecord[]
    +approved : boolean
  }
  class SealRecord {
    <<interface>>
    +layer : typeof SEALS_LAYER
    +seals : Seals
    +by : Identity
    +at : string
  }
  class SealFinding {
    <<interface>>
    +requirement : string
    +what : 'changed' | 'added' | 'gone'
  }
  class ChangeApprovals {
    <<interface>>
    +change : string
    +schema : string
    +required : boolean
    +layers : LayerApproval[]
    +approved : boolean
    +approvedAt : string
    +recorded : boolean
  }
  ApprovalRecord --> "1" Identity : by
  LayerApproval --> "0..*" ApprovalRecord : approvals
  LayerApproval --> "0..*" ApprovalRecord : stale
  SealRecord --> "1" Identity : by
  ChangeApprovals --> "0..*" LayerApproval : layers
```

</details>

## REQ-981 — Approving what is approved says so

- No before: `specgate evidence before REQ-981`
- No screenshots: `specgate doctor` says how to have the runner keep them

### An agent asks for what a person already gave

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An agent asks for what a person already gave
  actor A as Agent
  participant S as System
  Note over A,S: a change a person approved, its text unchanged
  A->>S: an agent runs `specgate change approve draft-orders` with no terminal
  S-->>A: it answers that the change is already approved and exits 0, and approvals.json is unchanged
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The text changed since

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The text changed since
  actor A as Agent
  participant S as System
  Note over A,S: a change whose delta was edited after its approval
  A->>S: an agent runs `specgate change approve draft-orders` with no terminal
  S-->>A: it is refused with `approve_needs_person`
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
  class Identity {
    <<interface>>
    +name : string
    +email : string
  }
  class ApprovalRecord {
    <<interface>>
    +layer : LayerId
    +by : Identity
    +role : string
    +hash : string
    +at : string
  }
  class LayerApproval {
    <<interface>>
    +layer : LayerId
    +owner : string
    +file : string
    +present : boolean
    +quorum : number
    +approvals : ApprovalRecord[]
    +stale : ApprovalRecord[]
    +approved : boolean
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
  class SealRecord {
    <<interface>>
    +layer : typeof SEALS_LAYER
    +seals : Seals
    +by : Identity
    +at : string
  }
  class SealFinding {
    <<interface>>
    +requirement : string
    +what : 'changed' | 'added' | 'gone'
  }
  class ChangeApprovals {
    <<interface>>
    +change : string
    +schema : string
    +required : boolean
    +layers : LayerApproval[]
    +approved : boolean
    +approvedAt : string
    +recorded : boolean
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
  ApprovalRecord --> "1" Identity : by
  LayerApproval --> "0..*" ApprovalRecord : approvals
  LayerApproval --> "0..*" ApprovalRecord : stale
  SealRecord --> "1" Identity : by
  ChangeApprovals --> "0..*" LayerApproval : layers
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class Identity {
    <<interface>>
    +name : string
    +email : string
  }
  class ApprovalRecord {
    <<interface>>
    +layer : LayerId
    +by : Identity
    +role : string
    +hash : string
    +at : string
  }
  class LayerApproval {
    <<interface>>
    +layer : LayerId
    +owner : string
    +file : string
    +present : boolean
    +quorum : number
    +approvals : ApprovalRecord[]
    +stale : ApprovalRecord[]
    +approved : boolean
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
  class SealRecord {
    <<interface>>
    +layer : typeof SEALS_LAYER
    +seals : Seals
    +by : Identity
    +at : string
  }
  class SealFinding {
    <<interface>>
    +requirement : string
    +what : 'changed' | 'added' | 'gone'
  }
  class ChangeApprovals {
    <<interface>>
    +change : string
    +schema : string
    +required : boolean
    +layers : LayerApproval[]
    +approved : boolean
    +approvedAt : string
    +recorded : boolean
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
  ApprovalRecord --> "1" Identity : by
  LayerApproval --> "0..*" ApprovalRecord : approvals
  LayerApproval --> "0..*" ApprovalRecord : stale
  SealRecord --> "1" Identity : by
  ChangeApprovals --> "0..*" LayerApproval : layers
```

</details>

## REQ-663 — New, adopted and migrated projects run their scenarios

- No before: `specgate evidence before REQ-663`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A new project with no runner

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A new project with no runner
  actor A as Developer
  participant S as System
  Note over A,S: a Node project with no `test:bdd` script and no Playwright or Cucumber
  A->>S: the Developer runs `specgate init`
  S-->>A: gate.yaml does not say `bdd: required`, `specgate check` warns `bdd_not_set_up` with `specgate migrate bdd`, and `specgate apply` delivers a requirement whose test passes
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A new project with its own test:bdd script

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A new project with its own test:bdd script
  actor A as Developer
  participant S as System
  Note over A,S: a Node project whose package.json has the script `test:bdd`
  A->>S: the Developer runs `specgate init`
  S-->>A: gate.yaml says `bdd: required` and harness.config.yaml's `bdd_cmd` is `npm run test:bdd --silent -- --grep "{tags}"`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A project with its own test:bdd script

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A project with its own test:bdd script
  actor A as Developer
  participant S as System
  Note over A,S: a project whose package.json has the script `test:bdd`
  A->>S: the Developer runs `specgate migrate bdd`
  S-->>A: harness.config.yaml's `bdd_cmd` is `npm run test:bdd --silent -- --grep "{tags}"`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A web project migrated

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A web project migrated
  actor A as Developer
  participant S as System
  Note over A,S: a project with `apps/web/package.json` depending on `@playwright/test` and no `bdd` in its gate.yaml
  A->>S: the Developer runs `specgate migrate bdd`
  S-->>A: gate.yaml says `bdd: required` and harness.config.yaml's `bdd_cmd` is `npx bddgen && npx playwright test --grep "{tags}"`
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
  class UsageSignalPolicy {
    <<interface>>
    +required : 'true' | 'warn'
    +calls : readonly string[]
    +paths : readonly string[]
  }
  class AdoptOptions {
    <<interface>>
    +projectDir : string
    +dryRun : boolean
    +monorepo : boolean
    +noCapabilities : boolean
    +noAgents : boolean
    +scope : string
    +yes : boolean
    +vars : Record~string, string~
  }
  class AdoptProjectCommand {
    +execute()
  }
  class MigrateCommand {
    +execute()
  }
  class HarnessInitOptions {
    <<interface>>
    +projectDir : string
    +testCmd : string | null
    +force : boolean
    +stdout : boolean
    +mergeDrivers : boolean
    +json : boolean
  }
  class InitCommand {
    +execute()
  }
  class MergeDriver {
    <<interface>>
    +name : string
    +pattern : string
    +command : string
    +title : string
    +comment : string
    +healthy : string
  }
  class ChangeFeature {
    <<interface>>
    +requirement : string
    +file : string
    +contents : string
    +scenarios : string[]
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- AdoptProjectCommand
  BaseCommand <|-- MigrateCommand
  BaseCommand <|-- InitCommand
  ICommand <|.. BaseCommand
  GatePolicy --> "1" GateBranch : branch
  GatePolicy --> "0..*" Waiver : waivers
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  GatePolicy --> "1" ApprovalPolicy : approval
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class UsageSignalPolicy {
    <<interface>>
    +required : 'true' | 'warn'
    +calls : readonly string[]
    +paths : readonly string[]
  }
  class AdoptOptions {
    <<interface>>
    +projectDir : string
    +dryRun : boolean
    +monorepo : boolean
    +noCapabilities : boolean
    +noAgents : boolean
    +scope : string
    +yes : boolean
    +vars : Record~string, string~
  }
  class AdoptProjectCommand {
    +execute()
  }
  class MigrateCommand {
    +execute()
  }
  class HarnessInitOptions {
    <<interface>>
    +projectDir : string
    +testCmd : string | null
    +force : boolean
    +stdout : boolean
    +mergeDrivers : boolean
    +json : boolean
  }
  class InitCommand {
    +execute()
  }
  class MergeDriver {
    <<interface>>
    +name : string
    +pattern : string
    +command : string
    +title : string
    +comment : string
    +healthy : string
  }
  class ChangeFeature {
    <<interface>>
    +requirement : string
    +file : string
    +contents : string
    +scenarios : string[]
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- AdoptProjectCommand
  BaseCommand <|-- MigrateCommand
  BaseCommand <|-- InitCommand
  ICommand <|.. BaseCommand
  GatePolicy --> "1" GateBranch : branch
  GatePolicy --> "0..*" Waiver : waivers
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  GatePolicy --> "1" ApprovalPolicy : approval
```

</details>
