# Evidence — faster-delivery

> Written by `specgate evidence faster-delivery` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-965 — A lite change asks only for its story and its delta

- No screenshots: `specgate doctor` says how to have the runner keep them

### A lite change

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A lite change
  actor A as Agent
  participant S as System
  Note over A,S: a project with a capability utm
  A->>S: a person runs `specgate propose tiny-tweak --capability utm`
  S-->>A: the change holds change.yaml, discover.md and specs/utm/spec.md, and no design.md or tasks.md
  S-->>A: `specgate change validate tiny-tweak` reports no finding about a missing design
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A full change

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A full change
  actor A as Agent
  participant S as System
  Note over A,S: a project with a capability utm
  A->>S: a person runs `specgate propose big-one --capability utm --full`
  S-->>A: the change holds design.md and tasks.md besides discover.md and the delta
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
  class ChangeLayer {
    <<interface>>
    +id : LayerId
    +file : string
    +owner : 'product' | 'architect' | 'developer'
    +purpose : string
  }
  class AcceptanceCriterion {
    <<interface>>
    +id : string
    +text : string
  }
  class LayerFiles {
    <<interface>>
    +changeId : string
    +discover : string | null
    +discoverFile : string
    +design : string | null
    +tasks : string | null
    +rigor : string
    +deltas : string
  }
  class WorkspaceRepo {
    <<interface>>
    +name : string
    +path : string
    +url : string
    +role : WorkspaceRole
    +capabilities : string[]
  }
  class WorkspaceConfig {
    <<interface>>
    +name : string
    +repos : WorkspaceRepo[]
  }
  class ArtifactStateEntry {
    <<interface>>
    +id : string
    +owner : string
    +outputPath : string
    +status : 'done' | 'ready' | 'blocked' | 'skipped'
    +requires : string[]
    +missingDeps : string[]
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
  class LoadedWorkspace {
    <<interface>>
    +dir : string
    +config : WorkspaceConfig
    +dirs : Record~string, string~
  }
  class MemberRequirements {
    <<interface>>
    +total : number
    +done : number
    +pending : number
    +ids : string[]
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  ICommand <|.. BaseCommand
  WorkspaceConfig --> "0..*" WorkspaceRepo : repos
  LoadedWorkspace --> "1" WorkspaceConfig : config
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class ChangeLayer {
    <<interface>>
    +id : LayerId
    +file : string
    +owner : 'product' | 'architect' | 'developer'
    +purpose : string
  }
  class AcceptanceCriterion {
    <<interface>>
    +id : string
    +text : string
  }
  class LayerFiles {
    <<interface>>
    +changeId : string
    +discover : string | null
    +discoverFile : string
    +design : string | null
    +tasks : string | null
    +rigor : string
    +deltas : string
  }
  class WorkspaceRepo {
    <<interface>>
    +name : string
    +path : string
    +url : string
    +role : WorkspaceRole
    +capabilities : string[]
  }
  class WorkspaceConfig {
    <<interface>>
    +name : string
    +repos : WorkspaceRepo[]
  }
  class ArtifactStateEntry {
    <<interface>>
    +id : string
    +owner : string
    +outputPath : string
    +status : 'done' | 'ready' | 'blocked' | 'skipped'
    +requires : string[]
    +missingDeps : string[]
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
  class LoadedWorkspace {
    <<interface>>
    +dir : string
    +config : WorkspaceConfig
    +dirs : Record~string, string~
  }
  class MemberRequirements {
    <<interface>>
    +total : number
    +done : number
    +pending : number
    +ids : string[]
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CliCommand
  ICommand <|.. BaseCommand
  WorkspaceConfig --> "0..*" WorkspaceRepo : repos
  LoadedWorkspace --> "1" WorkspaceConfig : config
```

</details>

## REQ-966 — Every instruction of a change in one answer

- No screenshots: `specgate doctor` says how to have the runner keep them

### All at once

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title All at once
  actor A as Agent
  participant S as System
  Note over A,S: a project whose only open change is tiny-tweak, at lite rigor
  A->>S: an agent runs `specgate change instructions --json`
  S-->>A: `all` lists the artefacts discover, specs and apply, each for tiny-tweak
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Several changes open

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Several changes open
  actor A as Agent
  participant S as System
  Note over A,S: a project with an open change old-one whose requirements are all applied, and an open change new-one whose are not
  A->>S: an agent runs `specgate change instructions specs`
  S-->>A: the instructions are those of new-one
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The proposal of a layered change

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The proposal of a layered change
  actor A as Agent
  participant S as System
  Note over A,S: a project whose only open change is layered
  A->>S: an agent runs `specgate change instructions proposal`
  S-->>A: it answers with the instructions for discover
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class Stage {
    <<interface>>
    +summary : string
    +rules : string[]
    +nextCommand : string
  }
  class Instructions {
    <<interface>>
    +change : string
    +artifact : string
    +kind : 'stage' | 'artifact'
    +summary : string
    +outputPath : string | null
    +state : string
    +requires : string[]
    +unlocks : string[]
    +template : string | null
    +rules : string[]
    +context : InstructionContext
    +nextCommand : string
  }
  class InstructionContext {
    <<interface>>
    +stack : string
    +proposal : string
    +reservedReqRange : string[]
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
  class PetView {
    <<interface>>
    +name : string
    +stage : Stage
    +mood : Mood
    +phrase : string
    +next : string
    +reason : string
    +health : number | null
    +fed : number
    +calm : number
    +streak : number
    +total : number
    +done : number
    +waiting : number
    +daysSinceCheck : number | null
  }
  QualityCheck --> "1" Stage : when
  Instructions --> "1" InstructionContext : context
  CheckOutcome --> "1" Stage : when
  PetView --> "1" Stage : stage
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class Stage {
    <<interface>>
    +summary : string
    +rules : string[]
    +nextCommand : string
  }
  class Instructions {
    <<interface>>
    +change : string
    +artifact : string
    +kind : 'stage' | 'artifact'
    +summary : string
    +outputPath : string | null
    +state : string
    +requires : string[]
    +unlocks : string[]
    +template : string | null
    +rules : string[]
    +context : InstructionContext
    +nextCommand : string
  }
  class InstructionContext {
    <<interface>>
    +stack : string
    +proposal : string
    +reservedReqRange : string[]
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
  class PetView {
    <<interface>>
    +name : string
    +stage : Stage
    +mood : Mood
    +phrase : string
    +next : string
    +reason : string
    +health : number | null
    +fed : number
    +calm : number
    +streak : number
    +total : number
    +done : number
    +waiting : number
    +daysSinceCheck : number | null
  }
  QualityCheck --> "1" Stage : when
  Instructions --> "1" InstructionContext : context
  CheckOutcome --> "1" Stage : when
  PetView --> "1" Stage : stage
```

</details>

## REQ-967 — The same suite on the same code is not run again

- No screenshots: `specgate doctor` says how to have the runner keep them

### Only a change's document changed

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Only a change's document changed
  actor A as Agent
  participant S as System
  Note over A,S: a project whose suite passed in the last `specgate check`
  A->>S: discover.md of an open change is edited and `specgate check` runs again
  S-->>A: the tests are not run, and the tests stage passes with `suite_cached`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The code changed

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The code changed
  actor A as Agent
  participant S as System
  Note over A,S: a project whose suite passed in the last `specgate check`
  A->>S: a source file is edited and `specgate check` runs again
  S-->>A: the suite runs
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A failed run

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A failed run
  actor A as Agent
  participant S as System
  Note over A,S: a project whose suite failed in the last `specgate check`
  A->>S: `specgate check` runs again on the same code
  S-->>A: the suite runs
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class MatrixLinks {
    <<interface>>
    +requirement : string
    +feature : string | null
    +tests : readonly string[]
    +code : readonly string[]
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
  class GateStage {
    <<interface>>
    +stage : StageName
    +name : string
    +gate : boolean
    +command : string | null
    +result : StageResult
    +ms : number | null
    +findings : Diagnostic[]
  }
  class Node {
    <<interface>>
    +deps : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class Closure {
    <<interface>>
    +files : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class ImportGraph {
    -nodes
    -installed
    -closures
    +projectDir : string
    +files : ReadonlySet~string~
    +ImportGraph(projectDir : string, files : ReadonlySet~string~)
    -isInstalled(name : string) boolean
    -node(rel : string) Node | null
    +closure(rel : string) Closure
    +importedBy(tests : readonly string[]) Map~string, string[]~
  }
  class LastCheck {
    <<interface>>
    +schemaVersion : 1
    +ranAt : string
    +commit : string | null
    +branch : string | null
    +dirty : boolean | null
    +passed : boolean
    +ci : boolean
    +stages : GateStage[]
    +selection : TestSelection
    +status : Diagnostic[]
  }
  class CacheDoc {
    <<interface>>
    +schemaVersion : 1
    +key : string
    +tests : Record~string
  }
  class TestCache {
    -hashes
    -everySource : string | null
    -codeOfRequirement
    -requirementsOfTest
    -doc : CacheDoc
    -key : string
    +projectDir : string
    +files : ReadonlySet~string~
    +graph : ImportGraph
    +TestCache(projectDir : string, command : string, files : ReadonlySet~string~, graph : ImportGraph, rows : readonly MatrixLinks[], fullOn : readonly string[])
    -read(projectDir : string)$ CacheDoc | null
    -hash(rel : string) string
    -allSources() string
    +fingerprint(test : string) string
    +cached(tests : readonly string[]) string[]
    +snapshot(tests : readonly string[]) Map~string, string~
    +record(ran : ReadonlyMap~string, string~, passed : boolean, now)
  }
  class TestSelection {
    <<interface>>
    +mode : 'affected' | 'full'
    +reason : string
    +base : string | null
    +changed : string[]
    +requirements : string[]
    +tests : string[]
    +cached : string[]
    +command : string | null
  }
  class TestPlan {
    <<interface>>
    +selection : TestSelection
    +command : string | null
    +findings : Diagnostic[]
    +done : (passed: boolean)
  }
  GateStage --> "0..*" Diagnostic : findings
  LastCheck --> "0..*" GateStage : stages
  LastCheck --> "1" TestSelection : selection
  LastCheck --> "0..*" Diagnostic : status
  TestCache --> "1" CacheDoc : doc
  TestCache --> "1" ImportGraph : graph
  TestPlan --> "1" TestSelection : selection
  TestPlan --> "0..*" Diagnostic : findings
  ImportGraph ..> Node
  ImportGraph ..> Closure
  TestCache ..> MatrixLinks
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style GateStage fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `GateStage` — added `+stage : StageName`, `+result : StageResult`, `+findings : Diagnostic[]` — removed `+stage : 'ids' | 'changes' | 'validate' | 'architecture' | 'tests' | 'quality'`, `+result : 'passed' | 'failed' | 'skipped' | 'not run'`, `+findings : Finding[]`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class MatrixLinks {
    <<interface>>
    +requirement : string
    +feature : string | null
    +tests : readonly string[]
    +code : readonly string[]
  }
  class Diagnostic {
    <<interface>>
    +message : string
    +severity : 'error' | 'warning' | 'info'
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
  class Node {
    <<interface>>
    +deps : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class Closure {
    <<interface>>
    +files : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class ImportGraph {
    -nodes
    -installed
    -closures
    +projectDir : string
    +files : ReadonlySet~string~
    +ImportGraph(projectDir : string, files : ReadonlySet~string~)
    -isInstalled(name : string) boolean
    -node(rel : string) Node | null
    +closure(rel : string) Closure
    +importedBy(tests : readonly string[]) Map~string, string[]~
  }
  class LastCheck {
    <<interface>>
    +schemaVersion : 1
    +ranAt : string
    +commit : string | null
    +branch : string | null
    +dirty : boolean | null
    +passed : boolean
    +ci : boolean
    +stages : GateStage[]
    +selection : TestSelection
    +status : Diagnostic[]
  }
  class CacheDoc {
    <<interface>>
    +schemaVersion : 1
    +key : string
    +tests : Record~string
  }
  class TestCache {
    -hashes
    -everySource : string | null
    -codeOfRequirement
    -requirementsOfTest
    -doc : CacheDoc
    -key : string
    +projectDir : string
    +files : ReadonlySet~string~
    +graph : ImportGraph
    +TestCache(projectDir : string, command : string, files : ReadonlySet~string~, graph : ImportGraph, rows : readonly MatrixLinks[], fullOn : readonly string[])
    -read(projectDir : string)$ CacheDoc | null
    -hash(rel : string) string
    -allSources() string
    +fingerprint(test : string) string
    +cached(tests : readonly string[]) string[]
    +snapshot(tests : readonly string[]) Map~string, string~
    +record(ran : ReadonlyMap~string, string~, passed : boolean, now)
  }
  class TestSelection {
    <<interface>>
    +mode : 'affected' | 'full'
    +reason : string
    +base : string | null
    +changed : string[]
    +requirements : string[]
    +tests : string[]
    +cached : string[]
    +command : string | null
  }
  class TestPlan {
    <<interface>>
    +selection : TestSelection
    +command : string | null
    +findings : Diagnostic[]
    +done : (passed: boolean)
  }
  LastCheck --> "0..*" GateStage : stages
  LastCheck --> "1" TestSelection : selection
  LastCheck --> "0..*" Diagnostic : status
  TestCache --> "1" CacheDoc : doc
  TestCache --> "1" ImportGraph : graph
  TestPlan --> "1" TestSelection : selection
  TestPlan --> "0..*" Diagnostic : findings
  ImportGraph ..> Node
  ImportGraph ..> Closure
  TestCache ..> MatrixLinks
```

</details>

## REQ-968 — The delivered scenarios run together

- No screenshots: `specgate doctor` says how to have the runner keep them

### Every scenario passes

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Every scenario passes
  actor A as Agent
  participant S as System
  Note over A,S: a project with three delivered requirements with scenarios and a bdd_cmd with `{tags}`
  A->>S: `specgate check` runs
  S-->>A: the scenario command runs once, with the tags `@REQ-001 or @REQ-002 or @REQ-003`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### One requirement's scenarios fail

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title One requirement's scenarios fail
  actor A as Agent
  participant S as System
  Note over A,S: a project with three delivered requirements, one of whose scenarios fails
  A->>S: `specgate check` runs
  S-->>A: the gate fails naming that requirement only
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
  class MatrixLinks {
    <<interface>>
    +requirement : string
    +feature : string | null
    +tests : readonly string[]
    +code : readonly string[]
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
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
  }
  class AgentDocument {
    <<interface>>
    +status : Diagnostic[]
  }
  class AgentIo {
    <<interface>>
    +json : boolean
    +emit(payload : AgentDocument, renderHuman : ())*
    +emitAndGate(payload : AgentDocument, renderHuman : ())*
    +fail(nullShape : AgentDocument, diags : Diagnostic[])* never
    +usage(nullShape : AgentDocument, diags : Diagnostic[])* never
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
  class Node {
    <<interface>>
    +deps : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class Closure {
    <<interface>>
    +files : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class ImportGraph {
    -nodes
    -installed
    -closures
    +projectDir : string
    +files : ReadonlySet~string~
    +ImportGraph(projectDir : string, files : ReadonlySet~string~)
    -isInstalled(name : string) boolean
    -node(rel : string) Node | null
    +closure(rel : string) Closure
    +importedBy(tests : readonly string[]) Map~string, string[]~
  }
  class ScenarioVerdict {
    <<interface>>
    +ok : boolean
    +command : string
    +ms : number
    +output : string
    +failed : string[]
  }
  class CacheDoc {
    <<interface>>
    +schemaVersion : 1
    +key : string
    +tests : Record~string
  }
  class TestCache {
    -hashes
    -everySource : string | null
    -codeOfRequirement
    -requirementsOfTest
    -doc : CacheDoc
    -key : string
    +projectDir : string
    +files : ReadonlySet~string~
    +graph : ImportGraph
    +TestCache(projectDir : string, command : string, files : ReadonlySet~string~, graph : ImportGraph, rows : readonly MatrixLinks[], fullOn : readonly string[])
    -read(projectDir : string)$ CacheDoc | null
    -hash(rel : string) string
    -allSources() string
    +fingerprint(test : string) string
    +cached(tests : readonly string[]) string[]
    +snapshot(tests : readonly string[]) Map~string, string~
    +record(ran : ReadonlyMap~string, string~, passed : boolean, now)
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  TestCache --> "1" CacheDoc : doc
  TestCache --> "1" ImportGraph : graph
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  ImportGraph ..> Node
  ImportGraph ..> Closure
  TestCache ..> MatrixLinks
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `CheckCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class MatrixLinks {
    <<interface>>
    +requirement : string
    +feature : string | null
    +tests : readonly string[]
    +code : readonly string[]
  }
  class Diagnostic {
    <<interface>>
    +message : string
    +severity : 'error' | 'warning' | 'info'
  }
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
  }
  class AgentDocument {
    <<interface>>
    +status : Diagnostic[]
  }
  class AgentIo {
    <<interface>>
    +json : boolean
    +emit(payload : AgentDocument, renderHuman : ())*
    +emitAndGate(payload : AgentDocument, renderHuman : ())*
    +fail(nullShape : AgentDocument, diags : Diagnostic[])* never
    +usage(nullShape : AgentDocument, diags : Diagnostic[])* never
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
  class Node {
    <<interface>>
    +deps : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class Closure {
    <<interface>>
    +files : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class ImportGraph {
    -nodes
    -installed
    -closures
    +projectDir : string
    +files : ReadonlySet~string~
    +ImportGraph(projectDir : string, files : ReadonlySet~string~)
    -isInstalled(name : string) boolean
    -node(rel : string) Node | null
    +closure(rel : string) Closure
    +importedBy(tests : readonly string[]) Map~string, string[]~
  }
  class ScenarioVerdict {
    <<interface>>
    +ok : boolean
    +command : string
    +ms : number
    +output : string
    +failed : string[]
  }
  class CacheDoc {
    <<interface>>
    +schemaVersion : 1
    +key : string
    +tests : Record~string
  }
  class TestCache {
    -hashes
    -everySource : string | null
    -codeOfRequirement
    -requirementsOfTest
    -doc : CacheDoc
    -key : string
    +projectDir : string
    +files : ReadonlySet~string~
    +graph : ImportGraph
    +TestCache(projectDir : string, command : string, files : ReadonlySet~string~, graph : ImportGraph, rows : readonly MatrixLinks[], fullOn : readonly string[])
    -read(projectDir : string)$ CacheDoc | null
    -hash(rel : string) string
    -allSources() string
    +fingerprint(test : string) string
    +cached(tests : readonly string[]) string[]
    +snapshot(tests : readonly string[]) Map~string, string~
    +record(ran : ReadonlyMap~string, string~, passed : boolean, now)
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CheckCommand
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  TestCache --> "1" CacheDoc : doc
  TestCache --> "1" ImportGraph : graph
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  ImportGraph ..> Node
  ImportGraph ..> Closure
  TestCache ..> MatrixLinks
```

</details>
