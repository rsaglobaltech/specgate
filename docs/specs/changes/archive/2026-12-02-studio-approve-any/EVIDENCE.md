# Evidence — studio-approve-any

> Written by `specgate evidence studio-approve-any` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-206 — A draft is approved by a person

- No before: `specgate evidence before REQ-206`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Approving a ready draft

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Approving a ready draft
  actor A as Developer
  participant S as System
  Note over A,S: draft-garaje passes its checklist and has no open question
  A->>S: `specgate change approve draft-garaje` runs
  S-->>A: change.yaml says approved with today's date, and the draft leaves Review
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A draft with an open question is not approved

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A draft with an open question is not approved
  actor A as Developer
  participant S as System
  Note over A,S: draft-garaje has an open question
  A->>S: it is approved
  S-->>A: it is refused naming the question, and change.yaml is unchanged
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Every blocker with its action

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Every blocker with its action
  actor A as Developer
  participant S as System
  Note over A,S: draft-garaje with Q1 open and Q10 answered by hand but still blocking REQ-214
  A->>S: Review is read
  S-->>A: Approve is disabled, Q1 is listed with "answer" and Q10 with "it is in the spec", each once
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### An approval with no origin is refused

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An approval with no origin is refused
  actor A as Developer
  participant S as System
  Note over A,S: studio is running and draft-garaje passes its checklist
  A->>S: an approval of draft-garaje is posted with this studio's token, as JSON, and no origin
  S-->>A: it is refused with 403, change.yaml is unchanged, and the same approval from the page's loopback origin is recorded
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ChangePaths {
    <<interface>>
    +root : string
    +specs : string
    +capabilities : string
    +changes : string
    +archive : string
    +traceability : string
    +change : (id: string)
    +changeSpecs : (id: string)
    +changeFeatures : (id: string)
    +capabilitySpec : (cap: string)
  }
  class ChangeConfig {
    <<interface>>
    +specgate_change_version : number
    +schema : string
    +created : string
    +rigor : string
    +skip_specs : boolean
    +retire_capabilities : boolean
    +req_range : string[]
    +kind : string
  }
  class ChangeDelta {
    <<interface>>
    +capability : string
    +file : string
    +relative : string
  }
  class ChangeFeature {
    <<interface>>
    +file : string
    +relative : string
  }
  class ChangeTask {
    <<interface>>
    +done : boolean
    +description : string
  }
  class TaskProgress {
    <<interface>>
    +total : number
    +complete : number
    +remaining : number
    +tasks : ChangeTask[]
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
  class BlockerAction {
    <<interface>>
    +kind : 'answer' | 'confirm' | 'open'
    +question : string
    +requirement : string
  }
  class Blocker {
    <<interface>>
    +code : string
    +message : string
    +fix : string
    +target : string
    +action : BlockerAction
  }
  class ReviewNoteRow {
    <<interface>>
    +date : string
    +requirement : string
    +text : string
  }
  class DraftRequirement {
    <<interface>>
    +id : string
    +title : string
    +statement : string
    +status : string
    +scenarios : Array~
  }
  class DraftLayer {
    <<interface>>
    +id : string
    +owner : string
    +file : string
    +written : boolean
    +approvals : ApprovalRecord[]
    +quorum : number
    +approved : boolean
    +mine : boolean
  }
  class DraftView {
    <<interface>>
    +change : string
    +module : string
    +requirements : DraftRequirement[]
    +layers : DraftLayer[]
    +blockers : Blocker[]
    +notes : ReviewNoteRow[]
    +questions : Array~
  }
  class ChangeView {
    <<interface>>
    +id : string
    +module : string | null
    +approved : string
    +requirements : Array~
    +delivered : number
    +tasks
    +proposal : string
    +canArchive : boolean
    +ticket : string | null
    +ticketUrl : string | null
  }
  class QuestionsView {
    <<interface>>
    +open : Array~
    +toReview : Array~
  }
  TaskProgress --> "0..*" ChangeTask : tasks
  Blocker --> "1" BlockerAction : action
  DraftView --> "0..*" DraftRequirement : requirements
  DraftView --> "0..*" DraftLayer : layers
  DraftView --> "0..*" Blocker : blockers
  DraftView --> "0..*" ReviewNoteRow : notes
  style ChangeFeature fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style DraftView fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `ChangeFeature` — added `+relative : string` — removed `+requirement : string`, `+contents : string`, `+scenarios : string[]`. Changed: `DraftView` — added `+requirements : DraftRequirement[]`, `+layers : DraftLayer[]`, `+blockers : Blocker[]`, `+notes : ReviewNoteRow[]` — removed `+requirements : Array~`, `+blockers : Array~`, `+layers : Array~`, `+notes : Array~`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ChangePaths {
    <<interface>>
    +root : string
    +specs : string
    +capabilities : string
    +changes : string
    +archive : string
    +traceability : string
    +change : (id: string)
    +changeSpecs : (id: string)
    +changeFeatures : (id: string)
    +capabilitySpec : (cap: string)
  }
  class ChangeConfig {
    <<interface>>
    +specgate_change_version : number
    +schema : string
    +created : string
    +rigor : string
    +skip_specs : boolean
    +retire_capabilities : boolean
    +req_range : string[]
    +kind : string
  }
  class ChangeDelta {
    <<interface>>
    +capability : string
    +file : string
    +relative : string
  }
  class ChangeFeature {
    <<interface>>
    +requirement : string
    +file : string
    +contents : string
    +scenarios : string[]
  }
  class ChangeTask {
    <<interface>>
    +done : boolean
    +description : string
  }
  class TaskProgress {
    <<interface>>
    +total : number
    +complete : number
    +remaining : number
    +tasks : ChangeTask[]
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
  class BlockerAction {
    <<interface>>
    +kind : 'answer' | 'confirm' | 'open'
    +question : string
    +requirement : string
  }
  class Blocker {
    <<interface>>
    +code : string
    +message : string
    +fix : string
    +target : string
    +action : BlockerAction
  }
  class ReviewNoteRow {
    <<interface>>
    +date : string
    +requirement : string
    +text : string
  }
  class DraftRequirement {
    <<interface>>
    +id : string
    +title : string
    +statement : string
    +status : string
    +scenarios : Array~
  }
  class DraftLayer {
    <<interface>>
    +id : string
    +owner : string
    +file : string
    +written : boolean
    +approvals : ApprovalRecord[]
    +quorum : number
    +approved : boolean
    +mine : boolean
  }
  class DraftView {
    <<interface>>
    +change : string
    +module : string
    +requirements : Array~
    +blockers : Array~
    +layers : Array~
    +notes : Array~
    +questions : Array~
  }
  class ChangeView {
    <<interface>>
    +id : string
    +module : string | null
    +approved : string
    +requirements : Array~
    +delivered : number
    +tasks
    +proposal : string
    +canArchive : boolean
    +ticket : string | null
    +ticketUrl : string | null
  }
  class QuestionsView {
    <<interface>>
    +open : Array~
    +toReview : Array~
  }
  TaskProgress --> "0..*" ChangeTask : tasks
  Blocker --> "1" BlockerAction : action
```

</details>

## REQ-660 — An approved change's scenarios are feature files before any code

- No before: `specgate evidence before REQ-660`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Approved, before any code

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Approved, before any code
  actor A as Developer
  participant S as System
  Note over A,S: a project whose draft-pedidos has REQ-031 with the scenarios SCN-031 and SCN-032
  A->>S: the Developer approves draft-pedidos's discover, design and tasks layers
  S-->>A: `features/pedidos/REQ-031.feature` exists, tagged `@change:draft-pedidos`, with SCN-031 and SCN-032 tagged in it
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Archived, the tag dropped

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Archived, the tag dropped
  actor A as Developer
  participant S as System
  Note over A,S: draft-pedidos approved and every requirement applied
  A->>S: the Developer archives draft-pedidos
  S-->>A: `features/pedidos/REQ-031.feature` keeps its scenarios and no longer has `@change:draft-pedidos`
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
  class Finding {
    <<interface>>
    +level : 'ok' | 'warn' | 'error'
    +check : string
    +detail : string
    +fix : string
  }
  class DoctorCommand {
    -findings : Finding[]
    +const
    -ok(check : string, detail : string)
    -warn(check : string, detail : string, fix : string)
    -recordError(check : string, detail : string, fix : string)
    -walk(dir : string) string[]
    -readIfExists(p : string) string | null
    -describeInstall()
    -checkEnvironment()
    -checkStructure(dir : string)
    -readSpecTree(dir : string) string | null
    -checkTraceability(dir : string)
    +if(spec)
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
  class BriefData {
    <<interface>>
    +exists : boolean
    +markdown : string
    +findings : Finding[]
  }
  class StatusAnswer {
    <<interface>>
    +schemaVersion : 1
    +projectDir : string
    +total : number
    +pending : number
    +counts : Record~string, number~
    +orphanFeatures : string[]
    +packs : unknown[]
    +requirements : Array~
    +brief
    +nextCommand : string | null
    +status : Finding[]
  }
  class QuestionsAnswer {
    <<interface>>
    +questions
    +status : Finding[]
  }
  class MatrixAnswer {
    <<interface>>
    +matrix
    +status : Finding[]
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  BaseCommand <|-- DoctorCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  DoctorCommand --> "0..*" Finding : findings
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  AgentDocument --> "0..*" Diagnostic : status
  BriefData --> "0..*" Finding : findings
  StatusAnswer --> "0..*" Finding : status
  QuestionsAnswer --> "0..*" Finding : status
  MatrixAnswer --> "0..*" Finding : status
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Finding fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `Finding` — added `+level : 'ok' | 'warn' | 'error'`, `+check : string`, `+detail : string` — removed `+severity : 'error' | 'warning' | 'info'`, `+code : string`, `+message : string`, `+target : string`, `+file : string`, `+line : number`.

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
  class Finding {
    <<interface>>
    +severity : 'error' | 'warning' | 'info'
    +code : string
    +message : string
    +target : string
    +fix : string
    +file : string
    +line : number
  }
  class DoctorCommand {
    -findings : Finding[]
    +const
    -ok(check : string, detail : string)
    -warn(check : string, detail : string, fix : string)
    -recordError(check : string, detail : string, fix : string)
    -walk(dir : string) string[]
    -readIfExists(p : string) string | null
    -describeInstall()
    -checkEnvironment()
    -checkStructure(dir : string)
    -readSpecTree(dir : string) string | null
    -checkTraceability(dir : string)
    +if(spec)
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
  class BriefData {
    <<interface>>
    +exists : boolean
    +markdown : string
    +findings : Finding[]
  }
  class StatusAnswer {
    <<interface>>
    +schemaVersion : 1
    +projectDir : string
    +total : number
    +pending : number
    +counts : Record~string, number~
    +orphanFeatures : string[]
    +packs : unknown[]
    +requirements : Array~
    +brief
    +nextCommand : string | null
    +status : Finding[]
  }
  class QuestionsAnswer {
    <<interface>>
    +questions
    +status : Finding[]
  }
  class MatrixAnswer {
    <<interface>>
    +matrix
    +status : Finding[]
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  BaseCommand <|-- DoctorCommand
  BaseCommand <|-- ValidateSpecsCommand
  ICommand <|.. BaseCommand
  DoctorCommand --> "0..*" Finding : findings
  ValidateSpecsCommand --> "1" AgentIo : io
  ValidateSpecsCommand --> "0..*" Diagnostic : notes
  AgentDocument --> "0..*" Diagnostic : status
  BriefData --> "0..*" Finding : findings
  StatusAnswer --> "0..*" Finding : status
  QuestionsAnswer --> "0..*" Finding : status
  MatrixAnswer --> "0..*" Finding : status
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>
