# Evidence — honest-baseline

> Written by `specgate evidence honest-baseline` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-940 — A baseline only shrinks unless a check is accepted

- No screenshots: `specgate doctor` says how to have the runner keep them

### A new finding is not recorded by a plain re-take

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A new finding is not recorded by a plain re-take
  actor A as Developer
  participant S as System
  Note over A,S: a baseline whose list for `semgrep` holds the findings A and B, and a SARIF now reporting B and C
  A->>S: `specgate quality baseline` runs
  S-->>A: the list for `semgrep` holds only B, and the output says one kept, one fixed and one new not recorded, naming `--accept semgrep`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Accepting a check records it whole

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Accepting a check records it whole
  actor A as Developer
  participant S as System
  Note over A,S: the same baseline and SARIF
  A->>S: `specgate quality baseline --accept semgrep` runs
  S-->>A: the list for `semgrep` holds B and C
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
  class Finding {
    <<interface>>
    +rule : string
    +level : string
    +path : string
    +line : number
    +message : string
    +fingerprint : string
    +formerly : string
  }
  class Baseline {
    <<interface>>
    +version : 1
    +checks : Record~string, string[]~
  }
  class DoctorCommand {
    -findings : Finding[]
    +const
    -ok(check : string, detail : string)
    -warn(check : string, detail : string, fix : string)
    -recordError(check : string, detail : string, fix : string)
    -walk(dir : string) string[]
    -readIfExists(p : string) string | null
    -describeInstall()
    -checkEnvironment()
    -checkStructure(dir : string)
    -readSpecTree(dir : string) string | null
    -checkTraceability(dir : string)
    +if(spec)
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
  class BriefData {
    <<interface>>
    +exists : boolean
    +markdown : string
    +findings : Finding[]
  }
  class StatusAnswer {
    <<interface>>
    +schemaVersion : 1
    +projectDir : string
    +total : number
    +pending : number
    +counts : Record~string, number~
    +orphanFeatures : string[]
    +packs : unknown[]
    +requirements : Array~
    +brief
    +nextCommand : string | null
    +status : Finding[]
  }
  class QuestionsAnswer {
    <<interface>>
    +questions
    +status : Finding[]
  }
  class MatrixAnswer {
    <<interface>>
    +matrix
    +status : Finding[]
  }
  class ReportAnswer {
    <<interface>>
    +schemaVersion : 1
    +projectDir : string
    +total : number
    +implemented : number
    +pending : number
    +implementedPct : number
    +byCategory : Record~string, number~
    +needsTest : string[]
    +orphanFeatures : string[]
    +specops : unknown
    +requirements : Array~Record~string, unknown~&
    +declaredValues : unknown
    +coverage
    +capability : string
    +status : Finding[]
  }
  class GateStage {
    <<interface>>
    +stage : 'ids' | 'changes' | 'validate' | 'architecture' | 'tests' | 'quality'
    +name : string
    +gate : boolean
    +command : string | null
    +result : 'passed' | 'failed' | 'skipped' | 'not run'
    +ms : number | null
    +findings : Finding[]
  }
  class LastCheckAnswer {
    <<interface>>
    +lastCheck
    +status : Finding[]
  }
  class HarnessStopAnswer {
    <<interface>>
    +stop
    +status : Finding[]
  }
  class ChangeAnswer {
    <<interface>>
    +change
    +status : Finding[]
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- DoctorCommand
  BaseCommand <|-- QualityCommand
  ICommand <|.. BaseCommand
  DoctorCommand --> "0..*" Finding : findings
  BriefData --> "0..*" Finding : findings
  StatusAnswer --> "0..*" Finding : status
  QuestionsAnswer --> "0..*" Finding : status
  MatrixAnswer --> "0..*" Finding : status
  ReportAnswer --> "0..*" Finding : status
  GateStage --> "0..*" Finding : findings
  LastCheckAnswer --> "0..*" Finding : status
  HarnessStopAnswer --> "0..*" Finding : status
  ChangeAnswer --> "0..*" Finding : status
  style Finding fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Baseline fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style QualityCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Finding` — added `+rule : string`, `+level : string`, `+path : string`, `+fingerprint : string`, `+formerly : string` — removed `+severity : 'error' | 'warning' | 'info'`, `+code : string`, `+target : string`, `+fix : string`, `+file : string`. Changed: `Baseline` — added `+version : 1`, `+checks : Record~string, string[]~` — removed `+version : string`, `+items : string[]`. Changed: `QualityCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class Finding {
    <<interface>>
    +severity : 'error' | 'warning' | 'info'
    +code : string
    +message : string
    +target : string
    +fix : string
    +file : string
    +line : number
  }
  class Baseline {
    <<interface>>
    +version : string
    +items : string[]
  }
  class DoctorCommand {
    -findings : Finding[]
    +const
    -ok(check : string, detail : string)
    -warn(check : string, detail : string, fix : string)
    -recordError(check : string, detail : string, fix : string)
    -walk(dir : string) string[]
    -readIfExists(p : string) string | null
    -describeInstall()
    -checkEnvironment()
    -checkStructure(dir : string)
    -readSpecTree(dir : string) string | null
    -checkTraceability(dir : string)
    +if(spec)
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
  class BriefData {
    <<interface>>
    +exists : boolean
    +markdown : string
    +findings : Finding[]
  }
  class StatusAnswer {
    <<interface>>
    +schemaVersion : 1
    +projectDir : string
    +total : number
    +pending : number
    +counts : Record~string, number~
    +orphanFeatures : string[]
    +packs : unknown[]
    +requirements : Array~
    +brief
    +nextCommand : string | null
    +status : Finding[]
  }
  class QuestionsAnswer {
    <<interface>>
    +questions
    +status : Finding[]
  }
  class MatrixAnswer {
    <<interface>>
    +matrix
    +status : Finding[]
  }
  class ReportAnswer {
    <<interface>>
    +schemaVersion : 1
    +projectDir : string
    +total : number
    +implemented : number
    +pending : number
    +implementedPct : number
    +byCategory : Record~string, number~
    +needsTest : string[]
    +orphanFeatures : string[]
    +specops : unknown
    +requirements : Array~Record~string, unknown~&
    +declaredValues : unknown
    +coverage
    +capability : string
    +status : Finding[]
  }
  class GateStage {
    <<interface>>
    +stage : 'ids' | 'changes' | 'validate' | 'architecture' | 'tests' | 'quality'
    +name : string
    +gate : boolean
    +command : string | null
    +result : 'passed' | 'failed' | 'skipped' | 'not run'
    +ms : number | null
    +findings : Finding[]
  }
  class LastCheckAnswer {
    <<interface>>
    +lastCheck
    +status : Finding[]
  }
  class HarnessStopAnswer {
    <<interface>>
    +stop
    +status : Finding[]
  }
  class ChangeAnswer {
    <<interface>>
    +change
    +status : Finding[]
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- DoctorCommand
  BaseCommand <|-- QualityCommand
  ICommand <|.. BaseCommand
  DoctorCommand --> "0..*" Finding : findings
  BriefData --> "0..*" Finding : findings
  StatusAnswer --> "0..*" Finding : status
  QuestionsAnswer --> "0..*" Finding : status
  MatrixAnswer --> "0..*" Finding : status
  ReportAnswer --> "0..*" Finding : status
  GateStage --> "0..*" Finding : findings
  LastCheckAnswer --> "0..*" Finding : status
  HarnessStopAnswer --> "0..*" Finding : status
  ChangeAnswer --> "0..*" Finding : status
```

</details>

## REQ-941 — A finding keeps its fingerprint when its file is renamed

- No screenshots: `specgate doctor` says how to have the runner keep them

### A renamed file's debt passes

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A renamed file's debt passes
  actor A as Developer
  participant S as System
  Note over A,S: a baseline holding a finding of src/old.js, and src/old.js renamed to src/new.js since the base with the flagged line unchanged
  A->>S: the check runs
  S-->>A: the finding in src/new.js is in the baseline and the check passes
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A tool's `fingerprints` are read

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A tool's `fingerprints` are read
  actor A as Developer
  participant S as System
  Note over A,S: a SARIF result with `fingerprints` and no `partialFingerprints`
  A->>S: it is read
  S-->>A: its fingerprint is built from the tool's `fingerprints`, not from the line's text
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
  class Finding {
    <<interface>>
    +rule : string
    +level : string
    +path : string
    +line : number
    +message : string
    +fingerprint : string
    +formerly : string
  }
  class Baseline {
    <<interface>>
    +version : 1
    +checks : Record~string, string[]~
  }
  class Stage {
    <<interface>>
    +summary : string
    +rules : string[]
    +nextCommand : string
  }
  class DoctorCommand {
    -findings : Finding[]
    +const
    -ok(check : string, detail : string)
    -warn(check : string, detail : string, fix : string)
    -recordError(check : string, detail : string, fix : string)
    -walk(dir : string) string[]
    -readIfExists(p : string) string | null
    -describeInstall()
    -checkEnvironment()
    -checkStructure(dir : string)
    -readSpecTree(dir : string) string | null
    -checkTraceability(dir : string)
    +if(spec)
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
  class BriefData {
    <<interface>>
    +exists : boolean
    +markdown : string
    +findings : Finding[]
  }
  class StatusAnswer {
    <<interface>>
    +schemaVersion : 1
    +projectDir : string
    +total : number
    +pending : number
    +counts : Record~string, number~
    +orphanFeatures : string[]
    +packs : unknown[]
    +requirements : Array~
    +brief
    +nextCommand : string | null
    +status : Finding[]
  }
  class QuestionsAnswer {
    <<interface>>
    +questions
    +status : Finding[]
  }
  class MatrixAnswer {
    <<interface>>
    +matrix
    +status : Finding[]
  }
  HarnessSettings --> "1" QualityConfig : quality
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
  DoctorCommand --> "0..*" Finding : findings
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  BriefData --> "0..*" Finding : findings
  StatusAnswer --> "0..*" Finding : status
  QuestionsAnswer --> "0..*" Finding : status
  MatrixAnswer --> "0..*" Finding : status
  style CheckContext fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Finding fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style Baseline fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `CheckContext` — added `+baseKnown : boolean`, `+renamed : Record~string, string~`, `+baseSaid : string`, `+baseRef`. Changed: `Finding` — added `+rule : string`, `+level : string`, `+path : string`, `+fingerprint : string`, `+formerly : string` — removed `+severity : 'error' | 'warning' | 'info'`, `+code : string`, `+target : string`, `+fix : string`, `+file : string`. Changed: `Baseline` — added `+version : 1`, `+checks : Record~string, string[]~` — removed `+version : string`, `+items : string[]`.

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
  class Finding {
    <<interface>>
    +severity : 'error' | 'warning' | 'info'
    +code : string
    +message : string
    +target : string
    +fix : string
    +file : string
    +line : number
  }
  class Baseline {
    <<interface>>
    +version : string
    +items : string[]
  }
  class Stage {
    <<interface>>
    +summary : string
    +rules : string[]
    +nextCommand : string
  }
  class DoctorCommand {
    -findings : Finding[]
    +const
    -ok(check : string, detail : string)
    -warn(check : string, detail : string, fix : string)
    -recordError(check : string, detail : string, fix : string)
    -walk(dir : string) string[]
    -readIfExists(p : string) string | null
    -describeInstall()
    -checkEnvironment()
    -checkStructure(dir : string)
    -readSpecTree(dir : string) string | null
    -checkTraceability(dir : string)
    +if(spec)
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
  class BriefData {
    <<interface>>
    +exists : boolean
    +markdown : string
    +findings : Finding[]
  }
  class StatusAnswer {
    <<interface>>
    +schemaVersion : 1
    +projectDir : string
    +total : number
    +pending : number
    +counts : Record~string, number~
    +orphanFeatures : string[]
    +packs : unknown[]
    +requirements : Array~
    +brief
    +nextCommand : string | null
    +status : Finding[]
  }
  class QuestionsAnswer {
    <<interface>>
    +questions
    +status : Finding[]
  }
  class MatrixAnswer {
    <<interface>>
    +matrix
    +status : Finding[]
  }
  HarnessSettings --> "1" QualityConfig : quality
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
  DoctorCommand --> "0..*" Finding : findings
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  BriefData --> "0..*" Finding : findings
  StatusAnswer --> "0..*" Finding : status
  QuestionsAnswer --> "0..*" Finding : status
  MatrixAnswer --> "0..*" Finding : status
```

</details>

## REQ-942 — A coverage report is matched by full path

- No screenshots: `specgate doctor` says how to have the runner keep them

### Two files named alike are measured apart

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Two files named alike are measured apart
  actor A as Developer
  participant S as System
  Note over A,S: a change to src/a/index.ts and src/b/index.ts and an LCOV report of both where only src/a/index.ts's changed lines ran
  A->>S: coverage is measured
  S-->>A: src/b/index.ts's lines are named uncovered and src/a/index.ts's are not
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### An ambiguous entry is not guessed

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An ambiguous entry is not guessed
  actor A as Developer
  participant S as System
  Note over A,S: a change to src/a/index.ts and src/b/index.ts and a Cobertura report with one entry named index.ts
  A->>S: coverage is measured
  S-->>A: neither file takes that entry, and both are named as not in the report
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ProbeOutcome {
    <<interface>>
    +ran : boolean
    +broke : boolean
    +detail : string
    +wrote : readonly string[]
  }
  class LineCoverage {
    <<interface>>
    +executable : Set~number~
    +covered : Set~number~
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
  PublishOutcome <|-- RequirementResult
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "1" ProbeOutcome : adversarial
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
  style LineCoverage fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `LineCoverage` — added `+executable : Set~number~`, `+covered : Set~number~` — removed `+percent : number`, `+covered : number`, `+total : number`, `+tool : 'lcov' | 'istanbul' | 'cobertura' | 'jacoco'`, `+file : string`, `+measuredAt : string`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ProbeOutcome {
    <<interface>>
    +ran : boolean
    +broke : boolean
    +detail : string
    +wrote : readonly string[]
  }
  class LineCoverage {
    <<interface>>
    +percent : number
    +covered : number
    +total : number
    +tool : 'lcov' | 'istanbul' | 'cobertura' | 'jacoco'
    +file : string
    +measuredAt : string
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
  PublishOutcome <|-- RequirementResult
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "1" ProbeOutcome : adversarial
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
```

</details>

## REQ-222 — Only the findings a change adds fail the gate

- No before: `specgate evidence before REQ-222`
- Not delivered yet: `specgate apply REQ-222`

### Debt in the baseline passes, a new finding fails

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Debt in the baseline passes, a new finding fails
  actor A as Developer
  participant S as System
  Note over A,S: a check whose SARIF reports one finding in src/a.js, and a baseline taken with it
  A->>S: a second finding appears in src/a.js and the check runs
  S-->>A: it fails naming only the new one, as `src/a.js:<line> [rule] message`, and says one is in the baseline
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Moved code is not new code

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Moved code is not new code
  actor A as Developer
  participant S as System
  Note over A,S: the baselined finding's line moved two lines down, its text unchanged
  A->>S: the check runs
  S-->>A: it passes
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
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- QualityCommand
  ICommand <|.. BaseCommand
```

</details>

## REQ-223 — The tests run the lines a change touched

- No before: `specgate evidence before REQ-223`
- Not delivered yet: `specgate apply REQ-223`

### Below the threshold, the uncovered lines are named

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Below the threshold, the uncovered lines are named
  actor A as Developer
  participant S as System
  Note over A,S: `diff_coverage: 80`, a change that adds five executable lines to src/a.js, and an LCOV report where a test ran three of them
  A->>S: the check runs
  S-->>A: it fails with 60%, naming the two lines no test ran
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### JaCoCo's package paths match the repository's

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title JaCoCo's package paths match the repository's
  actor A as Developer
  participant S as System
  Note over A,S: a change to src/main/java/com/shop/Order.java and a JaCoCo report of com/shop/Order.java where every changed line ran
  A->>S: the check runs
  S-->>A: it passes with 100%
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ProbeOutcome {
    <<interface>>
    +ran : boolean
    +broke : boolean
    +detail : string
    +wrote : readonly string[]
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
  PublishOutcome <|-- RequirementResult
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "1" ProbeOutcome : adversarial
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ProbeOutcome {
    <<interface>>
    +ran : boolean
    +broke : boolean
    +detail : string
    +wrote : readonly string[]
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
  PublishOutcome <|-- RequirementResult
  GateResult --> "0..*" CheckOutcome : checks
  RequirementResult --> "1" WaitingForAnswer : waitingForAnswer
  RequirementResult --> "1" ProbeOutcome : adversarial
  RequirementResult --> "0..*" CheckOutcome : checks
  CheckOutcome --> "1" Stage : when
```

</details>
