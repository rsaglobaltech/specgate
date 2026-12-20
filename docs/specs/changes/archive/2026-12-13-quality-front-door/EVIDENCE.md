# Evidence — quality-front-door

> Written by `specgate evidence quality-front-door` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-950 — A generated file is never mutated

- No screenshots: `specgate doctor` says how to have the runner keep them

### A coverage report left behind is not mutated

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A coverage report left behind is not mutated
  actor A as Developer
  participant S as System
  Note over A,S: changed files src/shipping.ts, coverage/lcov-report/sorter.js and apps/web/dist/main.js
  A->>S: `{changed_src}` is expanded
  S-->>A: it gives src/shipping.ts only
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
    +renamed : Record~string, string~
    +baseSaid : string
    +baseRef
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
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
  style CheckContext fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `CheckContext` — added `+baseKnown : boolean`, `+renamed : Record~string, string~`, `+baseSaid : string`, `+baseRef`.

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
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
```

</details>

## REQ-951 — Stryker runs with the project's test runner

- No screenshots: `specgate doctor` says how to have the runner keep them

### Vitest with its Stryker runner

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Vitest with its Stryker runner
  actor A as Developer
  participant S as System
  Note over A,S: a package.json with vitest, @stryker-mutator/core and @stryker-mutator/vitest-runner
  A->>S: `specgate quality init --level strict` runs
  S-->>A: the mutation check runs `stryker run` with `--testRunner vitest`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The runner plugin is missing

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The runner plugin is missing
  actor A as Developer
  participant S as System
  Note over A,S: a package.json with vitest and @stryker-mutator/core only
  A->>S: `specgate quality init --level strict` runs
  S-->>A: the mutation check is written commented, naming @stryker-mutator/vitest-runner
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
```

</details>

## REQ-952 — A failed install says why

- No screenshots: `specgate doctor` says how to have the runner keep them

### The install keeps its errors

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The install keeps its errors
  actor A as Developer
  participant S as System
  Note over A,S: a Node project with a package-lock.json, one with a pnpm-lock.yaml and one with a yarn.lock
  A->>S: `specgate quality init` runs in each
  S-->>A: no install command carries `--silent` or `--reporter=silent`, and npm and pnpm print errors only
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
```

</details>

## REQ-258 — The quality reports are not committed

- No screenshots: `specgate doctor` says how to have the runner keep them

### A run after init

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A run after init
  actor A as Developer
  participant S as System
  Note over A,S: a project where `specgate quality init` ran and its result is committed
  A->>S: a quality run writes `.specgate/quality/osv.sarif`
  S-->>A: `.gitignore` lists `.specgate/quality/`, the report is not shown by `git status`, and `.specgate/quality-baseline.json` is not ignored
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class QualityCommand {
    +execute()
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
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
  class ProfileView {
    <<interface>>
    +name : string
    +agent : string
    +default : boolean
    +costHint : number | null
    +streams : boolean
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- QualityCommand
  ICommand <|.. BaseCommand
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
  class QualityCommand {
    +execute()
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
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
  class ProfileView {
    <<interface>>
    +name : string
    +agent : string
    +default : boolean
    +costHint : number | null
    +streams : boolean
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- QualityCommand
  ICommand <|.. BaseCommand
```

</details>
