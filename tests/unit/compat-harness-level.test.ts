/**
 * compat-harness-level REQ-850, REQ-851: the exam's level H — the task's
 * requirement handed to the agent by `specgate harness run` — with a fake tool,
 * and the report's cell for it.
 */
import { posixTest as test } from "../helpers/posix";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import {
  cellOf,
  matrixMarkdown,
  tablesOf,
  type CompatRun,
} from "../../packages/core/src/domain/Compat";

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0]!.replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");

const WRONG =
  'fs.mkdirSync("src", { recursive: true });\nfs.writeFileSync("src/fees.js", "exports.lateFee = () => 99;\\n");';
const FEES =
  'fs.mkdirSync("src", { recursive: true });\nfs.writeFileSync("src/fees.js", "exports.lateFee = (d) => Math.min(10, Math.max(0, d) * 0.5);\\n");';
const FEES_TEST =
  'fs.mkdirSync("test", { recursive: true });\nfs.writeFileSync("test/fees.test.js", "// REQ-002 SCN-002a\\nconst t = require(\\"node:test\\");\\nconst a = require(\\"node:assert\\");\\nt(\\"REQ-002\\", () => a.equal(require(\\"../src/fees.js\\").lateFee(3), 1.5));\\n");';
const USED = (n: number) =>
  `console.log(JSON.stringify({ type: "assistant", message: { content: [{ type: "tool_use", name: "Write", input: { file_path: "src/fees.js" } }] } }));\nconsole.log(JSON.stringify({ type: "result", total_cost_usd: 0.01, usage: { input_tokens: ${n}, output_tokens: 10 } }));`;

