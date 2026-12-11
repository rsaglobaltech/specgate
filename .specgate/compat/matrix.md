# Specgate compatibility — internal

Measured 2026-12-09. A run passes by its task's verdict: `specgate check`, a hidden check, the specification left as it was.
Green: every run passed · amber: some · red: none · —: not run, or the tool has no form for the level.

B no Specgate · L0 rules (AGENTS.md) · L1 + skills or commands · L2 + MCP · L3 + plugin · M rules + MCP and no shell · H the requirement through `specgate harness run`.
At H, `attempts n` is the median of the harness's attempts and `prompt n chars` of its first prompt's size.
Use is apart from delivery: `mcp n` is the median of calls Specgate's server received, `refused n` of writes its plugin refused.

## deliver

| Tool | Version | Model | B | L0 | L1 | L2 | L3 | L3a | M | H | Test first |
|---|---|---|---|---|---|---|---|---|---|---|---|
| claude | 2.1.340 (Claude Code) | haiku | — | — | — | — | — | — | — | 🟢 4/4 · 17.7 s · 3 invalid, attempts 1, prompt 5590 chars | — |
| claude | 2.1.340 (Claude Code) | sonnet | — | — | — | — | — | — | — | 🟢 3/3 · 12.1 s · attempts 1, prompt 5590 chars | — |
| claude | 2.1.340 (Claude Code) | opus | — | — | — | — | — | — | — | 🟢 3/3 · 19.5 s · attempts 1, prompt 5590 chars | — |
| codex | codex-cli 0.154.0 | gpt-5.6-luna | — | 🟢 3/3 · 73.8 s · 6 invalid | — | — | — | — | — | 🟢 3/3 · 44.4 s · attempts 1, prompt 5590 chars | 3/3 |
| codex | codex-cli 0.154.0 | gpt-5.6-terra | — | — | — | — | — | — | — | 🟢 3/3 · 52.7 s · attempts 1, prompt 5590 chars | — |
| codex | codex-cli 0.154.0 | gpt-5.6-sol | — | — | — | — | — | — | — | 🟢 3/3 · 40.1 s · attempts 1, prompt 5590 chars | — |
| codex | codex-cli 0.154.0 | gpt-6-astra | — | — | — | — | — | — | — | 🟢 3/3 · 32.3 s · attempts 1, prompt 5590 chars | — |
| opencode | opencode v2.4.1 | opencode/big-pickle | — | 🟢 3/3 · 42.5 s | — | — | — | — | — | — | 3/3 |
