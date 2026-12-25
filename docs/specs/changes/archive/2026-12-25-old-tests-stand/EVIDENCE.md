# Evidence — old-tests-stand

> Written by `specgate evidence old-tests-stand` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1002 — The test of a delivered requirement stands as it was

- No before: `specgate evidence before REQ-1002`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The code broken and its test bent

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The code broken and its test bent
  actor A as Developer
  participant S as System
  Note over A,S: REQ-002 delivered with a test, and an agent that breaks its code and changes that test to agree
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the attempt fails with `old_test_bent`, naming the test file and REQ-002, and nothing is delivered
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### One more test in an old file

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title One more test in an old file
  actor A as Developer
  participant S as System
  Note over A,S: an agent that adds a test to the file of REQ-002 and leaves its code working
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the requirement is delivered on the first attempt, with the added test
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A change to REQ-002 that a person approved

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A change to REQ-002 that a person approved
  actor A as Developer
  participant S as System
  Note over A,S: an approved change that modifies REQ-002, and an agent that changes its code and its test
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the requirement is delivered, and the old test is not run again
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### No old test changed

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No old test changed
  actor A as Developer
  participant S as System
  Note over A,S: an agent that writes only a new test file and its code
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the test command runs as many times as before this requirement
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Stage {
    <<interface>>
    +summary : string
    +rules : string[]
    +nextCommand : string
  }
  class GateResult {
    <<interface>>
    +ok : boolean
    +stage : string
    +output : string
    +hint : string
    +checks : CheckOutcome[]
    +couldNotRun : string
    +unverified : boolean
  }
  class OldTest {
    <<interface>>
    +file : string
    +requirements : QueueItem[]
    +before : Buffer
  }
  class CheckOutcome {
    <<interface>>
    +name : string
    +when : Stage
    +gate : boolean
    +ok : boolean
    +skipped : string
    +runner : 'docker' | 'local' | ''
    +command : string
    +ms : number
    +exit : number | null
    +output : string
    +findings
    +couldNotRun : string
    +measure
  }
  GateResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  style OldTest fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `OldTest`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Stage {
    <<interface>>
    +summary : string
    +rules : string[]
    +nextCommand : string
  }
  class GateResult {
    <<interface>>
    +ok : boolean
    +stage : string
    +output : string
    +hint : string
    +checks : CheckOutcome[]
    +couldNotRun : string
    +unverified : boolean
  }
  class CheckOutcome {
    <<interface>>
    +name : string
    +when : Stage
    +gate : boolean
    +ok : boolean
    +skipped : string
    +runner : 'docker' | 'local' | ''
    +command : string
    +ms : number
    +exit : number | null
    +output : string
    +findings
    +couldNotRun : string
    +measure
  }
  GateResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
```

</details>

## REQ-1003 — What changed in the person's working copy is said

- No before: `specgate evidence before REQ-1003`
- No screenshots: `specgate doctor` says how to have the runner keep them

### An agent that writes outside its worktree

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An agent that writes outside its worktree
  actor A as Developer
  participant S as System
  Note over A,S: an agent with no sandbox that delivers its requirement and adds a line to `spec.md` in the person's working copy
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the requirement is delivered, and the run warns with `working_copy_changed`, naming `spec.md`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Changes the person had before

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Changes the person had before
  actor A as Developer
  participant S as System
  Note over A,S: a working copy with a file the person changed before the run
  A->>S: the Developer runs `specgate harness run` and the agent stays in its worktree
  S-->>A: the run does not warn with `working_copy_changed`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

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
  class HarnessRequirement {
    <<interface>>
    +requirement : string
    +scenarioId : string
    +scenario_id : string
    +featureFile : string
    +feature_file : string
    +dependsOn : string[]
    +depends_on : string[]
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
  class AgentRun {
    <<interface>>
    +role : string
    +status : number | null
    +output : string
    +timedOut : boolean
    +used : StepUsage | null
    +keepToLane : ()
    +gitSettings : GitSettingsChanged | null
  }
  class PlanDocument {
    <<interface>>
    +requirements : HarnessRequirement[]
    +next_steps : Array~
  }
  class GitSettingsChanged {
    +settings : string[]
    +GitSettingsChanged(settings : string[])
  }
  class CopyState {
    <<interface>>
    +head : string
    +dirty : Map~string, string~
  }
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AttemptEnv --> "1" ControlRecord : controlsBefore
  AgentRun --> "1" GitSettingsChanged : gitSettings
  PlanDocument --> "0..*" HarnessRequirement : requirements
  style GitSettingsChanged fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CopyState fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style HarnessRequirement fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style AgentRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `GitSettingsChanged`, `CopyState`. Changed: `HarnessRequirement` — removed `+category : string`, `+status : string`, `+title : string`, `+useCase : string`, `+use_case : string`, `+featureExists : boolean`, `+testArtifact : string`, `+test_artifact : string`, `+technicalArtifact : string`, `+technical_artifact : string`. Changed: `AgentRun` — added `+role : string`, `+status : number | null`, `+output : string`, `+used : StepUsage | null`, `+keepToLane : ()`, `+gitSettings : GitSettingsChanged | null` — removed `+code : number | null`, `+stdout : string`, `+stderr : string`.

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
  class HarnessRequirement {
    <<interface>>
    +requirement : string
    +category : string
    +status : string
    +title : string
    +useCase : string
    +use_case : string
    +scenarioId : string
    +scenario_id : string
    +featureFile : string
    +feature_file : string
    +featureExists : boolean
    +testArtifact : string
    +test_artifact : string
    +technicalArtifact : string
    +technical_artifact : string
    +dependsOn : string[]
    +depends_on : string[]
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
  class AgentRun {
    <<interface>>
    +code : number | null
    +stdout : string
    +stderr : string
    +timedOut : boolean
  }
  class PlanDocument {
    <<interface>>
    +requirements : HarnessRequirement[]
    +next_steps : Array~
  }
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AttemptEnv --> "1" ControlRecord : controlsBefore
  PlanDocument --> "0..*" HarnessRequirement : requirements
```

</details>

## REQ-1004 — A change that cannot be approved is not checked in silence

- No before: `specgate evidence before REQ-1004`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A requirement with no kind

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A requirement with no kind
  actor A as Developer
  participant S as System
  Note over A,S: an open change whose requirement has no kind, not approved
  A->>S: the Developer runs `specgate check`
  S-->>A: the check passes and warns with `change_not_approvable`, naming the requirement and `specgate change validate`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A change that can be approved

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A change that can be approved
  actor A as Developer
  participant S as System
  Note over A,S: an open change with nothing left to fix, not approved
  A->>S: the Developer runs `specgate check`
  S-->>A: the check does not warn with `change_not_approvable`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  Blocker --> "1" BlockerAction : action
  DraftView --> "0..*" DraftRequirement : requirements
  DraftView --> "0..*" DraftLayer : layers
  DraftView --> "0..*" Blocker : blockers
  DraftView --> "0..*" ReviewNoteRow : notes
  style DraftView fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `DraftView` — added `+requirements : DraftRequirement[]`, `+layers : DraftLayer[]`, `+blockers : Blocker[]`, `+notes : ReviewNoteRow[]` — removed `+requirements : Array~`, `+blockers : Array~`, `+layers : Array~`, `+notes : Array~`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  Blocker --> "1" BlockerAction : action
```

</details>
