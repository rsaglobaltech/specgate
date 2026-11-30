# JetBrains Marketplace listing

What goes in each field of the plugin's page on plugins.jetbrains.com. The
description and the change notes come from `plugin.xml` and `build.gradle.kts`;
everything else is set by hand in the plugin's admin page.

## Upload (first version, by hand)

1. plugins.jetbrains.com → your avatar → **Upload plugin**.
2. Vendor: **RSA Global Tech**.
3. File: `build/distributions/intellij-spec-driven-<version>.zip` (`./gradlew buildPlugin`).
4. License: `https://github.com/rsaglobaltech/specgate/blob/main/LICENSE` (MIT).
5. Tags: **Code tools**, **AI-Powered**, **VCS**.

Later versions: `PUBLISH_TOKEN=… ./gradlew publishPlugin`, from your own terminal.

## General information

- **Name:** Specgate
- **Source code:** https://github.com/rsaglobaltech/specgate/tree/main/packages/intellij-spec-driven
- **Issue tracker:** https://github.com/rsaglobaltech/specgate/issues
- **Documentation:** https://github.com/rsaglobaltech/specgate#readme

## Media

Upload in this order. All are 2560×1600 (16:10); the GIFs are 1280×800.

| File                         | What it shows                                                   |
| ---------------------------- | --------------------------------------------------------------- |
| `03-harness.png`             | Implement with your coding agent — first: it is the cover image |
| `01-requirements.png`        | See what is left to deliver                                     |
| `02-questions.png`           | Answer questions where they are asked                           |
| `04-branches.png`            | Review and merge each requirement's branch                      |
| `05-gate.png`                | Run the gate from the IDE                                       |
| `06-connect.png`             | Connect your agents                                             |
| `harness-run.gif`            | A requirement implemented by the agent, step by step (21 s)     |
| `answer-in-questions-md.gif` | A question answered from its row in `questions.md` (11 s)       |

The project in them is a demo (`acme-store`), run by a stand-in agent that
streams Claude Code's format, so tokens and cost are illustrative.

## Getting started

1. Install specgate in the project (`npm i -D @rsaglobaltech/specgate`) or on your `PATH`, version 1.8 or later.
2. Open the **Specgate** tool window. Requirements shows what is left and the next command.
3. Open a change's `questions.md`: click the icon beside a question to answer it.
4. Harness → **Connect your agents…** to give Claude Code, Codex or OpenCode specgate's tools, then **Start** to implement a requirement.
5. Branches → review the `harness/REQ-NNN` branch, **Merge into main**, then **Apply**.
