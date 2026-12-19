# Evidence — quality-trust

> Written by `specgate evidence quality-trust` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-930 — A volume is a named volume on every platform

- No screenshots: `specgate doctor` says how to have the runner keep them

### Windows drive paths are refused

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Windows drive paths are refused
  actor A as Developer
  participant S as System
  Note over A,S: checks whose `volumes` list, one each, `c:/Users:/data`, `C:\x:/y`, `/host:/y` and `cc:/x:/y`
  A->>S: the configuration is read
  S-->>A: each is refused as a host folder, and `specgate-m2:/root/.m2` and `cache:/data:ro` are accepted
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

Changed: `CheckContext` — added `+baseKnown : boolean`.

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

## REQ-931 — SonarQube's credentials never reach a command line

- No screenshots: `specgate doctor` says how to have the runner keep them

### The helper's arguments hold no credential

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The helper's arguments hold no credential
  actor A as Developer
  participant S as System
  Note over A,S: a call to the local SonarQube with the login `admin:admin`
  A->>S: the helper process is prepared
  S-->>A: no argument contains `admin:admin`, and its standard input does
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class SonarIssue {
    <<interface>>
    +rule : string
    +component : string
    +line : number
    +severity : string
    +message : string
    +hash : string
  }
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class SonarIssue {
    <<interface>>
    +rule : string
    +component : string
    +line : number
    +severity : string
    +message : string
    +hash : string
  }
```

</details>

## REQ-932 — SonarQube's token is kept outside the project

- No screenshots: `specgate doctor` says how to have the runner keep them

### A token kept in the project moves out

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A token kept in the project moves out
  actor A as Developer
  participant S as System
  Note over A,S: a project whose `.specgate/sonar.local` holds the token `t-1`
  A->>S: the kept token is read
  S-->>A: it is `t-1`, the project's `.specgate/sonar.local` is gone, and the token is kept in a file outside the project
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class SonarIssue {
    <<interface>>
    +rule : string
    +component : string
    +line : number
    +severity : string
    +message : string
    +hash : string
  }
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class SonarIssue {
    <<interface>>
    +rule : string
    +component : string
    +line : number
    +severity : string
    +message : string
    +hash : string
  }
```

</details>

## REQ-226 — SonarQube Community in Docker, without an account

- No before: `specgate evidence before REQ-226`
- Not delivered yet: `specgate apply REQ-226`

### SonarQube's issues as SARIF

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title SonarQube's issues as SARIF
  actor A as Developer
  participant S as System
  Note over A,S: two SonarQube issues, one BLOCKER on line 5 of src/main/java/com/shop/Repo.java with a line hash, one MINOR without a line
  A->>S: they are written as SARIF
  S-->>A: they are an error and a note, in the repository's paths, the first fingerprinted by its hash
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### What the scanner is told

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title What the scanner is told
  actor A as Developer
  participant S as System
  Note over A,S: a Maven project with src/main/java, src/test/java and target/classes, and a Node project with neither
  A->>S: their scanner properties are built
  S-->>A: the first names the Java sources, tests and classes, the second the whole folder without node_modules, dist, coverage or .specgate
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A real analysis judged against the baseline

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A real analysis judged against the baseline
  actor A as Developer
  participant S as System
  Note over A,S: SPECGATE_TEST_SONAR set and Docker answering, the Maven fixture with its baseline taken by the sonar check, and a change comparing Strings with ==
  A->>S: the end checks run
  S-->>A: sonar fails on Discount.java:5 only, the fixture's own issues held back
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class App {
    <<interface>>
    +stack : Stack
    +dir : string
  }
  class SonarIssue {
    <<interface>>
    +rule : string
    +component : string
    +line : number
    +severity : string
    +message : string
    +hash : string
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
  class SonarIssue {
    <<interface>>
    +rule : string
    +component : string
    +line : number
    +severity : string
    +message : string
    +hash : string
  }
```

</details>
