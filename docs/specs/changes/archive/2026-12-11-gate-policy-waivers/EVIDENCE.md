# Evidence — gate-policy-waivers

> Written by `specgate evidence gate-policy-waivers` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-890 — The gate's policy can be stricter on some branches

- No screenshots: `specgate doctor` says how to have the runner keep them

### A pull request into main is judged by main's policy

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A pull request into main is judged by main's policy
  actor A as Developer
  participant S as System
  Note over A,S: a project where REQ-002 is Implemented with no test naming it, and a gate.yaml with `preset: strict`, `rules: { tdd: warning }` and `branches:` giving `main` `preset: strict`
  A->>S: the developer runs `specgate validate . --strict` with `GITHUB_BASE_REF=main` and `GITHUB_REF_NAME=7/merge`
  S-->>A: it exits 1 on `strict_tdd_1`, and says the policy is the one of branch `main`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A feature branch keeps the file's policy

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A feature branch keeps the file's policy
  actor A as Developer
  participant S as System
  Note over A,S: the same project, with `release/*` as a second entry
  A->>S: the developer runs `specgate validate . --strict` with `GITHUB_REF_NAME=feat/cancel`, and with `GITHUB_REF_NAME=release/1.10`
  S-->>A: the first exits 0, reporting `strict_tdd_1` as a warning and saying no entry of `branches:` matches `feat/cancel`, and the second exits 1 under `release/*`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A branch entry that cannot be read

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A branch entry that cannot be read
  actor A as Developer
  participant S as System
  Note over A,S: a gate.yaml whose `branches:` gives `main` `preset: lax` and `speed: fast`
  A->>S: the developer runs `specgate validate . --strict`
  S-->>A: it exits 1 with `gate_policy_invalid`, naming `branches.main`, `lax` and `speed`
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
  class ValidateSpecsCommand {
    -io : AgentIo | null
    -notes : Diagnostic[]
    -reportedOnly
    -failsOnTemplateObligations
    -policyNote
    -waivers : readonly Waiver[]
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
    +problems : ReadonlyArray~
  }
  class Levels {
    <<interface>>
    +preset : Preset
    +rules : Record~Rule, Level~
    +enforceFrom : string
    +branch : GatePolicy['branch']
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
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  ValidateSpecsCommand --> "0..*" Waiver : waivers
  AgentDocument --> "0..*" Diagnostic : status
  GatePolicy --> "1" GateBranch : branch
  GatePolicy --> "0..*" Waiver : waivers
  Levels --> "1" GatePolicy : branch
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style GateBranch fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Levels fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Waiver fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style ValidateSpecsCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style GatePolicy fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `GateBranch`, `Levels`, `Waiver`. Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `ValidateSpecsCommand` — added `-waivers : readonly Waiver[]`, `-judge(rule : Rule, findings : readonly Diagnostic[]) Diagnostic[]` — `checkStateMachines()`, `checkUseCases()`, `checkScenarioQuality()` rewritten. Changed: `GatePolicy` — added `+branch : GateBranch &`, `+waivers : readonly Waiver[]`.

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

## REQ-891 — A finding is waived by name, with a reason, an owner and an expiry

- No screenshots: `specgate doctor` says how to have the runner keep them

### A waived finding does not fail the gate

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A waived finding does not fail the gate
  actor A as Developer
  participant S as System
  Note over A,S: a project where REQ-002 is Implemented with no test naming it, and a waiver of rule `tdd` for REQ-002 with reason `legacy import`, owner `ana` and expiry 2027-01-31
  A->>S: the developer runs `specgate validate . --strict` on 2026-12-10
  S-->>A: it exits 0 and reports `gate_finding_waived` naming REQ-002, `legacy import`, `ana` and 2027-01-31
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### An expired waiver fails the gate

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An expired waiver fails the gate
  actor A as Developer
  participant S as System
  Note over A,S: the same waiver
  A->>S: the developer runs `specgate validate . --strict` on 2027-02-01
  S-->>A: it exits 1 with `gate_waiver_expired` naming the waiver of `tdd` for REQ-002, `ana` and 2027-01-31
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A waiver with no owner

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A waiver with no owner
  actor A as Developer
  participant S as System
  Note over A,S: a waiver of rule `tdd` for REQ-002 with a reason and an expiry and no owner
  A->>S: the developer runs `specgate validate . --strict`
  S-->>A: it exits 1 with `gate_policy_invalid`, naming the first waiver and its missing `owner`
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
  class ValidateSpecsCommand {
    -io : AgentIo | null
    -notes : Diagnostic[]
    -reportedOnly
    -failsOnTemplateObligations
    -policyNote
    -waivers : readonly Waiver[]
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
    +problems : ReadonlyArray~
  }
  class Levels {
    <<interface>>
    +preset : Preset
    +rules : Record~Rule, Level~
    +enforceFrom : string
    +branch : GatePolicy['branch']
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
  Levels --> "1" GatePolicy : branch
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style GateBranch fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Levels fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Waiver fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style ValidateSpecsCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style GatePolicy fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `GateBranch`, `Levels`, `Waiver`. Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `CheckCommand` — `execute()` rewritten. Changed: `ValidateSpecsCommand` — added `-waivers : readonly Waiver[]`, `-judge(rule : Rule, findings : readonly Diagnostic[]) Diagnostic[]` — `checkStateMachines()`, `checkUseCases()`, `checkScenarioQuality()` rewritten. Changed: `GatePolicy` — added `+branch : GateBranch &`, `+waivers : readonly Waiver[]`.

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
  BaseCommand <|-- CheckCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>

## REQ-892 — The gate's findings as GitHub annotations and SARIF

- No screenshots: `specgate doctor` says how to have the runner keep them

### A failed gate written as SARIF

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A failed gate written as SARIF
  actor A as Developer
  participant S as System
  Note over A,S: a project where REQ-002 is Implemented with no test naming it, and no gate.yaml
  A->>S: the developer runs `specgate check --sarif gate.sarif`
  S-->>A: it exits 1, and gate.sarif is SARIF 2.1.0 with one run of `specgate`, a result of rule `strict_tdd_1` at level `error`, and every result with a message and a location
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Annotations in GitHub Actions

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Annotations in GitHub Actions
  actor A as Developer
  participant S as System
  Note over A,S: the same project
  A->>S: the developer runs `specgate check --ci` with `GITHUB_ACTIONS=true`
  S-->>A: it exits 1 and prints `::error` annotations, one for `strict_tdd_1` with `title=strict_tdd_1`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A waived finding is suppressed in SARIF

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A waived finding is suppressed in SARIF
  actor A as Developer
  participant S as System
  Note over A,S: the same project with a waiver of rule `tdd` for REQ-002 that has not expired
  A->>S: the developer runs `specgate check --sarif gate.sarif`
  S-->>A: it exits 0, and gate.sarif has a result of rule `gate_finding_waived` with a suppression whose justification names the reason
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
  class Location {
    <<interface>>
    +physicalLocation
  }
  class SarifLog {
    <<interface>>
    +$schema : string
    +version : '2.1.0'
    +runs : Array~
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style Location fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style SarifLog fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `Location`, `SarifLog`. Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `CheckCommand` — `execute()` rewritten.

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
