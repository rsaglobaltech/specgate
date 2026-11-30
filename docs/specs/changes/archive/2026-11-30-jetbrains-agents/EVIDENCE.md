# Evidence — jetbrains-agents

> Written by `specgate evidence jetbrains-agents` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-826 — Specgate's MCP server for JetBrains agents

- No before: `specgate evidence before REQ-826`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Air's servers kept

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Air's servers kept
  actor A as Developer
  participant S as System
  Note over A,S: a `~/.jetbrains/mcp/mcp.json` with a `youtrack` server
  A->>S: the Developer runs `specgate mcp install --client jetbrains`
  S-->>A: the file has `mcpServers.specgate` running `mcp serve`, and still its `youtrack` server
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The AI Assistant's entry shown

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The AI Assistant's entry shown
  actor A as Developer
  participant S as System
  Note over A,S: no `~/.jetbrains` folder
  A->>S: the Developer runs `specgate mcp install --client jetbrains --json`
  S-->>A: the answer has `global: true` and an `aiAssistant` entry with `mcpServers.specgate`, and the file was created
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
  class McpInstallCommand {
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
  BaseCommand <|-- McpInstallCommand
  ICommand <|.. BaseCommand
  style McpInstallCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `McpInstallCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class McpInstallCommand {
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
  BaseCommand <|-- McpInstallCommand
  ICommand <|.. BaseCommand
```

</details>

## REQ-827 — Specgate's MCP server for Claude Code

- No before: `specgate evidence before REQ-827`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The project's servers kept

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The project's servers kept
  actor A as Developer
  participant S as System
  Note over A,S: a project whose `.mcp.json` has a `github` server
  A->>S: the Developer runs `specgate mcp install --client claude-code` in it
  S-->>A: `.mcp.json` has `mcpServers.specgate` running `mcp serve`, and still its `github` server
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
  class McpInstallCommand {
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
  BaseCommand <|-- McpInstallCommand
  ICommand <|.. BaseCommand
  style McpInstallCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `McpInstallCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class McpInstallCommand {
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
  BaseCommand <|-- McpInstallCommand
  ICommand <|.. BaseCommand
```

</details>

## REQ-828 — Codex runs Specgate's tools unattended

- No before: `specgate evidence before REQ-828`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Approved and given time

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Approved and given time
  actor A as Developer
  participant S as System
  Note over A,S: a fake codex whose `mcp add` writes the `[mcp_servers.specgate]` section, and a `config.toml` with a `model` line and another server
  A->>S: the Developer runs `specgate mcp install --client codex`
  S-->>A: the section has `default_tools_approval_mode = "approve"` and `startup_timeout_sec = 60`, and the `model` line and the other server are unchanged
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
  class McpInstallCommand {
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
  BaseCommand <|-- McpInstallCommand
  ICommand <|.. BaseCommand
  style McpInstallCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `McpInstallCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class McpInstallCommand {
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
  BaseCommand <|-- McpInstallCommand
  ICommand <|.. BaseCommand
```

</details>
