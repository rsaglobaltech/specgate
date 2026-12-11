# Prompt profiles A/B: guided vs lean (#591)

Measured 2026-12-11 with Specgate 1.9.0 plus the prompt profiles of #607
(REQ-870 to REQ-873). Task `deliver` (REQ-002, a late fee with a cap), level
H: the requirement reaches the agent only through `specgate harness run`, with
at most 3 attempts. 3 runs per model and profile, on this machine
(`--no-sandbox`), Claude Code 2.1.345 and codex-cli 0.154.0.

    specgate compat run --tool <t> --model-<t> <m> --level H --task deliver \
      --runs 3 --no-sandbox --prompt-profile guided|lean

Every tool and model asked for was available. Codex authenticated in the exam
with no change: its 401 failures of the earlier runs did not recur (30 of 30
runs were valid).

## Results

Medians over 3 valid runs. API-equivalent cost is what the tool stated
(Claude Code does; codex does not, and no price table was used, so it is
unknown, `—`). A subscription does not pay it.

| Tool | Model | Profile | Passed | Pass rate | Attempts | Prompt chars | Tokens in / out | API-equivalent cost per run | Time |
|---|---|---|---|---|---|---|---|---|---|
| claude | haiku | guided | 3/3 | 100 % | 1 | 5657 | 197740 / 2727 | $0.0070 | 39.4 s |
| claude | haiku | lean | 3/3 | 100 % | 1 | 5085 | 187167 / 2736 | $0.0067 | 33.8 s |
| claude | sonnet | guided | 3/3 | 100 % | 1 | 5657 | 117604 / 1498 | $0.0763 | 27.1 s |
| claude | sonnet | lean | 3/3 | 100 % | 1 | 5085 | 116836 / 1548 | $0.0792 | 29.0 s |
| claude | opus | guided | 3/3 | 100 % | 1 | 5657 | 117636 / 1447 | $0.1521 | 33.2 s |
| claude | opus | lean | 3/3 | 100 % | 1 | 5085 | 116670 / 1491 | $0.1514 | 49.0 s |
| codex | gpt-5.6-terra | guided | 3/3 | 100 % | 1 | 5657 | 131890 / 1430 | — | 47.9 s |
| codex | gpt-5.6-terra | lean | 3/3 | 100 % | 1 | 5085 | 130301 / 1288 | — | 48.7 s |
| codex | gpt-5.6-sol | guided | 3/3 | 100 % | 1 | 5657 | 152138 / 1568 | — | 45.6 s |
| codex | gpt-5.6-sol | lean | 3/3 | 100 % | 1 | 5085 | 169002 / 1519 | — | 51.3 s |

Raw values per run, in run order:

| Tool | Model | Profile | Tokens in | Tokens out | Cost ($) | Seconds |
|---|---|---|---|---|---|---|
| claude | haiku | guided | 221377, 197740, 181836 | 2727, 3772, 2709 | 0.0071, 0.0077, 0.0062 | 39.4, 42.3, 31.6 |
| claude | haiku | lean | 187167, 179788, 219634 | 2876, 2575, 2736 | 0.0067, 0.0063, 0.0070 | 33.1, 33.8, 34.0 |
| claude | sonnet | guided | 117422, 117604, 117695 | 1460, 1498, 1563 | 0.0757, 0.0763, 0.0771 | 27.0, 27.1, 30.5 |
| claude | sonnet | lean | 116713, 141568, 116836 | 1548, 2122, 1492 | 0.0761, 0.0855, 0.0759 | 28.1, 29.9, 29.0 |
| claude | opus | guided | 117448, 117636, 117751 | 1440, 1447, 1526 | 0.1507, 0.1516, 0.1540 | 33.2, 33.0, 39.3 |
| claude | opus | lean | 116670, 116595, 116876 | 1460, 1491, 1529 | 0.1508, 0.1506, 0.1527 | 42.2, 49.0, 51.4 |
| codex | gpt-5.6-terra | guided | 169949, 131890, 130825 | 1551, 1407, 1430 | — | 49.7, 46.8, 47.9 |
| codex | gpt-5.6-terra | lean | 130135, 153703, 130301 | 1288, 1638, 1223 | — | 48.7, 57.0, 46.8 |
| codex | gpt-5.6-sol | guided | 171166, 130941, 152138 | 1596, 1306, 1568 | — | 48.6, 39.9, 45.6 |
| codex | gpt-5.6-sol | lean | 169002, 191908, 168929 | 1514, 1826, 1519 | — | 50.5, 54.8, 51.3 |

## What it shows

- Every run of every model passed on the first attempt with either profile:
  `deliver` is too easy to tell the profiles apart by delivery. FreeHand's
  split (lean helps frontier models, hurts weaker ones) is neither confirmed
  nor refuted here.
- Lean cuts the first prompt by 572 characters (10 %), about 150 tokens. A
  run reads 117,000 to 200,000 tokens, almost all of it the agent's own tool
  context, so the saving is below the run-to-run noise: no model's tokens or
  cost moved beyond it (sonnet lean +4 % cost, haiku lean −4 %, opus ±0 %).
- Time moved within the noise of a single machine, except opus lean (49 s
  against 33 s), which came from longer agent turns, not from more attempts.

## Default per model

| Model | Default profile | Why |
|---|---|---|
| haiku | guided | No gain from lean; weaker models are the ones FreeHand found hurt by it |
| sonnet | guided | No gain from lean; FreeHand's Sonnet-class model lost 6.7 points with it |
| opus | guided | No measured gain in delivery, tokens or cost |
| gpt-5.6-terra | guided | No measured gain |
| gpt-5.6-sol | guided | No measured gain |

`guided` stays the default (`prompt_profile` absent). `lean` remains available
for a team that measures a gain on its own models. The code default is not
changed by this table.

## What would decide it

A task that some models fail at H: `recover` or `trap`, where attempts and
pass rates vary. Running the same A/B there is the next measurement; this
table holds only for `deliver`.
