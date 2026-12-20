# Evidence — harness-trust

> Written by `specgate evidence harness-trust` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-972 — Resuming a branch with nothing left to resume

- No before: `specgate evidence before REQ-972`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The branch is already merged

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The branch is already merged
  actor A as Agent
  participant S as System
  Note over A,S: harness/REQ-000 ended at attempt 3 of 3, is merged into the base, and the base has a newer commit
  A->>S: a tool runs `specgate harness run --req REQ-000 --resume`
  S-->>A: the branch is recreated and the agent starts at attempt 1 with the newer commit
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The attempts are spent

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The attempts are spent
  actor A as Agent
  participant S as System
  Note over A,S: harness/REQ-000 ended at attempt 3 of 3 and is not merged
  A->>S: a tool runs `specgate harness run --req REQ-000 --resume --max-attempts 3`
  S-->>A: no agent starts, the branch does not move, and the result names `--max-attempts 4` and `--force`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### An attempt is left

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An attempt is left
  actor A as Agent
  participant S as System
  Note over A,S: harness/REQ-000 ended at attempt 2 and is not merged
  A->>S: a tool runs `specgate harness run --req REQ-000 --resume --max-attempts 3`
  S-->>A: the agent starts at attempt 3 on that branch
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class RunLock {
    <<interface>>
    +pid : number
    +started : number
    +startedMs : number
    +reqs : string[]
  }
  class StopAnswer {
    <<interface>>
    +stop
    +status : Diagnostic[]
  }
  class Pause {
    <<interface>>
    +requirement : string
    +attempt : number
    +stage : string
    +since : number
  }
  RunContext <|-- AttemptContext
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AttemptEnv --> "1" ControlRecord : controlsBefore
  RequirementState --> "1" AttemptBudget : budget
  RunContext --> "1" HarnessSettings : settings
  StopAnswer --> "0..*" Diagnostic : status
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style HarnessSettings fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style HarnessRequirement fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style AgentRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `HarnessSettings` — added `+protectedPathsExtra : string[]`. Changed: `HarnessRequirement` — removed `+category : string`, `+status : string`, `+title : string`, `+useCase : string`, `+use_case : string`, `+featureExists : boolean`, `+testArtifact : string`, `+test_artifact : string`, `+technicalArtifact : string`, `+technical_artifact : string`. Changed: `AgentRun` — added `+role : string`, `+status : number | null`, `+output : string`, `+used : StepUsage | null`, `+keepToLane : ()` — removed `+code : number | null`, `+stdout : string`, `+stderr : string`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class RunLock {
    <<interface>>
    +pid : number
    +started : number
    +startedMs : number
    +reqs : string[]
  }
  class StopAnswer {
    <<interface>>
    +stop
    +status : Diagnostic[]
  }
  class Pause {
    <<interface>>
    +requirement : string
    +attempt : number
    +stage : string
    +since : number
  }
  RunContext <|-- AttemptContext
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AttemptEnv --> "1" ControlRecord : controlsBefore
  RequirementState --> "1" AttemptBudget : budget
  RunContext --> "1" HarnessSettings : settings
  StopAnswer --> "0..*" Diagnostic : status
```

</details>

## REQ-973 — The CI file of every provider is protected

- No before: `specgate evidence before REQ-973`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Every provider

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Every provider
  actor A as Agent
  participant S as System
  Note over A,S: the files `ci init` writes for each provider
  A->>S: an attempt edits or creates any of them
  S-->>A: it is a violation naming that file
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A new pipeline in a GitLab project

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A new pipeline in a GitLab project
  actor A as Agent
  participant S as System
  Note over A,S: a project with the default protected paths and an agent that creates `.gitlab-ci.yml`
  A->>S: a tool runs `specgate harness run --req REQ-000`
  S-->>A: the attempt fails with `agent_touched_protected_path` naming `.gitlab-ci.yml`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class WriteScopeChanges {
    <<interface>>
    +modified : readonly string[]
    +added : readonly string[]
  }
  class WriteScopeRules {
    <<interface>>
    +protectedPaths : readonly string[]
    +allowPaths : readonly string[]
  }
  class WriteScopeViolation {
    <<interface>>
    +path : string
    +pattern : string
  }
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class WriteScopeChanges {
    <<interface>>
    +modified : readonly string[]
    +added : readonly string[]
  }
  class WriteScopeRules {
    <<interface>>
    +protectedPaths : readonly string[]
    +allowPaths : readonly string[]
  }
  class WriteScopeViolation {
    <<interface>>
    +path : string
    +pattern : string
  }
```

