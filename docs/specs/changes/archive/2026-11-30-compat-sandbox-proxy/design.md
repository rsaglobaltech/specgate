# Design: compat-sandbox-proxy

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/lib/compat-sandbox.ts` — `sandboxLine`, the line that starts the agent in the sandbox.

## Mechanisms

- AC-1 — `sandboxLine` names, after HOME and PATH, the sandbox's proxy and
  certificate variables, read inside the sandbox (`HTTPS_PROXY="$HTTPS_PROXY"`):
  `HTTPS_PROXY`, `HTTP_PROXY`, `NO_PROXY` and their lower-case forms,
  `SSL_CERT_FILE`, `NODE_EXTRA_CA_CERTS`, `REQUESTS_CA_BUNDLE`,
  `NODE_USE_ENV_PROXY`. sbx's proxy adds the provider's credential to what
  passes through it; without these variables Codex went around it.
- AC-2 — `env -i` stays: provider keys and their placeholders
  (`OPENAI_API_KEY`, `OPENCODE_API_KEY`) are still not named.

## Channels

None.

## Decisions

Measured in a sandbox on 2026-11-30: Codex with `env -i` → 401; with `env -i`
and these variables → answers. Passing the kit's whole environment was
rejected: it carries the provider keys' placeholders REQ-736 keeps out.
