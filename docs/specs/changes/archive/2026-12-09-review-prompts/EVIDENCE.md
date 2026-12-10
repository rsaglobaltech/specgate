# Evidence — review-prompts

> Written by `specgate evidence review-prompts` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-856 — An agent that judges is told its own job

- No screenshots: `specgate doctor` says how to have the runner keep them

### The reviewer

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The reviewer
  actor A as Developer
  participant S as System
  Note over A,S: a harness gate with a `builtin:review` check
  A->>S: its reviewer is started
  S-->>A: its prompt is titled `Review REQ-NNN`, says to change no file and to answer `VERDICT: PASS` or `VERDICT: FAIL` with its reasons, carries the diff and the requirement, and has no `Implement` title and no Definition of done
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The adversary

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The adversary
  actor A as Developer
  participant S as System
  Note over A,S: a harness gate with a `builtin:adversary` check
  A->>S: its adversary is started
  S-->>A: its prompt is titled `Try to break REQ-NNN`, asks for one test and nothing else, carries the requirement, and has no `Implement` title and no Definition of done
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The advisory reviewer

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The advisory reviewer
  actor A as Developer
  participant S as System
  Note over A,S: a run with a `review_profile` whose first attempt failed the gate
  A->>S: the advisory reviewer is started before the second attempt
  S-->>A: its prompt is titled `Review REQ-NNN`, says to change no file and that what it says goes to the implementer as advice, carries why the gate rejected the previous attempt, and has no `Implement` title and no Definition of done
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
    +role : PromptRole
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
  RunContext <|-- AttemptContext
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AttemptEnv --> "1" ControlRecord : controlsBefore
  RequirementState --> "1" AttemptBudget : budget
  GateResult --> "0..*" CheckOutcome : checks
  style PromptOptions fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style HarnessRequirement fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style AgentRun fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `PromptOptions` — added `+role : PromptRole`. Changed: `HarnessRequirement` — removed `+category : string`, `+status : string`, `+title : string`, `+useCase : string`, `+use_case : string`, `+featureExists : boolean`, `+testArtifact : string`, `+test_artifact : string`, `+technicalArtifact : string`, `+technical_artifact : string`. Changed: `AgentRun` — added `+role : string`, `+status : number | null`, `+output : string`, `+used : StepUsage | null`, `+keepToLane : ()` — removed `+code : number | null`, `+stdout : string`, `+stderr : string`.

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
  RunContext <|-- AttemptContext
  AttemptContext --> "1" ResumeAt : resumeAt
  AttemptEnv --> "1" HarnessRequirement : req
  AttemptEnv --> "1" AttemptContext : ctx
  AttemptEnv --> "1" ControlRecord : controlsBefore
  RequirementState --> "1" AttemptBudget : budget
  GateResult --> "0..*" CheckOutcome : checks
```

</details>
