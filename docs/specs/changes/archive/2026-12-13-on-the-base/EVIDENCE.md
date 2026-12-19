# Evidence — on-the-base

> Written by `specgate evidence on-the-base` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-956 — On the base branch there is nothing to compare with

- No screenshots: `specgate doctor` says how to have the runner keep them

### The first check after adopting, on main

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The first check after adopting, on main
  actor A as Developer
  participant S as System
  Note over A,S: a repository with only `main`, adopted with uncommitted `.specgate/gate.yaml`
  A->>S: the developer runs `specgate check` on `main`
  S-->>A: no `controls_changed_on_branch` warning is shown, and the id check says this is the base branch
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A CI build of main

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A CI build of main
  actor A as Developer
  participant S as System
  Note over A,S: a repository with only `main`, on `main`, with no uncommitted change
  A->>S: `specgate quality run --stage ci --json` runs
  S-->>A: no check fails for an unknown base, and no file counts as changed
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A branch still compares with main

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A branch still compares with main
  actor A as Developer
  participant S as System
  Note over A,S: the same repository and a branch `my-change` started from `main`
  A->>S: the developer runs `specgate quality run --stage attempt --json` on `my-change`
  S-->>A: the base is `main`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ProbeOutcome {
    <<interface>>
    +ran : boolean
    +broke : boolean
    +detail : string
    +wrote : readonly string[]
  }
  class BaseCandidate {
    <<interface>>
    +ref : string
    +source : BaseSource
    +named : boolean
  }
  class BaseInput {
    <<interface>>
    +explicit : string
    +env : Record~string, string | undefined~
    +branch : string
    +prBase : string | null
    +originHead : string | null
  }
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
  class RequirementResult {
    <<interface>>
    +requirement : string
    +question : string
    +waitingForAnswer : WaitingForAnswer
    +stoppedBy : string
    +category : string
    +result : RequirementVerdict
    +attempts : number
    +branch : string
    +base : string
    +durationMs : number
    +error : string
    +workPreserved : boolean
    +attemptLog : AttemptRecord[]
    +adversarial : ProbeOutcome
    +checks : Array~Omit~CheckOutcome, 'output'~~
    +packages : string[]
  }
  class WaitingForAnswer {
    <<interface>>
    +id : string
    +text : string
    +change : string
    +file : string
    +answer : string
  }
  class PublishOutcome {
    <<interface>>
    +pushed : boolean
    +prCreated : boolean
    +prOutput : string
    +publishError : string
  }
  class BaseResolution {
    <<interface>>
    +ref : string | null
    +commit : string
    +source : BaseSource | null
    +reason : string
    +onBase : boolean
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
  class Thresholds {
    <<interface>>
    +diffCoverage : number | null
    +mutationScore : number | null
    +commitTypes : string[]
    +ci : boolean
  }
  PublishOutcome <|-- RequirementResult
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "1" ProbeOutcome : adversarial
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  style BaseCandidate fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BaseInput fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BaseResolution fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `BaseCandidate`, `BaseInput`, `BaseResolution`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ProbeOutcome {
    <<interface>>
    +ran : boolean
    +broke : boolean
    +detail : string
    +wrote : readonly string[]
  }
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
  class RequirementResult {
    <<interface>>
    +requirement : string
    +question : string
    +waitingForAnswer : WaitingForAnswer
    +stoppedBy : string
    +category : string
    +result : RequirementVerdict
    +attempts : number
    +branch : string
    +base : string
    +durationMs : number
    +error : string
    +workPreserved : boolean
    +attemptLog : AttemptRecord[]
    +adversarial : ProbeOutcome
    +checks : Array~Omit~CheckOutcome, 'output'~~
    +packages : string[]
  }
  class WaitingForAnswer {
    <<interface>>
    +id : string
    +text : string
    +change : string
    +file : string
    +answer : string
  }
  class PublishOutcome {
    <<interface>>
    +pushed : boolean
    +prCreated : boolean
    +prOutput : string
    +publishError : string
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
  class Thresholds {
    <<interface>>
    +diffCoverage : number | null
    +mutationScore : number | null
    +commitTypes : string[]
    +ci : boolean
  }
  PublishOutcome <|-- RequirementResult
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "1" ProbeOutcome : adversarial
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
```

</details>
