# Evidence — agent-runs-gate

> Written by `specgate evidence agent-runs-gate` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-861 — The agent's own gate, read-only

- No screenshots: `specgate doctor` says how to have the runner keep them

### A red gate, said and left as it was

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A red gate, said and left as it was
  actor A as Developer
  participant S as System
  Note over A,S: a worktree whose test for REQ-001 fails, and a derived traceability matrix the gate would refresh
  A->>S: `specgate harness gate REQ-001 --json` runs in it
  S-->>A: it exits 1 with the failing stage `test command`, its output, and `git status` and the matrix show the same as before it ran
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A green gate, the agent checks skipped

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A green gate, the agent checks skipped
  actor A as Developer
  participant S as System
  Note over A,S: a worktree whose tests for REQ-001 pass and a quality check `builtin:review`
  A->>S: `specgate harness gate REQ-001 --json` runs in it
  S-->>A: it exits 0, no agent is started, and the review check is reported skipped, with the reason that the harness runs it after the attempt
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
  class HelpRow {
    <<interface>>
    +group : string
    +icon : string
    +summary : string
    +order : number
  }
  class JsonContract {
    <<interface>>
    +key : string
    +gate : boolean
    +args : string
    +flag : string
  }
  class Subcommand {
    <<interface>>
    +name : string
    +script : string[]
    +argsFrom : number
    +help : HelpRow
    +json : JsonContract
    +mcp : string | boolean
    +mcpArg : string
    +editsContract : boolean
  }
  class Command {
    <<interface>>
    +name : string
    +script : string[]
    +subcommands : Subcommand[]
    +help : HelpRow
    +coreHelp : HelpRow
    +json : JsonContract
    +mcp : string | boolean
    +mcpArg : string
    +editsContract : boolean
  }
  class JsonContractRow {
    <<interface>>
    +command : string
    +nullShapeKey : string
    +gate : boolean
  }
  class HelpListing {
    <<interface>>
    +label : string
    +icon : string
    +summary : string
    +order : number
  }
  class HelpSection {
    <<interface>>
    +group : string
    +title : string
    +rows : HelpListing[]
  }
  GateResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  Subcommand --> "1" HelpRow : help
  Subcommand --> "1" JsonContract : json
  Command --> "0..*" Subcommand : subcommands
  Command --> "1" HelpRow : help
  Command --> "1" HelpRow : coreHelp
  Command --> "1" JsonContract : json
  HelpSection --> "0..*" HelpListing : rows
```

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
  class HelpRow {
    <<interface>>
    +group : string
    +icon : string
    +summary : string
    +order : number
  }
  class JsonContract {
    <<interface>>
    +key : string
    +gate : boolean
    +args : string
    +flag : string
  }
  class Subcommand {
    <<interface>>
    +name : string
    +script : string[]
    +argsFrom : number
    +help : HelpRow
    +json : JsonContract
    +mcp : string | boolean
    +mcpArg : string
    +editsContract : boolean
  }
  class Command {
    <<interface>>
    +name : string
    +script : string[]
    +subcommands : Subcommand[]
    +help : HelpRow
    +coreHelp : HelpRow
    +json : JsonContract
    +mcp : string | boolean
    +mcpArg : string
    +editsContract : boolean
  }
  class JsonContractRow {
    <<interface>>
    +command : string
    +nullShapeKey : string
    +gate : boolean
  }
  class HelpListing {
    <<interface>>
    +label : string
    +icon : string
    +summary : string
    +order : number
  }
  class HelpSection {
    <<interface>>
    +group : string
    +title : string
    +rows : HelpListing[]
  }
  GateResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  Subcommand --> "1" HelpRow : help
  Subcommand --> "1" JsonContract : json
  Command --> "0..*" Subcommand : subcommands
  Command --> "1" HelpRow : help
  Command --> "1" HelpRow : coreHelp
  Command --> "1" JsonContract : json
  HelpSection --> "0..*" HelpListing : rows
```

</details>

## REQ-862 — The prompt names the gate, with this specgate's path

- No screenshots: `specgate doctor` says how to have the runner keep them

### On the machine, the command with its path

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title On the machine, the command with its path
  actor A as Developer
  participant S as System
  Note over A,S: a harness run with no `sandbox:` and the agent `claude -p --permission-mode acceptEdits < {prompt_file}`
  A->>S: the prompt for REQ-001 is built and the agent command is prepared
  S-->>A: the prompt holds the gate command for REQ-001 through this specgate — `specgate` or `node` with the absolute path of its `bin/specgate.js` — no longer says not to run `specgate`, and the agent's permissions allow that command
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### In a sandbox, as before

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title In a sandbox, as before
  actor A as Developer
  participant S as System
  Note over A,S: a harness run whose `sandbox:` names a container image
  A->>S: the prompt for REQ-001 is built
  S-->>A: it does not name the gate command, and still says not to run `specgate` yourself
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
  class AttemptBudget {
    -maxCost : number
    -maxTokens : number
    -spent
    -tokens
    +requirement : string
    +AttemptBudget(requirement : string, limits : AttemptLimits)
    +limitsCost() boolean
    +add(used : StepUsage | null)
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
    +scenarioId : string
    +scenario_id : string
    +featureFile : string
    +feature_file : string
    +dependsOn : string[]
    +depends_on : string[]
  }
  class OwnCommands {
    <<interface>>
    +specgate : string
    +gate : string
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
  class PlanDocument {
    <<interface>>
    +requirements : HarnessRequirement[]
    +next_steps : Array~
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
  PlanDocument --> "0..*" HarnessRequirement : requirements
  RunContext --> "1" HarnessSettings : settings
  RunContext --> "1" RunState : run
  AttemptBudget ..> AttemptLimits
  style OwnCommands fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style HarnessRequirement fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style AgentRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `OwnCommands`. Changed: `HarnessRequirement` — removed `+category : string`, `+status : string`, `+title : string`, `+useCase : string`, `+use_case : string`, `+featureExists : boolean`, `+testArtifact : string`, `+test_artifact : string`, `+technicalArtifact : string`, `+technical_artifact : string`. Changed: `AgentRun` — added `+role : string`, `+status : number | null`, `+output : string`, `+used : StepUsage | null`, `+keepToLane : ()` — removed `+code : number | null`, `+stdout : string`, `+stderr : string`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class AttemptLimits {
    <<interface>>
    +maxCostUsd : number
    +maxTokens : number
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
  class PlanDocument {
    <<interface>>
    +requirements : HarnessRequirement[]
    +next_steps : Array~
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
  PlanDocument --> "0..*" HarnessRequirement : requirements
  RunContext --> "1" HarnessSettings : settings
  RunContext --> "1" RunState : run
  AttemptBudget ..> AttemptLimits
```

</details>
