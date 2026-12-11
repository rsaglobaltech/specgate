# Evidence — usage-signal

> Written by `specgate evidence usage-signal` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-885 — The gate policy reads `usage_signal`

- No screenshots: `specgate doctor` says how to have the runner keep them

### Off unless written

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Off unless written
  actor A as Developer
  participant S as System
  Note over A,S: a project with `.specgate/gate.yaml` saying `preset: strict` and no `usage_signal:`, and a delivered scenario no call names
  A->>S: `specgate validate . --strict --json` runs
  S-->>A: it passes, and no finding has a code starting with `usage_signal`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A value the policy does not know

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A value the policy does not know
  actor A as Developer
  participant S as System
  Note over A,S: `.specgate/gate.yaml` with `usage_signal:` whose `required:` is `maybe` and that has no `calls:`
  A->>S: the policy is read
  S-->>A: it has the problems "usage_signal.required `maybe` is not true or warn" and "usage_signal.calls is not a list of calls", each with its fix
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class UsageSignalPolicy {
    <<interface>>
    +required : 'true' | 'warn'
    +calls : readonly string[]
    +paths : readonly string[]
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
    +usageSignal : UsageSignalPolicy
    +problems : ReadonlyArray~
  }
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  style UsageSignalPolicy fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style GatePolicy fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `UsageSignalPolicy`. Changed: `GatePolicy` — added `+usageSignal : UsageSignalPolicy`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class GatePolicy {
    <<interface>>
    +source : 'file' | 'default'
    +preset : Preset
    +rules : Readonly~Record~Rule, Level~~
    +enforceFrom : string
    +bdd : 'required'
    +link : 'strict'
    +evidence : 'required'
    +problems : ReadonlyArray~
  }
