# Evidence — front-door-help

> Written by `specgate evidence front-door-help` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-107 — The default help shows four verbs

- No screenshots: `specgate doctor` says how to have the runner keep them

### A new developer reads the help

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A new developer reads the help
  actor A as Developer
  participant S as System
  Note over A,S: a project initialised with `specgate init --yes`
  A->>S: the developer runs `specgate --help`
  S-->>A: the developer sees exactly 6 commands: `init`#59; `propose`, `apply`, `status`, `archive`#59; `check`
  S-->>A: a last line naming `specgate --help --all`
  S-->>A: `specgate --help --all` still lists `draft`, `done`, `change` and every other command
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class HelpRow {
    <<interface>>
    +group : string
    +icon : string
    +summary : string
    +order : number
  }
  class JsonContract {
    <<interface>>
    +key : string
    +gate : boolean
    +args : string
    +flag : string
  }
  class Subcommand {
    <<interface>>
    +name : string
    +script : string[]
    +argsFrom : number
    +help : HelpRow
    +json : JsonContract
    +mcp : string | boolean
    +mcpArg : string
    +editsContract : boolean
  }
  class Command {
    <<interface>>
    +name : string
    +script : string[]
    +subcommands : Subcommand[]
    +help : HelpRow
    +coreHelp : HelpRow
    +json : JsonContract
    +mcp : string | boolean
    +mcpArg : string
    +editsContract : boolean
  }
  class JsonContractRow {
    <<interface>>
    +command : string
    +nullShapeKey : string
    +gate : boolean
  }
  class HelpListing {
    <<interface>>
    +label : string
    +icon : string
    +summary : string
    +order : number
  }
  class HelpSection {
    <<interface>>
    +group : string
    +title : string
    +rows : HelpListing[]
  }
  Subcommand --> "1" HelpRow : help
  Subcommand --> "1" JsonContract : json
  Command --> "0..*" Subcommand : subcommands
  Command --> "1" HelpRow : help
  Command --> "1" HelpRow : coreHelp
  Command --> "1" JsonContract : json
  HelpSection --> "0..*" HelpListing : rows
```

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class HelpRow {
    <<interface>>
    +group : string
    +icon : string
    +summary : string
    +order : number
  }
  class JsonContract {
    <<interface>>
    +key : string
    +gate : boolean
    +args : string
    +flag : string
  }
  class Subcommand {
    <<interface>>
    +name : string
    +script : string[]
    +argsFrom : number
    +help : HelpRow
    +json : JsonContract
    +mcp : string | boolean
    +mcpArg : string
    +editsContract : boolean
  }
  class Command {
    <<interface>>
    +name : string
    +script : string[]
    +subcommands : Subcommand[]
    +help : HelpRow
    +coreHelp : HelpRow
    +json : JsonContract
    +mcp : string | boolean
    +mcpArg : string
    +editsContract : boolean
  }
  class JsonContractRow {
    <<interface>>
    +command : string
    +nullShapeKey : string
    +gate : boolean
  }
  class HelpListing {
    <<interface>>
    +label : string
    +icon : string
    +summary : string
    +order : number
  }
  class HelpSection {
    <<interface>>
    +group : string
    +title : string
    +rows : HelpListing[]
  }
  Subcommand --> "1" HelpRow : help
  Subcommand --> "1" JsonContract : json
  Command --> "0..*" Subcommand : subcommands
  Command --> "1" HelpRow : help
  Command --> "1" HelpRow : coreHelp
  Command --> "1" JsonContract : json
  HelpSection --> "0..*" HelpListing : rows
```

</details>
