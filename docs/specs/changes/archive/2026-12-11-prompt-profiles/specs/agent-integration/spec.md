# Delta — agent-integration

## ADDED Requirements

### Requirement: REQ-871 — The exam runs the harness with a chosen prompt profile

The system SHALL, on `specgate compat run --prompt-profile <guided|lean>`, set that profile in the copy's `harness.config.yaml` for every run at level `H`, before the agent starts; SHALL record on every run at `H` its `promptProfile`, `guided` when none was chosen; and SHALL refuse, with `compat_bad_flag` and before any run, a profile that is neither, or a profile given for levels that do not include `H`.

#### Scenario: SCN-871a — The lean profile in the copy

- GIVEN `specgate compat run --tool claude --level H --task deliver --runs 1 --prompt-profile lean --no-sandbox` with a fake agent
- WHEN the run starts
- THEN the copy's `harness.config.yaml` says `prompt_profile: lean`, and the run's line in runs.jsonl has `promptProfile` `lean`

#### Scenario: SCN-871b — No profile chosen

- GIVEN `specgate compat run --tool claude --level H --task deliver --runs 1 --no-sandbox` with a fake agent
- WHEN the run is recorded
- THEN its line has `promptProfile` `guided` and the copy's `harness.config.yaml` names no profile

#### Scenario: SCN-871c — A profile the exam cannot apply

- GIVEN `specgate compat run --tool claude --level L0 --prompt-profile lean`, or `--level H --prompt-profile terse`
- WHEN the Developer runs it
- THEN it is refused with `compat_bad_flag` and no agent starts

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-871.feature actor=Developer kind=functional -->

### Requirement: REQ-872 — The report compares the prompt profiles

The system SHALL, on `specgate compat report`, add to `matrix.md` and to `--json` a table of the runs at level `H`, one row per task, tool, model, level and prompt profile — a run recorded without a profile counting as `guided` —, each row giving its valid runs, the runs passed and the pass rate, the median attempts, the median tokens in and out, the API-equivalent cost per run, and the median seconds; and SHALL keep a model's `lean` runs out of its `guided` cells in the matrix, in a row of their own named after the profile.

#### Scenario: SCN-872a — Guided and lean side by side

- GIVEN valid runs of claude sonnet at level H on `recover`: three guided, all passed, with 2, 1 and 1 attempts, and three lean, two passed, with 1 attempt each
- WHEN the report is made
- THEN the profiles table has a `guided` row with 3/3, 100 % and attempts 1, and a `lean` row with 2/3, 67 % and attempts 1, each with its median tokens, cost and seconds

#### Scenario: SCN-872b — Lean runs apart in the matrix

- GIVEN the runs of SCN-872a
- WHEN the report is made
- THEN the matrix has a row `sonnet` whose H cell is 3/3, and a row `sonnet (lean prompt)` whose H cell is 2/3

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-872.feature actor=Developer kind=functional -->

### Requirement: REQ-873 — API-equivalent cost, from the tool or a price table, never invented

The system SHALL name money computed from tokens "API-equivalent cost" wherever `specgate compat report` or `specgate harness report` shows it, since a person on a subscription does not pay it; SHALL record on each exam run its cache-read and cache-write tokens beside its tokens in; SHALL read an optional price table from `.specgate/prices.json`, per model the US dollars per million `input`, `output`, `cacheRead` and `cacheWrite` tokens, the cache prices defaulting to the input price; SHALL give a run whose tool stated no cost the cost of its tokens at its model's prices; and SHALL show the cost as unknown when the tool stated none and the table has no price for the model, or there is no table.

#### Scenario: SCN-873a — Codex priced from the table

- GIVEN a valid codex run on model `gpt-5.6-terra` with 1,000,000 tokens in, of which 400,000 cache reads, and 100,000 out, no cost stated, and `.specgate/prices.json` giving that model input 1.25, output 10 and cacheRead 0.125
- WHEN the report is made
- THEN the run's API-equivalent cost is 0.75 + 0.05 + 1 = 1.8 dollars

#### Scenario: SCN-873b — No price, no cost

- GIVEN the same run and no `.specgate/prices.json`
- WHEN the report is made
- THEN its cost is unknown — `—` in the table and null in the JSON — and no number is shown for it

#### Scenario: SCN-873c — The cost the tool stated wins

- GIVEN a valid claude run that stated a cost of 0.42 and a table that prices its model
- WHEN the report is made
- THEN its API-equivalent cost is 0.42

#### Scenario: SCN-873d — Named for what it is

- GIVEN a harness run whose profiles declare token prices
- WHEN the Developer runs `specgate harness report`
- THEN the money from the tokens is labelled `API-equivalent cost`, and the exam's matrix names its cost column `API-equivalent cost`

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-873.feature actor=Developer kind=functional -->
