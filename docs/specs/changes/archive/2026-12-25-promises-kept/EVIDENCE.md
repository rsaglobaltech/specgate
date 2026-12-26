# Evidence — promises-kept

> Written by `specgate evidence promises-kept` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1025 — A folder with source files has code, whatever its build file

- No before: `specgate evidence before REQ-1025`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A Python project with requirements.txt

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A Python project with requirements.txt
  actor A as Developer
  participant S as System
  Note over A,S: a repository with `app.py` and a `requirements.txt`, and no `pyproject.toml`
  A->>S: `specgate init --yes` runs
  S-->>A: the folder is adopted in place, no other folder is created, and `AGENTS.md` states Python
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Source files with no build file

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Source files with no build file
  actor A as Developer
  participant S as System
  Note over A,S: a repository with source files and no build file of any kind
  A->>S: `specgate init --yes` runs
  S-->>A: the folder is adopted in place, and `AGENTS.md` states the stack as `TBD` or the language recognised
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A new project asked for

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A new project asked for
  actor A as Developer
  participant S as System
  Note over A,S: the repository of SCN-1025a
  A->>S: `specgate init --yes --new --dry-run` runs
  S-->>A: it says it would create a new project
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A folder with no code

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A folder with no code
  actor A as Developer
  participant S as System
  Note over A,S: a folder with only a `README.md`
  A->>S: `specgate init --yes` runs
  S-->>A: it creates the project it creates today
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
  class InitProjectCommand {
    +execute() Promise~void~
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
  BaseCommand <|-- InitProjectCommand
  ICommand <|.. BaseCommand
  style InitProjectCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `InitProjectCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class InitProjectCommand {
    +execute() Promise~void~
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
  BaseCommand <|-- InitProjectCommand
  ICommand <|.. BaseCommand
```

</details>

## REQ-1024 — The strict scan reads the project's own language

- No before: `specgate evidence before REQ-1024`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A Python project gets the rules of Python

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A Python project gets the rules of Python
  actor A as Developer
  participant S as System
  Note over A,S: a project with `app.py` and a `pyproject.toml`
  A->>S: the Developer runs `specgate quality init --level strict`
  S-->>A: the command of its semgrep check names the rules of Python, and not those of TypeScript or React
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Two languages in one repository

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Two languages in one repository
  actor A as Developer
  participant S as System
  Note over A,S: a repository with a Maven application and scripts in Python
  A->>S: the Developer runs `specgate quality init --level strict`
  S-->>A: one semgrep check names the rules of Java and those of Python
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A language with no rules

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A language with no rules
  actor A as Developer
  participant S as System
  Note over A,S: a project whose only source files are in Haskell
  A->>S: the Developer runs `specgate quality init --level strict`
  S-->>A: it writes no semgrep check, and lists semgrep under `Not on`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A Node project keeps its command

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A Node project keeps its command
  actor A as Developer
  participant S as System
  Note over A,S: a Node project with TypeScript files alone
  A->>S: the Developer runs `specgate quality init --level strict`
  S-->>A: the command of its semgrep check is the one of REQ-1008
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

## REQ-1026 — A gate that no longer blocks in CI is a weakened control

- No before: `specgate evidence before REQ-1026`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The gate's step goes on when it fails

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The gate's step goes on when it fails
  actor A as Developer
  participant S as System
  Note over A,S: main with the workflow `ci init` writes, and a branch that adds `continue-on-error: true` to the gate's step
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: the gate fails with `controls_changed_on_branch`, naming the workflow and `continue-on-error`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A command that always succeeds

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A command that always succeeds
  actor A as Developer
  participant S as System
  Note over A,S: a GitLab project whose branch changes `specgate check` to `specgate check || true`
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: the gate fails with `controls_changed_on_branch`, naming `.gitlab-ci.yml`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The gate removed from CI

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The gate removed from CI
  actor A as Developer
  participant S as System
  Note over A,S: a branch that deletes the only workflow that runs the gate
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: the gate fails with `controls_changed_on_branch`, naming that workflow
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Ordinary work on CI

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Ordinary work on CI
  actor A as Developer
  participant S as System
  Note over A,S: a branch that updates the Node version of that workflow, adds a job of its own with `continue-on-error: true` and moves the gate to another workflow
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: the gate says nothing of the CI files
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### An approved change names the file

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title An approved change names the file
  actor A as Developer
  participant S as System
  Note over A,S: the branch of SCN-1026a, with an approved change whose design names the workflow
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: it is reported as a warning, and the gate passes
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Gate {
    <<interface>>
    +loose : string | null
  }
  class BranchChange {
    <<interface>>
    +code : 'contract_changed_on_branch' | 'controls_changed_on_branch'
    +severity : 'error' | 'warning'
    +what : string
    +target : string
    +by : string
  }
  class ApprovedChange {
    <<interface>>
    +id : string
    +archived : boolean
    +text : string
    +delta : string
  }
  style Gate fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BranchChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ApprovedChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `Gate`, `BranchChange`, `ApprovedChange`.

New since the base.
