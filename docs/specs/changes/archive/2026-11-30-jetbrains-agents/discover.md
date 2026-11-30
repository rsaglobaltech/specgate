# Discover: jetbrains-agents

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

An outside team works in JetBrains IDEs (WebStorm, IntelliJ IDEA) and drives its
coding agents there: JetBrains Air, and the AI Assistant's chat with Claude
Agent, Codex or Junie. Specgate's MCP server lets an agent read the
specification and run the gate, but `specgate mcp install` knows only Claude
Desktop, Cursor, OpenCode and Codex. Today the team has to find where the IDE
keeps its MCP servers and write the entry by hand, or the agents work without
Specgate and guess what the gate wants.

## Use case

1. The Developer runs one command, or presses Connect in the Specgate plugin.
2. The next agent session in JetBrains Air, or in Claude Code, Codex or OpenCode, has Specgate's tools.
3. For the AI Assistant's chat, the command prints the entry to paste into its
   settings, since that chat keeps its servers in the IDE and not in a file.

## Acceptance criteria

- AC-1: One command adds Specgate to the MCP servers JetBrains Air reads, and keeps the servers already there.
- AC-2: It says it changed the Developer's own configuration, which every project shares.
- AC-3: It shows what to paste into the AI Assistant's MCP settings.
- AC-5: An agent Codex runs unattended, as the Harness runs it, uses Specgate's tools once connected, with nothing left to edit by hand.
- AC-4: The team's other agents, Claude Code among them, get the same tools for the project with one command: `--client claude` configures Claude Desktop, a different application.
