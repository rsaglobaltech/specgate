# Evidence — harness-prompt-red-test

> Written by `specgate evidence harness-prompt-red-test` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-855 — An old red test is repaired, not left

- No screenshots: `specgate doctor` says how to have the runner keep them

### The exception stated

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The exception stated
  actor A as Developer
  participant S as System
  Note over A,S: any requirement the harness hands to an agent
  A->>S: the harness builds the prompt
  S-->>A: the prompt says that the gate runs the whole test suite and that an older red test is repaired in its code within this attempt, not by changing that test or the specification
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The scope kept otherwise

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The scope kept otherwise
  actor A as Developer
  participant S as System
  Note over A,S: any requirement the harness hands to an agent
  A->>S: the harness builds the prompt
  S-->>A: the prompt asks the agent to keep to the files the requirement, and such a repair, need, and no longer says "Do not touch unrelated files" with no exception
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
```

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
```

</details>