</details>

## REQ-974 — Protecting more paths without losing the defaults

- No before: `specgate evidence before REQ-974`
- No screenshots: `specgate doctor` says how to have the runner keep them

### One more path

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title One more path
  actor A as Agent
  participant S as System
  Note over A,S: `protected_paths_extra: ["infra/**"]` and an agent that edits `infra/main.tf` and `CLAUDE.md`
  A->>S: a tool runs `specgate harness run --req REQ-000`
  S-->>A: the attempt fails naming both files
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A list that drops the defaults

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A list that drops the defaults
  actor A as Agent
  participant S as System
  Note over A,S: `protected_paths: [.gitlab-ci.yml]`
  A->>S: a person runs `specgate harness doctor`
  S-->>A: it warns that `CLAUDE.md` and the other defaults are left out, and names `protected_paths_extra`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class HarnessConfig {
    +FILENAME$
    +DEFAULT_SETTINGS : HarnessSettings$
    +settings : HarnessSettings
    +HarnessConfig(settings : HarnessSettings)
    +merge(fileConfig : Partial~HarnessSettings~| null, cliArgs : Partial~HarnessSettings~)$ HarnessConfig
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
    +runs : 'all'
  }
  class WriteScopeChanges {
    <<interface>>
    +modified : readonly string[]
    +added : readonly string[]
  }
  class WriteScopeRules {
    <<interface>>
    +protectedPaths : readonly string[]
    +allowPaths : readonly string[]
  }
  class WriteScopeViolation {
    <<interface>>
    +path : string
    +pattern : string
  }
  class Route {
    <<interface>>
    +requirement : string
    +module : string | null
    +profile : string | null
    +agent : string
  }
  class AgentCheck {
    <<interface>>
    +agent : string
    +usedBy : string[]
    +program : string
    +installed : boolean
    +answered : boolean | null
    +reason : string | null
    +fix : string | null
    +credential
  }
  class AgentRouting {
    <<interface>>
    +rules : Array~
    +agents : Record~string, string~
    +defaultAgent : string
    +draftAgent : string | null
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
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  HarnessConfig --> "1" HarnessSettings : settings
  QualityConfig --> "0..*" QualityCheck : checks
  RunContext --> "1" HarnessSettings : settings
  RunContext --> "1" RunState : run
  style HarnessSettings fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style HarnessConfig fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style SandboxConfig fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `HarnessSettings` — added `+protectedPathsExtra : string[]`. Changed: `HarnessConfig` — `merge()` rewritten. Changed: `SandboxConfig` — added `+runs : 'all'`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class HarnessConfig {
    +FILENAME$
    +DEFAULT_SETTINGS : HarnessSettings$
    +settings : HarnessSettings
    +HarnessConfig(settings : HarnessSettings)
    +merge(fileConfig : Partial~HarnessSettings~| null, cliArgs : Partial~HarnessSettings~)$ HarnessConfig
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
  class WriteScopeChanges {
    <<interface>>
    +modified : readonly string[]
    +added : readonly string[]
  }
  class WriteScopeRules {
    <<interface>>
    +protectedPaths : readonly string[]
    +allowPaths : readonly string[]
  }
  class WriteScopeViolation {
    <<interface>>
    +path : string
    +pattern : string
  }
  class Route {
    <<interface>>
    +requirement : string
    +module : string | null
    +profile : string | null
    +agent : string
  }
  class AgentCheck {
    <<interface>>
    +agent : string
    +usedBy : string[]
    +program : string
    +installed : boolean
    +answered : boolean | null
    +reason : string | null
    +fix : string | null
    +credential
  }
  class AgentRouting {
    <<interface>>
    +rules : Array~
    +agents : Record~string, string~
    +defaultAgent : string
    +draftAgent : string | null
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
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  HarnessConfig --> "1" HarnessSettings : settings
  QualityConfig --> "0..*" QualityCheck : checks
  RunContext --> "1" HarnessSettings : settings
  RunContext --> "1" RunState : run
```

</details>

## REQ-975 — The project's commands in the sandbox

- No before: `specgate evidence before REQ-975`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Nothing on the host

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Nothing on the host
  actor A as Agent
  participant S as System
  Note over A,S: a project with a setup, architecture, test and scenario command, a principle with `run=`, a local check and an adversary, and `runs: all`
  A->>S: a tool runs `specgate harness run --req REQ-004`
  S-->>A: the requirement passes and each of those commands ran in the sandbox, none on the host
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Without the setting

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Without the setting
  actor A as Agent
  participant S as System
  Note over A,S: the same project without `runs`
  A->>S: a tool runs `specgate harness run --req REQ-004`
  S-->>A: the agent ran in the sandbox and the commands on the host
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A chain

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A chain
  actor A as Agent
  participant S as System
  Note over A,S: the same project with `runs: all`
  A->>S: a tool runs `specgate harness run --chain --req REQ-004`
  S-->>A: the gate after the merge ran in the sandbox too, and no worktree is left
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A new command key

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A new command key
  actor A as Agent
  participant S as System
  Note over A,S: the command keys `harness.config.yaml` reads
  A->>S: a key is added that no test places
  S-->>A: the suite fails
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
    +protectedPathsExtra : string[]
    +allowPaths : string[]
    +messageReport : string
    +e2eDir : string
    +appUrl : string
    +drift : 'report' | 'gate' | 'off'
    +costPerRunHint : Record~string, number~
    +profileRules : Array~
  }
  class QualityConfig {
    <<interface>>
    +level : 'basic' | 'strict' | 'custom' | ''
    +diffCoverage : number | null
    +mutationScore : number | null
    +checks : QualityCheck[]
    +commitTypes : string[]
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
    +runs : 'all'
  }
  class SandboxInputs {
    <<interface>>
    +worktree : string
    +mounts : string[]
    +env : string[]
    +user : string | null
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
  class LineOptions {
    <<interface>>
    +env : readonly string[]
    +mounts : readonly string[]
    +timeoutMs : number
  }
  class CommandPlace {
    <<interface>>
    +line(command : string, opts : LineOptions)* string
    +missing()* string | null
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
  class ScenarioVerdict {
    <<interface>>
    +ok : boolean
    +command : string
    +ms : number
    +output : string
    +failed : string[]
  }
  class SteeringResult {
    <<interface>>
    +principles
    +findings : Diagnostic[]
  }
  PublishOutcome <|-- RequirementResult
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  SteeringResult --> "0..*" Diagnostic : findings
  CommandPlace ..> LineOptions
  style LineOptions fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CommandPlace fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style HarnessSettings fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style SandboxConfig fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `LineOptions`, `CommandPlace`. Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `HarnessSettings` — added `+protectedPathsExtra : string[]`. Changed: `SandboxConfig` — added `+runs : 'all'`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class QualityConfig {
    <<interface>>
    +level : 'basic' | 'strict' | 'custom' | ''
    +diffCoverage : number | null
    +mutationScore : number | null
    +checks : QualityCheck[]
    +commitTypes : string[]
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
  class SandboxInputs {
    <<interface>>
    +worktree : string
    +mounts : string[]
    +env : string[]
    +user : string | null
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
  class ScenarioVerdict {
    <<interface>>
    +ok : boolean
    +command : string
    +ms : number
    +output : string
    +failed : string[]
  }
  class SteeringResult {
    <<interface>>
    +principles
    +findings : Diagnostic[]
  }
  PublishOutcome <|-- RequirementResult
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  SteeringResult --> "0..*" Diagnostic : findings
```

</details>

## REQ-976 — No sandbox, no command

- No before: `specgate evidence before REQ-976`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The sandbox cannot be made

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The sandbox cannot be made
  actor A as Agent
  participant S as System
  Note over A,S: `runs: all` and an `sbx` that refuses to create a sandbox
  A->>S: a tool runs `specgate harness run --req REQ-004`
  S-->>A: it fails with the reason sbx gave, and no command ran
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The sandbox is gone before the gate

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The sandbox is gone before the gate
  actor A as Agent
  participant S as System
  Note over A,S: a worktree whose sandbox was removed
  A->>S: the gate runs
  S-->>A: it stops at `sandbox`, names the sandbox, and no command ran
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
  class LineOptions {
    <<interface>>
    +env : readonly string[]
    +mounts : readonly string[]
    +timeoutMs : number
  }
  class CommandPlace {
    <<interface>>
    +line(command : string, opts : LineOptions)* string
    +missing()* string | null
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
  CommandPlace ..> LineOptions
  style LineOptions fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CommandPlace fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `LineOptions`, `CommandPlace`.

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
