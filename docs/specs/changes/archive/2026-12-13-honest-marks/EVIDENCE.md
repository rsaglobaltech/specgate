# Evidence — honest-marks

> Written by `specgate evidence honest-marks` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-959 — A check's mark says what happened to it

- No screenshots: `specgate doctor` says how to have the runner keep them

### An agent check outside the harness

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An agent check outside the harness
  actor A as Developer
  participant S as System
  Note over A,S: a project whose checks are one that passes and `builtin:review`, which runs inside the harness only
  A->>S: the developer runs `specgate quality run`
  S-->>A: the passing check is drawn with `✔`, `review` with `·`, and the last line says 1 passed and 1 did not run
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### An advisory check that fails

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An advisory check that fails
  actor A as Developer
  participant S as System
  Note over A,S: a project whose only check fails and has `gate: false`
  A->>S: the developer runs `specgate quality run`
  S-->>A: the check is drawn with `▲`, the command exits 0, and the last line says 1 advised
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
  class QualityCommand {
    +execute()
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- QualityCommand
  PublishOutcome <|-- RequirementResult
  ICommand <|.. BaseCommand
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "1" ProbeOutcome : adversarial
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  style QualityCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `QualityCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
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
  class QualityCommand {
    +execute()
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- QualityCommand
  PublishOutcome <|-- RequirementResult
  ICommand <|.. BaseCommand
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "1" ProbeOutcome : adversarial
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
```

</details>