```

</details>

## REQ-886 — A delivered scenario's usage signal is found by its id

- No screenshots: `specgate doctor` says how to have the runner keep them

### The scenario's own call

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The scenario's own call
  actor A as Developer
  participant S as System
  Note over A,S: `usage_signal:` with `calls: ["analytics.track("]` and `paths: ["src/**"]`, delivered SCN-001a, and `src/checkout.js` whose line 3 is `analytics.track("SCN-001a", { plan })#59;`
  A->>S: `specgate validate . --strict --json` runs
  S-->>A: it passes with `usage_signal_found` for SCN-001a, file `src/checkout.js`, line 3
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A call in a test file does not count

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A call in a test file does not count
  actor A as Developer
  participant S as System
  Note over A,S: the same policy, delivered SCN-001a, and `analytics.track("SCN-001a")` only in `src/checkout.test.js`
  A->>S: `specgate validate . --strict --json` runs
  S-->>A: SCN-001a has no usage signal
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The requirement's id covers its scenarios, shared

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The requirement's id covers its scenarios, shared
  actor A as Developer
  participant S as System
  Note over A,S: the same policy, delivered SCN-001a and SCN-001b of REQ-001, and `src/checkout.js` with `analytics.track("checkout", { req: "REQ-001" })` on line 5
  A->>S: `specgate validate . --strict --json` runs
  S-->>A: both scenarios have `usage_signal_shared` at `src/checkout.js` line 5, each saying it shares REQ-001's signal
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
  class UsageSignalPolicy {
    <<interface>>
    +required : 'true' | 'warn'
    +calls : readonly string[]
    +paths : readonly string[]
  }
  class UsageScenario {
    <<interface>>
    +requirement : string
    +scenario : string | null
    +feature : string
    +line : number
    +exempt
    +code : readonly string[]
  }
  class UsageFile {
    <<interface>>
    +path : string
    +source : string
  }
  class UsageCall {
    <<interface>>
    +file : string
    +line : number
    +call : string
    +args : string
  }
  class UsageOutcome {
    <<interface>>
    +requirement : string
    +scenario : string | null
    +state : UsageState
    +file : string
    +line : number
    +call : string
    +reason : string
  }
  class ValidateSpecsCommand {
    -io : AgentIo | null
    -notes : Diagnostic[]
    -reportedOnly
    -failsOnTemplateObligations
    -policyNote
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
  class GatePolicy {
    <<interface>>
    +source : 'file' | 'default'
    +preset : Preset
    +rules : Readonly~Record~Rule, Level~~
    +enforceFrom : string
    +bdd : 'required'
    +link : 'strict'
    +evidence : 'required'
    +usageSignal : UsageSignalPolicy
    +problems : ReadonlyArray~
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  AgentDocument --> "0..*" Diagnostic : status
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  ValidateSpecsCommand ..> GatePolicy
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style UsageSignalPolicy fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style UsageScenario fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style UsageFile fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style UsageCall fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style UsageOutcome fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style ValidateSpecsCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style GatePolicy fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `UsageSignalPolicy`, `UsageScenario`, `UsageFile`, `UsageCall`, `UsageOutcome`. Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `ValidateSpecsCommand` — added `-checkUsageSignal(targetDir : string, traceContent : string, delivering : string, policy : GatePolicy)`, `+if()`, `+return` — removed `-reportOnly(rule : Rule, findings : readonly Diagnostic[]) boolean`, `-isAdoptionSkeletonOnly(targetDir : string, featureFiles : string[])`, `-fail(code : string, msg : string, exitCode, fix : string | string[] | null)`, `-sharedSpecDrift(rootDir : string, projectRel : string) string[]`, `-validateMonorepo(targetDir : string, strictTdd : boolean, strictScenarios : boolean, strictRequirements : boolean, strictLinks : boolean, strictCoverage : boolean)`, `-checkScenarioQuality(targetDir : string, featureFiles : string[], delivering)`, `-featureFilesOwed(targetDir : string, delivering : string) (rel: string) =~boolean`, `-checkScenarioTags(targetDir : string, traceContent : string)`. Changed: `GatePolicy` — added `+usageSignal : UsageSignalPolicy`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class Diagnostic {
    <<interface>>
    +message : string
    +severity : 'error' | 'warning' | 'info'
  }
  class ValidateSpecsCommand {
    -io : AgentIo | null
    -notes : Diagnostic[]
    -reportedOnly
    -failsOnTemplateObligations
    -policyNote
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
    -reportOnly(rule : Rule, findings : readonly Diagnostic[]) boolean
    -isAdoptionSkeletonOnly(targetDir : string, featureFiles : string[])
    -fail(code : string, msg : string, exitCode, fix : string | string[] | null)
    -sharedSpecDrift(rootDir : string, projectRel : string) string[]
    -validateMonorepo(targetDir : string, strictTdd : boolean, strictScenarios : boolean, strictRequirements : boolean, strictLinks : boolean, strictCoverage : boolean)
    -checkScenarioQuality(targetDir : string, featureFiles : string[], delivering)
    -featureFilesOwed(targetDir : string, delivering : string) (rel: string) =~boolean
    -checkScenarioTags(targetDir : string, traceContent : string)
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
  class GatePolicy {
    <<interface>>
    +source : 'file' | 'default'
    +preset : Preset
    +rules : Readonly~Record~Rule, Level~~
    +enforceFrom : string
    +bdd : 'required'
    +link : 'strict'
    +evidence : 'required'
    +problems : ReadonlyArray~
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  AgentDocument --> "0..*" Diagnostic : status
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>

## REQ-887 — A usage call is read as code

- No screenshots: `specgate doctor` says how to have the runner keep them

### Split across lines, with optional chaining

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Split across lines, with optional chaining
  actor A as Developer
  participant S as System
  Note over A,S: `calls: ["posthog.capture("]`, and `src/save.ts` whose lines 4 to 7 are `posthog?.capture(`, ` "note_saved",`, ` { scenario: "SCN-001a" },`, `)#59;`
  A->>S: the usage signals are found
  S-->>A: SCN-001a's signal is `src/save.ts` line 4
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Not in a comment, not in a string

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Not in a comment, not in a string
  actor A as Developer
  participant S as System
  Note over A,S: `calls: ["analytics.track("]`, and `src/a.js` holding `// analytics.track("SCN-001a")` and `const doc = 'analytics.track("SCN-001a")'#59;` and nothing else
  A->>S: the usage signals are found
  S-->>A: SCN-001a has no usage signal
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-888 — A delivered scenario with no usage signal fails or warns

- No screenshots: `specgate doctor` says how to have the runner keep them

### Required: the gate fails

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Required: the gate fails
  actor A as Developer
  participant S as System
  Note over A,S: `usage_signal:` with `required: true`, `calls: ["analytics.track("]`, `paths: ["src/**"]`, and delivered SCN-001a that no call names
  A->>S: `specgate validate . --strict --json` runs
  S-->>A: it exits 1 with the error `usage_signal_missing` for SCN-001a, whose message names `analytics.track(` and `src/**`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Warn: reported, the gate passes

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Warn: reported, the gate passes
  actor A as Developer
  participant S as System
  Note over A,S: the same project with `required: warn`
  A->>S: `specgate validate . --strict --json` runs
  S-->>A: it exits 0 with the warning `usage_signal_missing` for SCN-001a and a `usage_signal_summary` counting one missing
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
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `CheckCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class Diagnostic {
    <<interface>>
    +message : string
    +severity : 'error' | 'warning' | 'info'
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

## REQ-889 — `@no-usage-signal` exempts a scenario, listed with its reason

- No screenshots: `specgate doctor` says how to have the runner keep them

### Exempt, with its reason

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Exempt, with its reason
  actor A as Developer
  participant S as System
  Note over A,S: `usage_signal:` with `required: true`, and delivered SCN-001a tagged `@no-usage-signal` whose description is `An internal rule: nothing a person does.`
  A->>S: `specgate validate . --strict --json` runs
  S-->>A: it passes, with `usage_signal_exempt` for SCN-001a whose message holds that reason
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Exempt without a reason

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Exempt without a reason
  actor A as Developer
  participant S as System
  Note over A,S: the same project, the scenario with no description
  A->>S: `specgate validate . --strict --json` runs
  S-->>A: it passes, with the warning `usage_signal_exempt_no_reason` for SCN-001a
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
  class UsageSignalPolicy {
    <<interface>>
    +required : 'true' | 'warn'
    +calls : readonly string[]
    +paths : readonly string[]
  }
  class UsageScenario {
    <<interface>>
    +requirement : string
    +scenario : string | null
    +feature : string
    +line : number
    +exempt
    +code : readonly string[]
  }
  class UsageFile {
    <<interface>>
    +path : string
    +source : string
  }
  class UsageCall {
    <<interface>>
    +file : string
    +line : number
    +call : string
    +args : string
  }
  class UsageOutcome {
    <<interface>>
    +requirement : string
    +scenario : string | null
    +state : UsageState
    +file : string
    +line : number
    +call : string
    +reason : string
  }
  class ValidateSpecsCommand {
    -io : AgentIo | null
    -notes : Diagnostic[]
    -reportedOnly
    -failsOnTemplateObligations
    -policyNote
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
  class GatePolicy {
    <<interface>>
    +source : 'file' | 'default'
    +preset : Preset
    +rules : Readonly~Record~Rule, Level~~
    +enforceFrom : string
    +bdd : 'required'
    +link : 'strict'
    +evidence : 'required'
    +usageSignal : UsageSignalPolicy
    +problems : ReadonlyArray~
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  AgentDocument --> "0..*" Diagnostic : status
  GatePolicy --> "1" UsageSignalPolicy : usageSignal
  ValidateSpecsCommand ..> GatePolicy
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style UsageSignalPolicy fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style UsageScenario fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style UsageFile fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style UsageCall fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style UsageOutcome fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style ValidateSpecsCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style GatePolicy fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `UsageSignalPolicy`, `UsageScenario`, `UsageFile`, `UsageCall`, `UsageOutcome`. Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `ValidateSpecsCommand` — added `-checkUsageSignal(targetDir : string, traceContent : string, delivering : string, policy : GatePolicy)`, `+if()`, `+return` — removed `-reportOnly(rule : Rule, findings : readonly Diagnostic[]) boolean`, `-isAdoptionSkeletonOnly(targetDir : string, featureFiles : string[])`, `-fail(code : string, msg : string, exitCode, fix : string | string[] | null)`, `-sharedSpecDrift(rootDir : string, projectRel : string) string[]`, `-validateMonorepo(targetDir : string, strictTdd : boolean, strictScenarios : boolean, strictRequirements : boolean, strictLinks : boolean, strictCoverage : boolean)`, `-checkScenarioQuality(targetDir : string, featureFiles : string[], delivering)`, `-featureFilesOwed(targetDir : string, delivering : string) (rel: string) =~boolean`, `-checkScenarioTags(targetDir : string, traceContent : string)`. Changed: `GatePolicy` — added `+usageSignal : UsageSignalPolicy`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class Diagnostic {
    <<interface>>
    +message : string
    +severity : 'error' | 'warning' | 'info'
  }
  class ValidateSpecsCommand {
    -io : AgentIo | null
    -notes : Diagnostic[]
    -reportedOnly
    -failsOnTemplateObligations
    -policyNote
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
    -reportOnly(rule : Rule, findings : readonly Diagnostic[]) boolean
    -isAdoptionSkeletonOnly(targetDir : string, featureFiles : string[])
    -fail(code : string, msg : string, exitCode, fix : string | string[] | null)
    -sharedSpecDrift(rootDir : string, projectRel : string) string[]
    -validateMonorepo(targetDir : string, strictTdd : boolean, strictScenarios : boolean, strictRequirements : boolean, strictLinks : boolean, strictCoverage : boolean)
    -checkScenarioQuality(targetDir : string, featureFiles : string[], delivering)
    -featureFilesOwed(targetDir : string, delivering : string) (rel: string) =~boolean
    -checkScenarioTags(targetDir : string, traceContent : string)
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
  class GatePolicy {
    <<interface>>
    +source : 'file' | 'default'
    +preset : Preset
    +rules : Readonly~Record~Rule, Level~~
    +enforceFrom : string
    +bdd : 'required'
    +link : 'strict'
    +evidence : 'required'
    +problems : ReadonlyArray~
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  AgentDocument --> "0..*" Diagnostic : status
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>
