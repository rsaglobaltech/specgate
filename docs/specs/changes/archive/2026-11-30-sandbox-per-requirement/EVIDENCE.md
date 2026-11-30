# Evidence — sandbox-per-requirement

> Written by `specgate evidence sandbox-per-requirement` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-829 — A sandbox of its own for each requirement

- No before: `specgate evidence before REQ-829`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Two requirements, two sandboxes, none left

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Two requirements, two sandboxes, none left
  actor A as Developer
  participant S as System
  Note over A,S: `sandbox: { engine: sbx, kit: opencode, scope: requirement, setup: "touch .installed" }`, and REQ-006 and REQ-007 of ausleihe in change draft-ausleihe pending
  A->>S: the Developer runs `specgate harness run --req REQ-006 --req REQ-007`
  S-->>A: `sg-draft-ausleihe-req-006` and `sg-draft-ausleihe-req-007` were created, `touch .installed` ran once in each, each agent ran in its own sandbox, and after the run sbx has neither, their rules are gone and `.harness/sandboxes.json` records none
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Kept for the worktree kept

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Kept for the worktree kept
  actor A as Developer
  participant S as System
  Note over A,S: the same configuration
  A->>S: the Developer runs `specgate harness run --req REQ-006 --keep-worktrees`
  S-->>A: `sg-draft-ausleihe-req-006` is still in sbx and still recorded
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
  class KeySpec {
    <<interface>>
    +key : string
    +description : string
    +values : string[] | null
    +pattern : string | null
    +default : Value | null
    +file : string
    +kind : 'string' | 'number' | 'boolean' | 'names'
    +check : (value: string, projectDir: string)
  }
  class ResolvedKey {
    <<interface>>
    +spec : KeySpec
    +name : string | null
    +yaml : boolean
  }
  class CatalogEntry {
    <<interface>>
    +key : string
    +description : string
    +values : string[] | null
    +pattern : string | null
    +default : Value | null
    +current : Value | null
    +file : string
  }
  class Refusal {
    <<interface>>
    +message : string
    +fix : string
  }
  class SandboxRecord {
    <<interface>>
    +name : string
    +change : string
    +module : string
    +requirement : string
    +template : string
    +kit : string
    +workspace : string
    +created : string
    +rules : Array~
    +kitHosts : string[]
    +setUp : boolean
  }
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  ResolvedKey --> "1" KeySpec : spec
  style SandboxConfig fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style SandboxRecord fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `SandboxConfig` — added `+scope : SandboxScope`, `+template : string`. Changed: `SandboxRecord` — added `+requirement : string`, `+template : string`.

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
  }
  class SandboxInputs {
    <<interface>>
    +worktree : string
    +mounts : string[]
    +env : string[]
    +user : string | null
  }
  class KeySpec {
    <<interface>>
    +key : string
    +description : string
    +values : string[] | null
    +pattern : string | null
    +default : Value | null
    +file : string
    +kind : 'string' | 'number' | 'boolean' | 'names'
    +check : (value: string, projectDir: string)
  }
  class ResolvedKey {
    <<interface>>
    +spec : KeySpec
    +name : string | null
    +yaml : boolean
  }
  class CatalogEntry {
    <<interface>>
    +key : string
    +description : string
    +values : string[] | null
    +pattern : string | null
    +default : Value | null
    +current : Value | null
    +file : string
  }
  class Refusal {
    <<interface>>
    +message : string
    +fix : string
  }
  class SandboxRecord {
    <<interface>>
    +name : string
    +change : string
    +module : string
    +kit : string
    +workspace : string
    +created : string
    +rules : Array~
    +kitHosts : string[]
    +setUp : boolean
  }
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  ResolvedKey --> "1" KeySpec : spec
```

</details>

## REQ-830 — Sandboxes made from a template

- No before: `specgate evidence before REQ-830`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Made from the saved template

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Made from the saved template
  actor A as Developer
  participant S as System
  Note over A,S: `sandbox: { engine: sbx, kit: opencode, template: "specgate-kit:1" }`, and REQ-006 pending
  A->>S: the Developer runs `specgate harness run --req REQ-006`
  S-->>A: sbx was asked to create `sg-draft-ausleihe-ausleihe` with `-t specgate-kit:1 --pull never` and the kit opencode, and the record names the template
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
  class KeySpec {
    <<interface>>
    +key : string
    +description : string
    +values : string[] | null
    +pattern : string | null
    +default : Value | null
    +file : string
    +kind : 'string' | 'number' | 'boolean' | 'names'
    +check : (value: string, projectDir: string)
  }
  class ResolvedKey {
    <<interface>>
    +spec : KeySpec
    +name : string | null
    +yaml : boolean
  }
  class CatalogEntry {
    <<interface>>
    +key : string
    +description : string
    +values : string[] | null
    +pattern : string | null
    +default : Value | null
    +current : Value | null
    +file : string
  }
  class Refusal {
    <<interface>>
    +message : string
    +fix : string
  }
  class SandboxRecord {
    <<interface>>
    +name : string
    +change : string
    +module : string
    +requirement : string
    +template : string
    +kit : string
    +workspace : string
    +created : string
    +rules : Array~
    +kitHosts : string[]
    +setUp : boolean
  }
  class SbxSecrets {
    <<interface>>
    +services : string[]
    +customHosts : string[]
  }
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  ResolvedKey --> "1" KeySpec : spec
  style SbxSecrets fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style SandboxConfig fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style SandboxRecord fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `SbxSecrets`. Changed: `SandboxConfig` — added `+scope : SandboxScope`, `+template : string`. Changed: `SandboxRecord` — added `+requirement : string`, `+template : string`.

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
  }
  class SandboxInputs {
    <<interface>>
    +worktree : string
    +mounts : string[]
    +env : string[]
    +user : string | null
  }
  class KeySpec {
    <<interface>>
    +key : string
    +description : string
    +values : string[] | null
    +pattern : string | null
    +default : Value | null
    +file : string
    +kind : 'string' | 'number' | 'boolean' | 'names'
    +check : (value: string, projectDir: string)
  }
  class ResolvedKey {
    <<interface>>
    +spec : KeySpec
    +name : string | null
    +yaml : boolean
  }
  class CatalogEntry {
    <<interface>>
    +key : string
    +description : string
    +values : string[] | null
    +pattern : string | null
    +default : Value | null
    +current : Value | null
    +file : string
  }
  class Refusal {
    <<interface>>
    +message : string
    +fix : string
  }
  class SandboxRecord {
    <<interface>>
    +name : string
    +change : string
    +module : string
    +kit : string
    +workspace : string
    +created : string
    +rules : Array~
    +kitHosts : string[]
    +setUp : boolean
  }
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  ResolvedKey --> "1" KeySpec : spec
```

</details>

## REQ-831 — The doctor checks each agent's credential for the sandboxes

- No before: `specgate evidence before REQ-831`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Codex ready, Claude without its credential

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Codex ready, Claude without its credential
  actor A as Developer
  participant S as System
  Note over A,S: `sandbox: { engine: sbx, kit: shell }`, a profile whose agent is `codex exec …` and a default agent `claude -p …`, and sbx holding only the global service secret `openai`
  A->>S: the Developer runs `specgate harness doctor --no-probe --json`
  S-->>A: the codex agent shows the credential `openai` held, and the claude agent shows `anthropic` missing and failed, with the fix `sbx secret set anthropic`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class SbxSecrets {
    <<interface>>
    +services : string[]
    +customHosts : string[]
  }
  style SbxSecrets fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style AgentCheck fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `SbxSecrets`. Changed: `AgentCheck` — added `+credential`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  }
  class AgentRouting {
    <<interface>>
    +rules : Array~
    +agents : Record~string, string~
    +defaultAgent : string
    +draftAgent : string | null
  }
```

</details>
