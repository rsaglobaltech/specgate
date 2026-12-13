# Evidence — never-green-unchecked

> Written by `specgate evidence never-green-unchecked` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-911 — With no base branch, what changed is not known

- No before: `specgate evidence before REQ-911`
- No screenshots: `specgate doctor` says how to have the runner keep them

### No base in CI fails the gate

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No base in CI fails the gate
  actor A as Developer
  participant S as System
  Note over A,S: a git repository whose only branch is `feature/x`, with no remote and a quality check of stage `attempt`
  A->>S: the developer runs `specgate check --ci`
  S-->>A: it exits 1 with `quality_base_unknown`, naming `fetch-depth: 0`, `--base` and `SPECGATE_BASE`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### No base outside CI warns and counts every new finding

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No base outside CI warns and counts every new finding
  actor A as Developer
  participant S as System
  Note over A,S: the same repository, a SARIF check of `scope: diff` whose tool reports a finding in a file the work did not touch, and an empty baseline
  A->>S: the developer runs `specgate quality run --stage attempt`
  S-->>A: it warns `quality_base_unknown` and the check fails on that finding
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The commits check is skipped, not passed

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The commits check is skipped, not passed
  actor A as Developer
  participant S as System
  Note over A,S: the same repository with a `commits` check
  A->>S: the developer runs `specgate quality run --stage attempt --json`
  S-->>A: the `commits` outcome is skipped, its reason naming the missing base branch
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
  class QualityCheck {
    <<interface>>
    +name : string
    +run : string
    +when : Stage
    +gate : boolean
    +runner : Runner
    +image : string
    +network : boolean
    +shell : boolean
    +volumes : string[]
    +env : string[]
    +timeout : number
    +sarif : string
    +report
    +scope : 'diff' | 'all'
    +profile : string
    +docker : boolean
    +needs : string
  }
  class QualityConfig {
    <<interface>>
    +level : 'basic' | 'strict' | 'custom' | ''
    +diffCoverage : number | null
    +mutationScore : number | null
    +checks : QualityCheck[]
    +commitTypes : string[]
  }
  class CheckContext {
    <<interface>>
    +req : string
    +base : string
    +changedFiles : string[]
    +reportDir : string
    +changedKnown : boolean
    +baseKnown : boolean
  }
  class Stage {
    <<interface>>
    +summary : string
    +rules : string[]
    +nextCommand : string
  }
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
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
  BaseCommand <|-- CheckCommand
  BaseCommand <|-- QualityCommand
  ICommand <|.. BaseCommand
  HarnessSettings --> "1" QualityConfig : quality
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
  GateResult --> "0..*" CheckOutcome : checks
  AgentDocument --> "0..*" Diagnostic : status
  CheckOutcome --> "1" Stage : when
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CheckContext fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style QualityCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `CheckContext` — added `+baseKnown : boolean`. Changed: `CheckCommand` — `execute()` rewritten. Changed: `QualityCommand` — `execute()` rewritten.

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
  class QualityCheck {
    <<interface>>
    +name : string
    +run : string
    +when : Stage
    +gate : boolean
    +runner : Runner
    +image : string
    +network : boolean
    +shell : boolean
    +volumes : string[]
    +env : string[]
    +timeout : number
    +sarif : string
    +report
    +scope : 'diff' | 'all'
    +profile : string
    +docker : boolean
    +needs : string
  }
  class QualityConfig {
    <<interface>>
    +level : 'basic' | 'strict' | 'custom' | ''
    +diffCoverage : number | null
    +mutationScore : number | null
    +checks : QualityCheck[]
    +commitTypes : string[]
  }
  class CheckContext {
    <<interface>>
    +req : string
    +base : string
    +changedFiles : string[]
    +reportDir : string
    +changedKnown : boolean
  }
  class Stage {
    <<interface>>
    +summary : string
    +rules : string[]
    +nextCommand : string
  }
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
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
  BaseCommand <|-- CheckCommand
  BaseCommand <|-- QualityCommand
  ICommand <|.. BaseCommand
  HarnessSettings --> "1" QualityConfig : quality
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
  GateResult --> "0..*" CheckOutcome : checks
  AgentDocument --> "0..*" Diagnostic : status
  CheckOutcome --> "1" Stage : when
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>

