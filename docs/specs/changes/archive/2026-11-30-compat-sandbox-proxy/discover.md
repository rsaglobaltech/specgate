# Discover: compat-sandbox-proxy

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The compatibility exam could not examine Codex in a sandbox: every run ended
`invalid` with `401 Unauthorized` from chatgpt.com, while the same Codex and
model answered on the host and in a plain sandbox. A release then ships with a
tool not examined (found on 2026-11-30, cutting 1.8.0).

## Use case

1. The maintainer runs `specgate compat run --tool codex --sandbox sbx`.
2. Codex reaches its provider through the sandbox's proxy, which adds the
   credential stored in sbx, and the exam judges the run.

## Acceptance criteria

- AC-1: An agent in an exam sandbox reaches its provider with the credential sbx holds.
- AC-2: No provider key reaches the agent's environment, as before.
