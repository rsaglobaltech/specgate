# Evidence — no-silent-failures

> Written by `specgate evidence no-silent-failures` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-859 — An answer `agent ask` cannot read is asked again, then said

- No screenshots: `specgate doctor` says how to have the runner keep them

### The answer is mended when asked again

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The answer is mended when asked again
  actor A as Developer
  participant S as System
  Note over A,S: an agent that changes `spec.md` and writes `.specgate-ask.json` that is not JSON, and writes it as one JSON object when asked again
  A->>S: the person runs `agent ask`
  S-->>A: the agent runs twice, the second prompt says `.specgate-ask.json could not be read` and why, and the plan carries the mended reasons with no warning
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The answer stays unreadable

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The answer stays unreadable
  actor A as Developer
  participant S as System
  Note over A,S: an agent whose `.specgate-ask.json` is never JSON
  A->>S: the person runs `agent ask`
  S-->>A: the agent runs twice and no more, and the plan carries its change and a warning `ask_answer_unreadable` with the file, the reason and a fix
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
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
  class Parsed {
    <<interface>>
    +sub : string
    +positional : string[]
    +projectDir : string
    +opts : AskOptions
    +hunks : string[]
  }
  class PlanFile {
    <<interface>>
    +path : string
    +change : PlanChange
    +why : string
    +diff : string
  }
  class PlanUsage {
    <<interface>>
    +input : number | null
    +output : number | null
    +cost : number
  }
  class PlanAnswer {
    <<interface>>
    +id : string | null
    +request : string
    +mode : 'spec'
    +created : string
    +files : PlanFile[]
    +then : string[]
    +read : string[]
    +usage : PlanUsage
  }
  class StoredPlan {
    <<interface>>
    +schemaVersion : 1
    +id : string
    +base
  }
  class AskOptions {
    <<interface>>
    +agent : string
    +profile : string
    +req : string[]
    +files : string[]
    +mode : string
    +timeoutSeconds : number
  }
  class AgentRun {
    <<interface>>
    +code : number | null
    +stdout : string
    +stderr : string
    +timedOut : boolean
  }
  class Context {
    <<interface>>
    +requirements : Array~
    +files : string[]
    +status : Diagnostic[]
  }
  class Hunk {
    <<interface>>
    +oldStart : number
    +oldCount : number
    +lines : string[]
  }
  class AppliedRecord {
    <<interface>>
    +id : string
    +files : Array~
  }
  PlanAnswer <|-- StoredPlan
  Parsed --> "1" AskOptions : opts
  PlanAnswer --> "0..*" PlanFile : files
  PlanAnswer --> "1" PlanUsage : usage
  Context --> "0..*" Diagnostic : status
  style Hunk fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style AppliedRecord fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `Hunk`, `AppliedRecord`. Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Diagnostic {
    <<interface>>
    +message : string
    +severity : 'error' | 'warning' | 'info'
  }
  class Parsed {
    <<interface>>
    +sub : string
    +positional : string[]
    +projectDir : string
    +opts : AskOptions
    +hunks : string[]
  }
  class PlanFile {
    <<interface>>
    +path : string
    +change : PlanChange
    +why : string
    +diff : string
  }
  class PlanUsage {
    <<interface>>
    +input : number | null
    +output : number | null
    +cost : number
  }
  class PlanAnswer {
    <<interface>>
    +id : string | null
    +request : string
    +mode : 'spec'
    +created : string
    +files : PlanFile[]
    +then : string[]
    +read : string[]
    +usage : PlanUsage
  }
  class StoredPlan {
    <<interface>>
    +schemaVersion : 1
    +id : string
    +base
  }
  class AskOptions {
    <<interface>>
    +agent : string
    +profile : string
    +req : string[]
    +files : string[]
    +mode : string
    +timeoutSeconds : number
  }
  class AgentRun {
    <<interface>>
    +code : number | null
    +stdout : string
    +stderr : string
    +timedOut : boolean
  }
  class Context {
    <<interface>>
    +requirements : Array~
    +files : string[]
    +status : Diagnostic[]
  }
  PlanAnswer <|-- StoredPlan
  Parsed --> "1" AskOptions : opts
  PlanAnswer --> "0..*" PlanFile : files
  PlanAnswer --> "1" PlanUsage : usage
  Context --> "0..*" Diagnostic : status
```

</details>

## REQ-860 — The `Stop` hook lets a red gate go once told, and says so to the person

- No screenshots: `specgate doctor` says how to have the runner keep them

### The first stop on a red gate

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The first stop on a red gate
  actor A as Developer
  participant S as System
  Note over A,S: a red gate and a message of the person's not yet refused
  A->>S: the agent stops
  S-->>A: the stop is refused (exit 2) with the findings for the agent
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The second stop, still red

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The second stop, still red
  actor A as Developer
  participant S as System
  Note over A,S: a red gate and a message of the person's already refused once
  A->>S: the agent stops again
  S-->>A: the session ends (exit 0) and the hook prints `{"systemMessage": …}` saying the gate is still red, the work not finished, and the findings with their fixes
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class StopHookInput {
    <<interface>>
    +cwd : string
    +prompt_id : string
    +turn_id : string
    +hook_event_name : string
  }
  class GateDiagnostic {
    <<interface>>
    +code : string
    +message : string
    +fix : string
  }
  class GateDecision {
    <<interface>>
    +block : boolean
    +message : string
  }
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class StopHookInput {
    <<interface>>
    +cwd : string
    +prompt_id : string
    +turn_id : string
    +hook_event_name : string
  }
  class GateDiagnostic {
    <<interface>>
    +code : string
    +message : string
    +fix : string
  }
  class GateDecision {
    <<interface>>
    +block : boolean
    +message : string
  }
```

</details>