## REQ-912 — A SARIF check that writes no SARIF did not run

- No before: `specgate evidence before REQ-912`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Exit 0 with no SARIF fails

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Exit 0 with no SARIF fails
  actor A as Developer
  participant S as System
  Note over A,S: a gating check `scan` whose command exits 0 and whose `sarif:` names `out/scan.sarif`, which it never writes
  A->>S: the developer runs `specgate quality run --stage attempt`
  S-->>A: it exits 1 and says `scan` exited 0 without writing `out/scan.sarif`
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

## REQ-913 — An agent check with no agent is skipped, not passed

- No before: `specgate evidence before REQ-913`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A review with no agent is skipped

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A review with no agent is skipped
  actor A as Developer
  participant S as System
  Note over A,S: a harness gate whose quality stage has `builtin:review` with `gate: true`, and no agent or review profile configured
  A->>S: its agent checks run
  S-->>A: the review outcome is skipped, its reason naming `profile:` and the harness's agent, and it is not ok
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

## REQ-914 — Nothing changed to mutate is said, not run

- No before: `specgate evidence before REQ-914`
- No screenshots: `specgate doctor` says how to have the runner keep them

### No changed class, no PIT run

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No changed class, no PIT run
  actor A as Developer
  participant S as System
  Note over A,S: a mutation check whose `run` names `{changed_classes}`, and a change that touches no `src/main/java` file
  A->>S: the developer runs `specgate quality run --stage end`
  S-->>A: the tool is not run and the check passes, saying `nothing changed to mutate`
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
  class QualityCheck {
    <<interface>>
    +name : string
    +run : string
    +when : Stage
    +gate : boolean
    +runner : Runner
    +image : string
    +network : boolean
    +shell : boolean
    +volumes : string[]
    +env : string[]
    +timeout : number
    +sarif : string
    +report
    +scope : 'diff' | 'all'
    +profile : string
    +docker : boolean
    +needs : string
  }
  class QualityConfig {
    <<interface>>
    +level : 'basic' | 'strict' | 'custom' | ''
    +diffCoverage : number | null
    +mutationScore : number | null
    +checks : QualityCheck[]
    +commitTypes : string[]
  }
  class CheckContext {
    <<interface>>
    +req : string
    +base : string
    +changedFiles : string[]
    +reportDir : string
    +changedKnown : boolean
    +baseKnown : boolean
  }
  class SandboxConfig {
    <<interface>>
    +image : string
    +network : SandboxNetwork
    +engine : 'docker' | 'podman' | 'sbx'
    +kit : string
    +allow : string[]
    +setup : string
    +scope : SandboxScope
    +template : string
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
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "1" ProbeOutcome : adversarial
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  style CheckContext fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `CheckContext` — added `+baseKnown : boolean`.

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
  class QualityCheck {
    <<interface>>
    +name : string
    +run : string
    +when : Stage
    +gate : boolean
    +runner : Runner
    +image : string
    +network : boolean
    +shell : boolean
    +volumes : string[]
    +env : string[]
    +timeout : number
    +sarif : string
    +report
    +scope : 'diff' | 'all'
    +profile : string
    +docker : boolean
    +needs : string
  }
  class QualityConfig {
    <<interface>>
    +level : 'basic' | 'strict' | 'custom' | ''
    +diffCoverage : number | null
    +mutationScore : number | null
    +checks : QualityCheck[]
    +commitTypes : string[]
  }
  class CheckContext {
    <<interface>>
    +req : string
    +base : string
    +changedFiles : string[]
    +reportDir : string
    +changedKnown : boolean
  }
  class SandboxConfig {
    <<interface>>
    +image : string
    +network : SandboxNetwork
    +engine : 'docker' | 'podman' | 'sbx'
    +kit : string
    +allow : string[]
    +setup : string
    +scope : SandboxScope
    +template : string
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
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "1" ProbeOutcome : adversarial
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
```

</details>
