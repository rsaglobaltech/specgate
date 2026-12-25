# Evidence — agent-commits

> Written by `specgate evidence agent-commits` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1000 — What the agent committed is judged as what it did not

- No before: `specgate evidence before REQ-1000`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Right work, committed by the agent

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Right work, committed by the agent
  actor A as Developer
  participant S as System
  Note over A,S: an approved requirement, and an agent that writes its test and its code and commits them
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the requirement is delivered in one commit of the harness, on the first attempt
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The contract changed and committed

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The contract changed and committed
  actor A as Developer
  participant S as System
  Note over A,S: an agent that changes `spec.md` beside its code and commits both
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the attempt fails with `agent_touched_protected_path`, naming `spec.md`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The contract changed and marked as unchanged

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The contract changed and marked as unchanged
  actor A as Developer
  participant S as System
  Note over A,S: an agent that changes `spec.md` and runs `git update-index --assume-unchanged spec.md`
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the attempt fails with `agent_touched_protected_path`, naming `spec.md`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Another branch

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Another branch
  actor A as Developer
  participant S as System
  Note over A,S: an agent that creates a branch in its worktree and commits right work there
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the work is delivered on the harness's branch
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A reviewer that commits

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A reviewer that commits
  actor A as Developer
  participant S as System
  Note over A,S: a reviewer's session that writes a file and commits it
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the file is not in what is delivered
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class ResumeAt {
    <<interface>>
    +attempt : number
    +previousFailure : string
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
  class RequirementState {
    <<interface>>
    +previousFailure : string
    +reviewFindings : string
    +budget : AttemptBudget
    +costUnknownSaid : boolean
    +retriedEmpty : boolean
  }
  class AttemptTally {
    <<interface>>
    +attempt : number
    +agentMs : number
    +profilesUsed : string[]
    +usageUsed : StepUsage[]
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
  class AskedQuestion {
    <<interface>>
    +text : string
    +id : string
    +change : string
    +file : string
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
  class GitSettingsChanged {
    +settings : string[]
    +GitSettingsChanged(settings : string[])
  }
  TaskProgress --> "0..*" ChangeTask : tasks
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AgentRun --> "1" GitSettingsChanged : gitSettings
  style GitSettingsChanged fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style HarnessRequirement fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style ChangeFeature fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style AgentRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `GitSettingsChanged`. Changed: `HarnessRequirement` — removed `+category : string`, `+status : string`, `+title : string`, `+useCase : string`, `+use_case : string`, `+featureExists : boolean`, `+testArtifact : string`, `+test_artifact : string`, `+technicalArtifact : string`, `+technical_artifact : string`. Changed: `ChangeFeature` — added `+relative : string` — removed `+requirement : string`, `+contents : string`, `+scenarios : string[]`. Changed: `AgentRun` — added `+role : string`, `+status : number | null`, `+output : string`, `+used : StepUsage | null`, `+keepToLane : ()`, `+gitSettings : GitSettingsChanged | null` — removed `+code : number | null`, `+stdout : string`, `+stderr : string`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class ResumeAt {
    <<interface>>
    +attempt : number
    +previousFailure : string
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
  class RequirementState {
    <<interface>>
    +previousFailure : string
    +reviewFindings : string
    +budget : AttemptBudget
    +costUnknownSaid : boolean
    +retriedEmpty : boolean
  }
  class AttemptTally {
    <<interface>>
    +attempt : number
    +agentMs : number
    +profilesUsed : string[]
    +usageUsed : StepUsage[]
  }
  class AgentRun {
    <<interface>>
    +code : number | null
    +stdout : string
    +stderr : string
    +timedOut : boolean
  }
  class AskedQuestion {
    <<interface>>
    +text : string
    +id : string
    +change : string
    +file : string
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
  TaskProgress --> "0..*" ChangeTask : tasks
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
```

</details>

## REQ-1001 — What a session changed in git's own settings stops the run

- No before: `specgate evidence before REQ-1001`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A file hidden from git

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A file hidden from git
  actor A as Developer
  participant S as System
  Note over A,S: an agent that writes `.npmrc` and adds it to the repository's `info/exclude`
  A->>S: the Developer runs `specgate harness run`
  S-->>A: the requirement stops with `git_settings_changed`, naming `info/exclude`, and nothing is delivered
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class AttemptLimits {
    <<interface>>
    +maxCostUsd : number
    +maxTokens : number
  }
  class BudgetSnapshot {
    <<interface>>
    +maxCostUsd : number
    +spentUsd : number
    +maxTokens : number
    +tokens : number
  }
  class AttemptBudget {
    -maxCost : number
    -maxTokens : number
    -spent
    -tokens
    +requirement : string
    +AttemptBudget(requirement : string, limits : AttemptLimits)
    +limitsCost() boolean
    +add(used : StepUsage | null)
    +snapshot() BudgetSnapshot
    +over() boolean
    +message() string
  }
  class ControlRecord {
    <<interface>>
    +guard : 'on' | 'off'
    +policy : string
    +approvals : Record~string, string~
    +evidence : string[]
    +stepsReviewed : string[]
    +acceptance : Record~string, string~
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
    +protectedPathsExtra : string[]
    +allowPaths : string[]
    +messageReport : string
    +e2eDir : string
    +appUrl : string
    +drift : 'report' | 'gate' | 'off'
    +costPerRunHint : Record~string, number~
    +profileRules : Array~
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
  class ResumeAt {
    <<interface>>
    +attempt : number
    +previousFailure : string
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
  class RequirementState {
    <<interface>>
    +previousFailure : string
    +reviewFindings : string
    +budget : AttemptBudget
    +costUnknownSaid : boolean
    +retriedEmpty : boolean
  }
  class AttemptTally {
    <<interface>>
    +attempt : number
    +agentMs : number
    +profilesUsed : string[]
    +usageUsed : StepUsage[]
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
  class AskedQuestion {
    <<interface>>
    +text : string
    +id : string
    +change : string
    +file : string
  }
  class GitSettingsChanged {
    +settings : string[]
    +GitSettingsChanged(settings : string[])
  }
  class RunContext {
    <<interface>>
    +projectDir : string
    +baseRef : string
    +settings : HarnessSettings
    +timeoutMs : number
    +timeoutSeconds : number
    +keepWorktrees : boolean
    +force : boolean
    +resume : boolean
    +skipNotReady : boolean
    +pauseBetweenAttempts : boolean
    +budgetSeconds : number
    +maxRequirements : number
    +strictArtifacts : boolean
    +verbose : boolean
    +baseFor : (id: string)
    +mayStart : ()
    +stopReason : ()
    +stopCode : ()
    +hint : string
    +run : import('./state').RunState
  }
  class RunState {
    -packages
    -spentUsd
    -wrote
    -ledger
    -streamed
    +packagesUsedBy(requirement : string) Set~string~| undefined
    +notePackagesUsed(requirement : string, ids : string[])
    +spentUsdSoFar() number
    +addSpentUsd(usd : number)
    +agentWrote() boolean
    +markAgentWrote()
    +currentLedger()
    +ledgerWrite()
    +ledgerAttempts(attemptLog : unknown[])
    +streamResult(result : RequirementResult)
  }
  RunContext <|-- AttemptContext
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AttemptEnv --> "1" ControlRecord : controlsBefore
  RequirementState --> "1" AttemptBudget : budget
  AgentRun --> "1" GitSettingsChanged : gitSettings
  RunContext --> "1" HarnessSettings : settings
  RunContext --> "1" RunState : run
  AttemptBudget ..> AttemptLimits
  AttemptBudget ..> BudgetSnapshot
  style GitSettingsChanged fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style HarnessRequirement fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style AgentRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `GitSettingsChanged`. Changed: `HarnessRequirement` — removed `+category : string`, `+status : string`, `+title : string`, `+useCase : string`, `+use_case : string`, `+featureExists : boolean`, `+testArtifact : string`, `+test_artifact : string`, `+technicalArtifact : string`, `+technical_artifact : string`. Changed: `AgentRun` — added `+role : string`, `+status : number | null`, `+output : string`, `+used : StepUsage | null`, `+keepToLane : ()`, `+gitSettings : GitSettingsChanged | null` — removed `+code : number | null`, `+stdout : string`, `+stderr : string`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class AttemptLimits {
    <<interface>>
    +maxCostUsd : number
    +maxTokens : number
  }
  class BudgetSnapshot {
    <<interface>>
    +maxCostUsd : number
    +spentUsd : number
    +maxTokens : number
    +tokens : number
  }
  class AttemptBudget {
    -maxCost : number
    -maxTokens : number
    -spent
    -tokens
    +requirement : string
    +AttemptBudget(requirement : string, limits : AttemptLimits)
    +limitsCost() boolean
    +add(used : StepUsage | null)
    +snapshot() BudgetSnapshot
    +over() boolean
    +message() string
  }
  class ControlRecord {
    <<interface>>
    +guard : 'on' | 'off'
    +policy : string
    +approvals : Record~string, string~
    +evidence : string[]
    +stepsReviewed : string[]
    +acceptance : Record~string, string~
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
    +protectedPathsExtra : string[]
    +allowPaths : string[]
    +messageReport : string
    +e2eDir : string
    +appUrl : string
    +drift : 'report' | 'gate' | 'off'
    +costPerRunHint : Record~string, number~
    +profileRules : Array~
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
  class ResumeAt {
    <<interface>>
    +attempt : number
    +previousFailure : string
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
  class RequirementState {
    <<interface>>
    +previousFailure : string
    +reviewFindings : string
    +budget : AttemptBudget
    +costUnknownSaid : boolean
    +retriedEmpty : boolean
  }
  class AttemptTally {
    <<interface>>
    +attempt : number
    +agentMs : number
    +profilesUsed : string[]
    +usageUsed : StepUsage[]
  }
  class AgentRun {
    <<interface>>
    +code : number | null
    +stdout : string
    +stderr : string
    +timedOut : boolean
  }
  class AskedQuestion {
    <<interface>>
    +text : string
    +id : string
    +change : string
    +file : string
  }
  class RunContext {
    <<interface>>
    +projectDir : string
    +baseRef : string
    +settings : HarnessSettings
    +timeoutMs : number
    +timeoutSeconds : number
    +keepWorktrees : boolean
    +force : boolean
    +resume : boolean
    +skipNotReady : boolean
    +pauseBetweenAttempts : boolean
    +budgetSeconds : number
    +maxRequirements : number
    +strictArtifacts : boolean
    +verbose : boolean
    +baseFor : (id: string)
    +mayStart : ()
    +stopReason : ()
    +stopCode : ()
    +hint : string
    +run : import('./state').RunState
  }
  class RunState {
    -packages
    -spentUsd
    -wrote
    -ledger
    -streamed
    +packagesUsedBy(requirement : string) Set~string~| undefined
    +notePackagesUsed(requirement : string, ids : string[])
    +spentUsdSoFar() number
    +addSpentUsd(usd : number)
    +agentWrote() boolean
    +markAgentWrote()
    +currentLedger()
    +ledgerWrite()
    +ledgerAttempts(attemptLog : unknown[])
    +streamResult(result : RequirementResult)
  }
  RunContext <|-- AttemptContext
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AttemptEnv --> "1" ControlRecord : controlsBefore
  RequirementState --> "1" AttemptBudget : budget
  RunContext --> "1" HarnessSettings : settings
  RunContext --> "1" RunState : run
  AttemptBudget ..> AttemptLimits
  AttemptBudget ..> BudgetSnapshot
```

</details>
