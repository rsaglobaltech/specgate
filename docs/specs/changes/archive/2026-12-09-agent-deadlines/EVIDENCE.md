# Evidence — agent-deadlines

> Written by `specgate evidence agent-deadlines` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-857 — Every agent specgate starts has a time limit

- No screenshots: `specgate doctor` says how to have the runner keep them

### A drafting agent hangs

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A drafting agent hangs
  actor A as Developer
  participant S as System
  Note over A,S: `SPECGATE_AGENT_TIMEOUT=1` and a drafting agent that writes outside its change and then never returns
  A->>S: specgate runs it
  S-->>A: it ends within seconds as failed, says the agent was stopped at its 1 s limit and names `SPECGATE_AGENT_TIMEOUT`, and the file outside the change is put back
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### `change author` with an agent that hangs

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title `change author` with an agent that hangs
  actor A as Developer
  participant S as System
  Note over A,S: `SPECGATE_AGENT_TIMEOUT=1` and an agent that never returns
  A->>S: the person runs `specgate change author <id> --artifact discover --agent …`
  S-->>A: it exits 1 within seconds, saying the agent was stopped at its 1 s limit and naming `SPECGATE_AGENT_TIMEOUT`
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
  class ConfinedRun {
    <<interface>>
    +ok : boolean
    +problem : 'no_git' | 'agent_failed' | 'agent_timed_out'
    +detail : string
    +wrote : string[]
    +reverted : string[]
    +kept : string
  }
  class DraftingMark {
    <<interface>>
    +pid : number
    +started : number
    +ended : number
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
  class HarnessInterrupted {
    +HarnessInterrupted()
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  ICommand <|.. BaseCommand
  style ConfinedRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `ConfinedRun` — added `+problem : 'no_git' | 'agent_failed' | 'agent_timed_out'` — removed `+problem : 'no_git' | 'agent_failed'`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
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
  class ConfinedRun {
    <<interface>>
    +ok : boolean
    +problem : 'no_git' | 'agent_failed'
    +detail : string
    +wrote : string[]
    +reverted : string[]
    +kept : string
  }
  class DraftingMark {
    <<interface>>
    +pid : number
    +started : number
    +ended : number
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
  class HarnessInterrupted {
    +HarnessInterrupted()
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  ICommand <|.. BaseCommand
```

</details>

## REQ-858 — The harness agent is told its limits

- No screenshots: `specgate doctor` says how to have the runner keep them

### A first attempt with a budget

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A first attempt with a budget
  actor A as Developer
  participant S as System
  Note over A,S: a harness run with `max_attempts: 2`, `timeouts: { agent: 300 }` and `max_cost_usd: 5`
  A->>S: the agent of the first attempt is started
  S-->>A: its prompt has `#35;#35; Your limits` saying 300 seconds, attempt 1 of 2, and $5.00 with $0.00 spent
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### No budget set

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No budget set
  actor A as Developer
  participant S as System
  Note over A,S: a harness run with no `max_cost_usd` and no `max_tokens`
  A->>S: the agent is started
  S-->>A: its prompt states the time and the attempt, and no budget
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class PromptRequirement {
    <<interface>>
    +requirement : string
    +scenarioId : string
    +scenario_id : string
    +category : string
    +featureFile : string
    +feature_file : string
    +testArtifact : string
    +test_artifact : string
    +technicalArtifact : string
    +technical_artifact : string
    +status : string
  }
  class PromptOptions {
    <<interface>>
    +e2eDir : string
    +promptPrefix : string
    +limits
    +hint : string
    +previousFailure : string
    +reviewFindings : string
    +attempt : number
    +maxAttempts : number
    +featureContent : string | null
    +aiRulesContent : string | null
    +rulesFile : string
    +stageRules : string[]
    +decisionRights : string | null
    +withPrecedents : boolean
    +precedent
    +requirementText : string
    +otherScenarios : Array~
  }
  class AgentPrompt {
    -limitLines(l : NonNullable~PromptOptions['limits']~)$ string
    -section(title : string, body : string)$ string
  }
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
  RunContext <|-- AttemptContext
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AttemptEnv --> "1" ControlRecord : controlsBefore
  RequirementState --> "1" AttemptBudget : budget
  AgentPrompt ..> PromptOptions
  AttemptBudget ..> AttemptLimits
  AttemptBudget ..> BudgetSnapshot
  style BudgetSnapshot fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style PromptOptions fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style AgentPrompt fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style AttemptBudget fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style HarnessRequirement fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style AgentRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `BudgetSnapshot`. Changed: `PromptOptions` — added `+limits`. Changed: `AgentPrompt` — added `-limitLines(l : NonNullable~PromptOptions['limits']~)$ string`. Changed: `AttemptBudget` — added `+snapshot() BudgetSnapshot`. Changed: `HarnessRequirement` — removed `+category : string`, `+status : string`, `+title : string`, `+useCase : string`, `+use_case : string`, `+featureExists : boolean`, `+testArtifact : string`, `+test_artifact : string`, `+technicalArtifact : string`, `+technical_artifact : string`. Changed: `AgentRun` — added `+role : string`, `+status : number | null`, `+output : string`, `+used : StepUsage | null`, `+keepToLane : ()` — removed `+code : number | null`, `+stdout : string`, `+stderr : string`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class PromptRequirement {
    <<interface>>
    +requirement : string
    +scenarioId : string
    +scenario_id : string
    +category : string
    +featureFile : string
    +feature_file : string
    +testArtifact : string
    +test_artifact : string
    +technicalArtifact : string
    +technical_artifact : string
    +status : string
  }
  class PromptOptions {
    <<interface>>
    +e2eDir : string
    +promptPrefix : string
    +hint : string
    +previousFailure : string
    +reviewFindings : string
    +attempt : number
    +maxAttempts : number
    +featureContent : string | null
    +aiRulesContent : string | null
    +rulesFile : string
    +stageRules : string[]
    +decisionRights : string | null
    +withPrecedents : boolean
    +precedent
    +requirementText : string
    +otherScenarios : Array~
  }
  class AgentPrompt {
    -section(title : string, body : string)$ string
  }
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
  RunContext <|-- AttemptContext
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AttemptEnv --> "1" ControlRecord : controlsBefore
  RequirementState --> "1" AttemptBudget : budget
  AttemptBudget ..> AttemptLimits
```

</details>
