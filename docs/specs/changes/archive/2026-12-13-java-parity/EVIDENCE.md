# Evidence — java-parity

> Written by `specgate evidence java-parity` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-943 — A Gradle project gets the checks a Maven one gets

- No screenshots: `specgate doctor` says how to have the runner keep them

### Strict for a Gradle project with the plugins

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Strict for a Gradle project with the plugins
  actor A as Developer
  participant S as System
  Note over A,S: a build.gradle applying java, jacoco, pmd, com.github.spotbugs and info.solidsoft.pitest, and no wrapper
  A->>S: `specgate quality init --level strict` runs
  S-->>A: coverage, spotbugs, pmd and mutation run in `gradle:9.9.4-jdk21`, spotbugs and pmd reading their SARIF and mutation PIT's report
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A plugin the build lacks is written commented

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A plugin the build lacks is written commented
  actor A as Developer
  participant S as System
  Note over A,S: a build.gradle applying java and jacoco only, with a wrapper on Gradle 8.14
  A->>S: `specgate quality init --level strict` runs
  S-->>A: spotbugs, pmd and mutation are written commented, each naming its plugin and pmd naming Gradle 9.4, and coverage runs `./gradlew`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A Gradle change judged by the strict preset in Docker

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A Gradle change judged by the strict preset in Docker
  actor A as Developer
  participant S as System
  Note over A,S: a Gradle fixture with the plugins and a baseline taken, and a change adding Discount.java with a String compared with ==
  A->>S: `specgate quality run` runs
  S-->>A: spotbugs fails on Discount.java:5 only, and mutation scores only Discount's mutants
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

## REQ-944 — Every image a preset writes has an exact version

- No screenshots: `specgate doctor` says how to have the runner keep them

### No image floats

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No image floats
  actor A as Developer
  participant S as System
  Note over A,S: a Maven, a Gradle and a Node project
  A->>S: `specgate quality init --level strict` runs in each
  S-->>A: every `image:` written names an exact version, never only a major one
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

## REQ-945 — SonarQube's check runs in Docker unless told otherwise

- No screenshots: `specgate doctor` says how to have the runner keep them

### builtin:sonar alone runs in Docker

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title builtin:sonar alone runs in Docker
  actor A as Developer
  participant S as System
  Note over A,S: a check with `run: builtin:sonar` and no runner
  A->>S: the configuration is read
  S-->>A: its runner is docker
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

Changed: `CheckContext` — added `+baseKnown : boolean`, `+baseSaid : string`, `+baseRef`.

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

## REQ-946 — `config` sets a check's volumes

- No screenshots: `specgate doctor` says how to have the runner keep them

### Volumes are set, a host folder refused

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Volumes are set, a host folder refused
  actor A as Developer
  participant S as System
  Note over A,S: a check named `coverage`
  A->>S: `specgate config set checks.coverage.volumes specgate-m2:/root/.m2` runs, then with `/home/me:/data`
  S-->>A: the first writes the list, the second is refused and changes nothing
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-947 — Kotlin classes are changed classes

- No screenshots: `specgate doctor` says how to have the runner keep them

### A Kotlin file is mutated

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A Kotlin file is mutated
  actor A as Developer
  participant S as System
  Note over A,S: changed files src/main/java/com/shop/Order.java and src/main/kotlin/com/shop/Cart.kt
  A->>S: `{changed_classes}` is expanded
  S-->>A: it gives com.shop.Order and com.shop.Cart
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

Changed: `CheckContext` — added `+baseKnown : boolean`, `+baseSaid : string`, `+baseRef`.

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

## REQ-225 — The checks of a level, for the project's stack

- No before: `specgate evidence before REQ-225`
- Not delivered yet: `specgate apply REQ-225`

### Strict for a Maven project

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Strict for a Maven project
  actor A as Developer
  participant S as System
  Note over A,S: a pom.xml declaring Java 17 and no pitest-maven
  A->>S: `specgate quality init --level strict` runs
  S-->>A: the file lists secrets, dependencies, coverage, spotbugs, pmd and semgrep in Docker, the Maven ones in `maven:3.9-eclipse-temurin-17`, and mutation commented with pitest-maven named
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A Node project with pnpm and Vitest

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A Node project with pnpm and Vitest
  actor A as Developer
  participant S as System
  Note over A,S: a package.json with typescript, eslint, vitest and @vitest/coverage-v8, and a pnpm-lock.yaml
  A->>S: `specgate quality init` runs
  S-->>A: types, lint and coverage run in `node:22` after a pnpm install, coverage reads lcov, and dependencies scans pnpm-lock.yaml
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### The rest of the file is kept, the checks are not replaced unasked

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The rest of the file is kept, the checks are not replaced unasked
  actor A as Developer
  participant S as System
  Note over A,S: harness.config.yaml with test_cmd and existing checks
  A->>S: `specgate quality init` runs, then with `--force`
  S-->>A: the first is refused and changes nothing#59; the second keeps test_cmd and replaces the checks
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

## REQ-235 — Quality presets for each application folder

- No before: `specgate evidence before REQ-235`
- Not delivered yet: `specgate apply REQ-235`

### A Spring Boot API in apps/api beside a Node root

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A Spring Boot API in apps/api beside a Node root
  actor A as Developer
  participant S as System
  Note over A,S: a repository with `package.json` and `package-lock.json` at the root, and `apps/api/pom.xml` declaring Java 21
  A->>S: `specgate quality init --level strict` runs
  S-->>A: its checks include `coverage`, `spotbugs` and `pmd`, each running `cd apps/api && mvn` in `maven:3.9-eclipse-temurin-21`, coverage reads `apps/api/target/site/jacoco/jacoco.xml`, and one `semgrep` check carries both `p/java` and `p/typescript`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### The changed files of one folder

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The changed files of one folder
  actor A as Developer
  participant S as System
  Note over A,S: the changed files `apps/api/src/main/java/eu/fleet/Truck.java` and `apps/web/src/map.ts`
  A->>S: a check's command uses `{changed_classes@apps/api}` and `{changed_src@apps/web}`
  S-->>A: they become `eu.fleet.Truck` and `src/map.ts`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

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
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
  style CheckContext fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `CheckContext` — added `+baseKnown : boolean`, `+baseSaid : string`, `+baseRef`.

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
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
  HarnessSettings --> "1" QualityConfig : quality
  HarnessSettings --> "1" SandboxConfig : sandbox
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
```

</details>
