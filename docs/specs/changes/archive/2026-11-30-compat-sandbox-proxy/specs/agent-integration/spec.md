# Delta — agent-integration

## MODIFIED Requirements

### Requirement: REQ-736 — The agent runs inside a sandbox that holds its run and nothing else

The system SHALL, on `specgate compat run --sandbox sbx`, run each tool's agent inside a Docker sandbox whose only host folder is the batch's own, each run in a folder of it removed when the run ends; install inside it this checkout's Specgate at the levels that have Specgate and none at B; give the agent an environment of named variables and none of the host's — no provider key among them —, with the sandbox's own proxy and certificate variables, through which sbx adds the credential it holds for the provider; with `--auth-<tool>`, put the Developer's own stored session of that tool in the sandbox's home, for a model that needs an account, removed with the sandbox; judge the run on the host after the agent has ended; and remove the batch's sandboxes when it ends or is interrupted; with `--use-sandbox <kind>=<name>`, use instead a sandbox the Developer made — logged in to their own account inside —, refusing one whose kind does not match what it has inside, and leave it as it was but for the run's folder.

> Found on 2026-11-24: an agent in no sandbox read the exam's earlier results and searched the Developer's home for the hidden test.

#### Scenario: SCN-736a — Only its own folder

- GIVEN `specgate compat run --tool opencode --level L0 --runs 1 --sandbox sbx` with a fake sbx
- WHEN the run starts
- THEN one sandbox was created whose workspace is the batch's folder, the agent's command was run through `sbx exec` in the run's folder, and its environment names PATH and HOME and none of the host's variables

#### Scenario: SCN-736b — No Specgate at B

- GIVEN a batch at levels B and L0 with a fake sbx
- WHEN the sandboxes are set up
- THEN Specgate's tarball is installed in the sandbox of L0 and not in the sandbox of B

#### Scenario: SCN-736d — The Developer's own session, never another key

- GIVEN `specgate compat run --tool opencode --sandbox sbx --auth-opencode` and a host with OPENCODE_API_KEY set
- WHEN the agent is started in the sandbox
- THEN the Developer's own OpenCode session file is in the sandbox's home, the agent's environment has no OPENCODE_API_KEY, and the session file is gone with the sandbox

#### Scenario: SCN-736e — The Developer's own sandbox

- GIVEN a sandbox my-box the Developer made, with Specgate inside
- WHEN the Developer runs `specgate compat run --tool opencode --level L0 --runs 1 --sandbox sbx --use-sandbox specgate=my-box`
- THEN the agent runs in my-box, no sandbox is made or removed, and my-box's workspace is empty again

#### Scenario: SCN-736f — The provider through the sandbox's proxy

- GIVEN `specgate compat run --tool codex --level L0 --runs 1 --sandbox sbx` with a fake sbx, and a host with OPENAI_API_KEY set
- WHEN the agent is started in the sandbox
- THEN its environment names HTTPS_PROXY, HTTP_PROXY, NO_PROXY and SSL_CERT_FILE from the sandbox's own, and has no OPENAI_API_KEY

> Found on 2026-11-30: with an empty environment Codex skipped the proxy that adds its credential, and every run was `invalid` with 401.

#### Scenario: SCN-736c — Nothing left

- GIVEN a batch that created two sandboxes
- WHEN the batch ends
- THEN both were removed, and the batch's folder is gone

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-736.feature actor=Developer kind=functional -->