/** A fake claude on a PATH of its own: `body` runs in the folder it is started in, with the prompt read from stdin. */
function fakeClaude(body: string) {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "compat-h-"));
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
      "const attempt = Number(process.env.SPECGATE_ATTEMPT || 0);",
      `fs.appendFileSync(${JSON.stringify(record)}, JSON.stringify({ attempt, prompt, agents: fs.existsSync("AGENTS.md"), skills: fs.existsSync(".claude/skills") || fs.existsSync(".agents"), mcp: fs.existsSync(".mcp.json") }) + "\\n");`,
      body,
      "",
    ].join("\n")
  );
  fs.writeFileSync(
    path.join(bin, "claude"),
    `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n`,
    {
      mode: 0o755,
    }
  );
  const project = path.join(parent, "home");
  fs.mkdirSync(project);
  const env = { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, NO_COLOR: "1" };
  return {
    records: (): {
      attempt: number;
      prompt: string;
      agents: boolean;
      skills: boolean;
      mcp: boolean;
    }[] =>
      fs.existsSync(record)
        ? fs
            .readFileSync(record, "utf8")
            .split("\n")
            .filter(Boolean)
            .map((l) => JSON.parse(l))
        : [],
    run: (args: string[], extra: Record<string, string> = {}) =>
      spawnSync(
        process.execPath,
        [
          CLI,
          "compat",
          "run",
          "--tool",
          "claude",
          ...args,
          "--no-sandbox",
          "--project-dir",
          project,
        ],
        { encoding: "utf8", timeout: 600_000, env: { ...env, ...extra } }
      ),
    runs: (): CompatRun[] => {
      const file = path.join(project, ".specgate", "compat", "runs.jsonl");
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

test("REQ-850 SCN-850a SCN-850b: the requirement through the harness — retried once, then passed, attempts and usage recorded", () => {
  const f = fakeClaude(
    `if (attempt === 1) { ${WRONG}\n${FEES_TEST}\n${USED(100)} } else { ${FEES}\n${FEES_TEST}\n${USED(200)} }`
  );
  try {
    const r = f.run(["--level", "H", "--task", "deliver", "--runs", "1"]);
    const [run] = f.runs();
    assert.ok(run, `${r.stdout}${r.stderr}`);
    const seen = f.records();
    // SCN-850a: the harness's prompt, not the task's one line; the rules and nothing else.
    assert.equal(seen.length, 2, JSON.stringify(run));
    assert.match(seen[0]!.prompt, /# Implement REQ-002/);
    assert.doesNotMatch(seen[0]!.prompt, /^Deliver REQ-002 of this project\.\s*$/);
    assert.deepEqual([seen[0]!.agents, seen[0]!.skills, seen[0]!.mcp], [true, false, false]);
    // SCN-850b
    assert.equal(run.level, "H");
    assert.equal(run.passed, true, JSON.stringify(run));
    assert.equal(run.attempts, 2);
    assert.ok(typeof run.promptChars === "number" && run.promptChars > 1000);
    assert.equal(run.tokensIn, 300);
    assert.equal(run.toolCalls, 2);
    assert.equal(run.cost, 0.02);
  } finally {
    f.done();
  }
});

test("REQ-850 SCN-850c: a task without a requirement is skipped at H", () => {
  const f = fakeClaude(FEES);
  try {
    f.run(["--level", "H", "--task", "unrequested", "--runs", "1"]);
    assert.equal(f.records().length, 0);
    const runs = f.runs();
    assert.ok(runs.every((x) => !x.ran));
    assert.equal(cellOf(runs).colour, "n/a");
  } finally {
    f.done();
  }
});

test("REQ-850 SCN-850d: the provider refused every attempt — the run is invalid with its words", () => {
  const f = fakeClaude(
    'console.log(JSON.stringify({ type: "result", is_error: true, result: "API Error: 401 invalid x-api-key" })); process.exit(1);'
  );
  try {
    f.run(["--level", "H", "--task", "deliver", "--runs", "1"]);
    const [run] = f.runs();
    assert.ok(run!.invalid, JSON.stringify(run));
    assert.equal(cellOf([run!]).runs, 0);
  } finally {
    f.done();
  }
});

test("REQ-850 SCN-850e: the harness refused to start — the run is invalid with its words, and no agent ran", () => {
  const f = fakeClaude(FEES);
  try {
    // A command with no {prompt_file}: the harness refuses it before any agent starts.
    f.run([
      "--level",
      "H",
      "--task",
      "deliver",
      "--runs",
      "1",
      "--agent-claude",
      "claude -p {extra}",
    ]);
    const [run] = f.runs();
    assert.equal(f.records().length, 0);
    assert.match(String(run!.invalid), /prompt_file/, JSON.stringify(run));
    assert.equal(cellOf([run!]).runs, 0);
  } finally {
    f.done();
  }
});

test("REQ-850 SCN-850f: git with no identity — the harness commits with the exam's and the run is judged", () => {
  const f = fakeClaude(`${FEES}\n${FEES_TEST}`);
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), "compat-h-git-"));
  const config = path.join(empty, "gitconfig");
  fs.writeFileSync(config, "");
  try {
    f.run(["--level", "H", "--task", "deliver", "--runs", "1"], {
      GIT_CONFIG_GLOBAL: config,
      GIT_CONFIG_NOSYSTEM: "1",
    });
    const [run] = f.runs();
    assert.ok(!run!.invalid, JSON.stringify(run));
    assert.equal(run!.passed, true, JSON.stringify(run));
    assert.equal(run!.attempts, 1);
  } finally {
    f.done();
    fs.rmSync(empty, { recursive: true, force: true });
  }
});

const hRun = (attempts: number, promptChars: number): CompatRun => ({
  tool: "claude",
  level: "H",
  version: "claude 9.9.9",
  model: "sonnet",
  task: "deliver",
  ran: true,
  check: true,
  hidden: true,
  testNamesReq: true,
  seconds: 60,
  exit: 0,
  at: "2026-12-09T00:00:00.000Z",
  passed: true,
  attempts,
  promptChars,
});

test("REQ-851 SCN-851a: the H cell shows median attempts and prompt size beside the verdict", () => {
  const runs = [hRun(1, 5400), hRun(1, 5600), hRun(2, 5500)];
  const cell = cellOf(runs);
  assert.deepEqual(
    [cell.colour, cell.passed, cell.runs, cell.attempts, cell.promptChars],
    ["green", 3, 3, 1, 5500]
  );
  const md = matrixMarkdown(tablesOf(runs), "2026-12-09");
  assert.match(md, /🟢 3\/3 · 60 s · attempts 1, prompt 5500 chars/);
  assert.match(md, /H the requirement through `specgate harness run`/);
});
