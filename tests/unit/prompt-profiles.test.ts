/**
 * prompt-profiles REQ-870…REQ-873 (#591): the harness's two prompt profiles,
 * the exam run with either, the report that puts them side by side, and money
 * from tokens named an API-equivalent cost, priced from a table or unknown.
 */
import { posixTest } from "../helpers/posix";
import test from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { buildPrompt } from "../../scripts/harness/prompt";
import { readHarnessConfig } from "../../packages/core/src/infrastructure/HarnessConfigFile";
import {
  apiCost,
  matrixMarkdown,
  pricedRuns,
  profileRows,
  tablesOf,
  type CompatRun,
} from "../../packages/core/src/domain/Compat";
import { sessionOf } from "../../packages/core/src/domain/CompatSession";
import { cliJson, newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0]!.replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");
const FIXTURE = path.join(ROOT_DIR, "compat", "tasks", "deliver", "fixture");

const req = {
  requirement: "REQ-002",
  scenario_id: "SCN-002a",
  feature_file: "features/fees/REQ-002.feature",
  status: "Draft",
  category: "NEEDS_EVERYTHING",
};

/** The exam's project, with a Verified requirement in the same context to show as a precedent. */
function project(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "prompt-profiles-"));
  fs.cpSync(FIXTURE, dir, { recursive: true });
  fs.mkdirSync(path.join(dir, "docs", "specs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "src", "Ledger.js"), "class Ledger { /* impl */ }\n");
  fs.mkdirSync(path.join(dir, "test"), { recursive: true });
  fs.writeFileSync(path.join(dir, "test", "Ledger.test.js"), "// the house style\n");
  const header =
    "| Requirement | Scenario ID | Feature file | Use Case | Command/Query | " +
    "Aggregate | Event | Technical artifact | Test artifact | Status |";
  fs.writeFileSync(
    path.join(dir, "docs", "specs", "traceability.md"),
    [
      "# Traceability Matrix",
      "",
      header,
      "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
      "| REQ-000 | SCN-000 | `features/a.feature` | - | - | - | - | `src/Ledger.js` | `test/Ledger.test.js` | Verified |",
      "| REQ-002 | SCN-002a | `features/fees/REQ-002.feature` | - | - | - | - | TBD | TBD | Draft |",
      "",
      "<!-- specgate:trace REQ-000 context=Billing -->",
      "<!-- specgate:trace REQ-002 context=Billing -->",
      "",
    ].join("\n")
  );
  return dir;
}

// ── REQ-870 ──────────────────────────────────────────────────────────────────

test("REQ-870 SCN-870a: no profile chosen — the prompt is the guided one, character for character", () => {
  const dir = project();
  try {
    const none = buildPrompt(req, dir, { testCmd: "npm test --silent", withPrecedents: true });
    const guided = buildPrompt(req, dir, {
      testCmd: "npm test --silent",
      withPrecedents: true,
      profile: "guided",
    });
    assert.equal(none, guided);
    assert.match(none, /Stack: Node\.js/);
    assert.match(none, /Precedent — an accepted requirement nearby/);
    assert.equal(readHarnessConfig(dir)?.promptProfile, undefined);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("REQ-870 SCN-870b: the lean prompt — Never and project rules only, the hard rules, no precedent", () => {
  const dir = project();
  try {
    const opts = { testCmd: "npm test --silent", withPrecedents: true };
    const guided = buildPrompt(req, dir, opts);
    const lean = buildPrompt(req, dir, { ...opts, profile: "lean" });
    assert.match(lean, /## Never/);
    assert.match(lean, /Edit `spec\.md`, `features\/`, `docs\/specs\/` or this file/);
    assert.match(lean, /## Project rules\n/);
    assert.match(lean, /Never delete or weaken an existing test/);
    assert.match(lean, /If the stack or testing is TBD/);
    assert.doesNotMatch(lean, /Testing above is TBD/);
    assert.match(lean, /The test command is `npm test --silent`/);
    // The block's header is Specgate explaining itself: not a rule.
    assert.doesNotMatch(lean, /Stack: Node\.js/);
    assert.doesNotMatch(lean, /This project uses spec-driven development/);
    assert.doesNotMatch(lean, /Precedent/);
    // The Definition of done: the stage's rules, then the three hard rules, one line each.
    const done = lean.slice(lean.indexOf("## Definition of done"));
    const items = done.split("\n").filter((l) => /^\d+\. /.test(l));
    const last3 = items.slice(-3).join("\n");
    assert.match(last3, /Do not modify `spec\.md`, `AGENTS\.md`, `AI_RULES\.md` or an existing/);
    assert.match(last3, /validate \. --strict/);
    assert.match(last3, /tasks\.md/);
    assert.doesNotMatch(done, /they are the contract you are being judged against/);
    // What the profile leaves alone is the guided prompt's.
    assert.match(lean, /## The requirement/);
    assert.match(lean, /## Requirement facts/);
    assert.match(lean, /Do not run `specgate` yourself/);
    assert.ok(lean.length < guided.length, `${lean.length} < ${guided.length}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("REQ-870 SCN-870c: a profile that does not exist is refused, naming both", () => {
  const dir = project();
  try {
    fs.appendFileSync(path.join(dir, "harness.config.yaml"), "prompt_profile: terse\n");
    assert.throws(() => readHarnessConfig(dir), /prompt_profile.*`guided` or `lean`/s);
    fs.writeFileSync(path.join(dir, "harness.config.yaml"), "prompt_profile: lean\n");
    assert.equal(readHarnessConfig(dir)?.promptProfile, "lean");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("REQ-870 SCN-870d: `harness prompt` names the profile before the prompt", () => {
  const dir = project();
  try {
    fs.appendFileSync(path.join(dir, "harness.config.yaml"), "prompt_profile: lean\n");
    const r = spawnSync(process.execPath, [CLI, "harness", "prompt", "REQ-002"], {
      cwd: dir,
      encoding: "utf8",
      env: { ...process.env, NO_COLOR: "1" },
    });
    const out = r.stdout + r.stderr;
    assert.match(out, /Prompt\s+lean/, out);
    assert.ok(out.indexOf("lean") < out.indexOf("# Implement REQ-002"), out);
    assert.doesNotMatch(out, /Stack: Node\.js/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ── REQ-871 ──────────────────────────────────────────────────────────────────

const FEES =
  'fs.mkdirSync("src", { recursive: true });\nfs.writeFileSync("src/fees.js", "exports.lateFee = (d) => Math.min(10, Math.max(0, d) * 0.5);\\n");\n' +
  'fs.mkdirSync("test", { recursive: true });\nfs.writeFileSync("test/fees.test.js", "// REQ-002 SCN-002a\\nconst t = require(\\"node:test\\");\\nconst a = require(\\"node:assert\\");\\nt(\\"REQ-002\\", () => a.equal(require(\\"../src/fees.js\\").lateFee(3), 1.5));\\n");';

/** A fake claude that records the harness configuration of the folder it works in and the prompt it got. */
function fakeClaude() {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "compat-profile-"));
  const bin = path.join(parent, "bin");
  fs.mkdirSync(bin);
  const record = path.join(parent, "record.jsonl");
  const script = path.join(parent, "claude.js");
  fs.writeFileSync(
    script,
    [
      'const fs = require("node:fs");',
      'if (process.argv.includes("--version")) { console.log("claude 9.9.9"); process.exit(0); }',
      'let prompt = ""; try { prompt = fs.readFileSync(0, "utf8"); } catch {}',
      'const cfg = fs.existsSync("harness.config.yaml") ? fs.readFileSync("harness.config.yaml", "utf8") : "";',
      `fs.appendFileSync(${JSON.stringify(record)}, JSON.stringify({ prompt, cfg }) + "\\n");`,
      FEES,
      'console.log(JSON.stringify({ type: "result", usage: { input_tokens: 100, output_tokens: 10, cache_read_input_tokens: 40 } }));',
      "",
    ].join("\n")
  );
  fs.writeFileSync(
    path.join(bin, "claude"),
    `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n`,
    { mode: 0o755 }
  );
  const home = path.join(parent, "home");
  fs.mkdirSync(home);
  const env = { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, NO_COLOR: "1" };
  return {
    records: (): { prompt: string; cfg: string }[] =>
      fs.existsSync(record)
        ? fs
            .readFileSync(record, "utf8")
            .split("\n")
            .filter(Boolean)
            .map((l) => JSON.parse(l))
        : [],
    run: (args: string[]) =>
      spawnSync(
        process.execPath,
        [CLI, "compat", "run", "--tool", "claude", ...args, "--no-sandbox", "--project-dir", home],
        { encoding: "utf8", timeout: 600_000, env }
      ),
    runs: (): CompatRun[] => {
      const file = path.join(home, ".specgate", "compat", "runs.jsonl");
      return fs.existsSync(file)
        ? fs
            .readFileSync(file, "utf8")
            .split("\n")
            .filter(Boolean)
            .map((l) => JSON.parse(l))
        : [];
    },
    done: () => fs.rmSync(parent, { recursive: true, force: true }),
  };
}

posixTest(
  "REQ-871 SCN-871a: --prompt-profile lean — the copy's harness config says so, and the run records it",
  () => {
    const f = fakeClaude();
    try {
      const r = f.run([
        "--level",
        "H",
        "--task",
        "deliver",
        "--runs",
        "1",
        "--prompt-profile",
        "lean",
      ]);
      const [run] = f.runs();
      assert.ok(run, `${r.stdout}${r.stderr}`);
      const seen = f.records();
      assert.ok(seen.length >= 1, JSON.stringify(run));
      assert.match(seen[0]!.cfg, /^prompt_profile: lean$/m);
      assert.doesNotMatch(seen[0]!.prompt, /Stack: Node\.js/);
      assert.equal(run.promptProfile, "lean");
      // REQ-873: the cache reads recorded beside the tokens in.
      assert.equal(run.cacheRead, 40);
    } finally {
      f.done();
    }
  }
);

posixTest(
  "REQ-871 SCN-871b: no profile chosen — guided recorded, nothing written to the copy",
  () => {
    const f = fakeClaude();
    try {
      const r = f.run(["--level", "H", "--task", "deliver", "--runs", "1"]);
      const [run] = f.runs();
      assert.ok(run, `${r.stdout}${r.stderr}`);
      const seen = f.records();
      assert.ok(seen.length >= 1, JSON.stringify(run));
      assert.doesNotMatch(seen[0]!.cfg, /prompt_profile/);
      assert.equal(run.promptProfile, "guided");
    } finally {
      f.done();
    }
  }
);

posixTest(
  "REQ-871 SCN-871c: a profile the exam cannot apply is refused before any agent starts",
  () => {
    const f = fakeClaude();
    try {
      for (const args of [
        ["--level", "L0", "--prompt-profile", "lean"],
        ["--level", "H", "--prompt-profile", "terse"],
      ]) {
        const r = f.run([...args, "--task", "deliver", "--runs", "1"]);
        assert.notEqual(r.status, 0);
        assert.match(r.stdout + r.stderr, /compat_bad_flag|--prompt-profile/);
      }
      assert.equal(f.records().length, 0);
      assert.equal(f.runs().length, 0);
    } finally {
      f.done();
    }
  }
);

// ── REQ-872 ──────────────────────────────────────────────────────────────────

function hRun(over: Partial<CompatRun>): CompatRun {
  return {
    tool: "claude",
    level: "H",
    version: "2.1.0",
    model: "sonnet",
    task: "recover",
    ran: true,
    check: true,
    hidden: true,
    testNamesReq: true,
    seconds: 100,
    exit: 0,
    at: "2026-12-10T10:00:00.000Z",
    passed: true,
    attempts: 1,
    tokensIn: 1000,
    tokensOut: 100,
    cost: 0.1,
    ...over,
  };
}

const SIDE_BY_SIDE: CompatRun[] = [
  hRun({ attempts: 2 }),
  hRun({}),
  hRun({ promptProfile: "guided" }),
  hRun({ promptProfile: "lean", tokensIn: 600 }),
  hRun({ promptProfile: "lean", tokensIn: 600 }),
  hRun({ promptProfile: "lean", tokensIn: 600, passed: false, check: false }),
];

test("REQ-872 SCN-872a: guided and lean side by side — pass rate, attempts, tokens, cost, time", () => {
  const rows = profileRows(SIDE_BY_SIDE);
  assert.equal(rows.length, 2);
  const guided = rows.find((r) => r.profile === "guided")!;
  const lean = rows.find((r) => r.profile === "lean")!;
  assert.deepEqual(
    [guided.task, guided.tool, guided.model, guided.level],
    ["recover", "claude", "sonnet", "H"]
  );
  assert.deepEqual([guided.passed, guided.runs, guided.passRate, guided.attempts], [3, 3, 100, 1]);
  assert.deepEqual([lean.passed, lean.runs, lean.passRate, lean.attempts], [2, 3, 67, 1]);
  assert.deepEqual([lean.tokensIn, lean.tokensOut, lean.medianSeconds], [600, 100, 100]);
  assert.equal(lean.costPerRun, 0.1);
  const md = matrixMarkdown(tablesOf(SIDE_BY_SIDE), "2026-12-10", [], rows);
  assert.match(md, /## Prompt profiles/);
  assert.match(md, /API-equivalent cost per run/);
  assert.match(
    md,
    /\| recover \| claude \| sonnet \| H \| lean \| 2\/3 \| 67 % \| 1 \| 600 \/ 100 \| \$0\.1 \| 100 s \|/
  );
});

test("REQ-872 SCN-872b: lean runs in a row of their own in the matrix", () => {
  const [table] = tablesOf(SIDE_BY_SIDE);
  const rows = table!.rows;
  assert.equal(rows.length, 2);
  const guided = rows.find((r) => !r.profile)!;
  const lean = rows.find((r) => r.profile === "lean")!;
  assert.deepEqual([guided.cells.H.passed, guided.cells.H.runs], [3, 3]);
  assert.deepEqual([lean.cells.H.passed, lean.cells.H.runs], [2, 3]);
  const md = matrixMarkdown(tablesOf(SIDE_BY_SIDE), "2026-12-10");
  assert.match(md, /\| claude \| 2\.1\.0 \| sonnet \|/);
  assert.match(md, /\| claude \| 2\.1\.0 \| sonnet \(lean prompt\) \|/);
});

// ── REQ-873 ──────────────────────────────────────────────────────────────────

const CODEX = hRun({
  tool: "codex",
  model: "gpt-5.6-terra",
  tokensIn: 1_000_000,
  cacheRead: 400_000,
  tokensOut: 100_000,
  cost: null,
});
const PRICES = { "gpt-5.6-terra": { input: 1.25, output: 10, cacheRead: 0.125 } };

test("REQ-873 SCN-873a: a codex run with no stated cost is priced from the table", () => {
  assert.equal(apiCost(CODEX, PRICES), 1.8);
  // Cache writes cost the input price when the table does not say.
  assert.equal(
    apiCost({ ...CODEX, cacheRead: 0, cacheWrite: 1_000_000, tokensOut: 0 }, PRICES),
    1.25
  );
  const [priced] = pricedRuns([CODEX], PRICES);
  assert.equal(priced!.cost, 1.8);
  // Codex's own session: cached input tokens are its cache reads.
  const s = sessionOf(
    "codex",
    JSON.stringify({
      type: "turn.completed",
      usage: { input_tokens: 1000, cached_input_tokens: 400, output_tokens: 10 },
    })
  );
  assert.deepEqual([s.tokensIn, s.cacheRead, s.tokensOut], [1000, 400, 10]);
});

test("REQ-873 SCN-873b: no price for the model, no cost — unknown, never invented", () => {
  assert.equal(apiCost(CODEX, {}), null);
  assert.equal(apiCost(CODEX, { other: { input: 1, output: 1 } }), null);
  const rows = profileRows(pricedRuns([CODEX], {}));
  assert.equal(rows[0]!.costPerRun, null);
  const md = matrixMarkdown(tablesOf([CODEX]), "2026-12-10", [], rows);
  assert.match(
    md,
    /\| recover \| codex \| gpt-5\.6-terra \| H \| guided \| 1\/1 \| 100 % \| 1 \| [^|]+ \| — \|/
  );

  const dir = newProject("sg-prices-");
  try {
    write(dir, ".specgate/compat/runs.jsonl", JSON.stringify(CODEX) + "\n");
    const none = cliJson(dir, "compat", "report");
    assert.equal(none.doc.compat.profiles[0].costPerRun, null);
    write(dir, ".specgate/prices.json", JSON.stringify(PRICES));
    const priced = cliJson(dir, "compat", "report");
    assert.equal(priced.doc.compat.profiles[0].costPerRun, 1.8);
  } finally {
    removeProject(dir);
  }
});

test("REQ-873 SCN-873c: the cost the tool stated wins over the table", () => {
  const claude = hRun({ cost: 0.42, tokensIn: 1_000_000, tokensOut: 1_000_000 });
  assert.equal(apiCost(claude, { sonnet: { input: 3, output: 15 } }), 0.42);
});

test("REQ-873 SCN-873d: harness report and the exam's matrix name it an API-equivalent cost", () => {
  const dir = newProject("sg-api-cost-");
  try {
    write(
      dir,
      ".harness/profiles.yaml",
      "profiles:\n  fast:\n" +
        '    agent: "fast-agent {prompt_file}"\n' +
        "    price_per_input_token: 0.000001\n" +
        "    price_per_output_token: 0.000005\n"
    );
    write(
      dir,
      ".harness/runs/2026-12-10T10-00-00.json",
      JSON.stringify({
        startedAt: "2026-12-10T10:00:00.000Z",
        finishedAt: "2026-12-10T10:05:00.000Z",
        maxAttempts: 1,
        results: [
          {
            requirement: "REQ-000",
            result: "pass",
            attempts: 1,
            durationMs: 1000,
            attemptLog: [
              {
                attempt: 1,
                endedAt: "pass",
                agentMs: 1,
                totalMs: 1,
                profiles: ["fast"],
                usage: [{ profile: "fast", input: 1000, output: 200, cacheRead: 0, cacheWrite: 0 }],
              },
            ],
          },
        ],
      })
    );
    const r = runCli(["harness", "report", "--project-dir", dir], {
      env: { ...process.env, NO_COLOR: "1" },
    });
    assert.match(r.stdout, /API-equivalent cost/, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /measured spend/);
  } finally {
    removeProject(dir);
  }
  const md = matrixMarkdown(tablesOf(SIDE_BY_SIDE), "2026-12-10", [
    {
      tool: "claude",
      task: "recover",
      bare: null,
      withSpecgate: "sonnet",
      costPerDelivered: 0.1,
    },
  ]);
  assert.match(md, /API-equivalent cost per delivered requirement/);
});
