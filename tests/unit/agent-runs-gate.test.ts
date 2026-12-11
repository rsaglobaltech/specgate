/**
 * agent-runs-gate REQ-861, REQ-862 (#585): the agent inside the harness runs
 * its requirement's gate itself, through this specgate's own path, and the
 * run changes nothing.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0]!.replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");
const NL = "\n";
const ENV = { ...process.env, NO_COLOR: "1", SPECGATE_SKIP_DOCTOR: "1" };

/** A script agent that keeps the prompt it was given as `<name>.prompt.md`, then runs `body`. */
function agent(parent: string, name: string, body = ""): string {
  const file = path.join(parent, `${name}.js`);
  const kept = path.join(parent, `${name}.prompt.md`);
  fs.writeFileSync(
    file,
    [
      'const fs = require("fs");',
      `fs.writeFileSync(${JSON.stringify(kept)}, fs.readFileSync(process.argv[2], "utf8"));`,
      body,
      "",
    ].join(NL)
  );
  return `"${process.execPath}" "${file}" {prompt_file}`;
}

/** A project whose gate runs `tests.js`, which passes once src/work.ts says `work = 1`. */
function project(parent: string, config: string[] = [], profiles: Record<string, string> = {}) {
  const out = path.join(parent, "out");
  fs.mkdirSync(out);
  const init = spawnSync(process.execPath, [CLI, "init", "--yes", "--out", out, "--no-git"], {
    encoding: "utf8",
    env: ENV,
  });
  assert.equal(init.status, 0, init.stdout + init.stderr);
  const dir = path.join(out, fs.readdirSync(out)[0]!);
  const tests = path.join(parent, "tests.js");
  fs.writeFileSync(
    tests,
    'const fs = require("fs"); process.exit(fs.existsSync("src/work.ts") && /work = 1/.test(fs.readFileSync("src/work.ts", "utf8")) ? 0 : 1);'
  );
  if (Object.keys(profiles).length) {
    fs.mkdirSync(path.join(dir, ".harness"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, ".harness", "profiles.yaml"),
      [
        "profiles_version: 1",
        "profiles:",
        ...Object.entries(profiles).flatMap(([n, a]) => [
          `  ${n}:`,
          `    agent: ${JSON.stringify(a)}`,
        ]),
        "",
      ].join(NL)
    );
  }
  fs.writeFileSync(
    path.join(dir, "harness.config.yaml"),
    [
      "harness_version: 1",
      `test_cmd: ${JSON.stringify(`"${process.execPath}" "${tests}"`)}`,
      ...config,
      "",
    ].join(NL)
  );
  const git = (...args: string[]) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "T");
  git("add", "-A");
  git("commit", "-qm", "chore: seed");
  return dir;
}

/** What an agent leaves in its worktree before it stops: a test naming REQ-000, and the code. */
function agentWork(dir: string, work: number) {
  fs.mkdirSync(path.join(dir, "tests"), { recursive: true });
  fs.writeFileSync(path.join(dir, "tests", "health.test.js"), "// REQ-000 SCN-000a\n");
  fs.mkdirSync(path.join(dir, "src"), { recursive: true });
  fs.writeFileSync(path.join(dir, "src", "work.ts"), `export const work = ${work};\n`);
}

const statusOf = (dir: string) =>
  spawnSync("git", ["status", "--porcelain", "--untracked-files=all"], {
    cwd: dir,
    encoding: "utf8",
  }).stdout;
const matrixOf = (dir: string) =>
  fs.readFileSync(path.join(dir, "docs", "specs", "traceability.md"), "utf8");

function gate(dir: string) {
  const r = spawnSync(process.execPath, [CLI, "harness", "gate", "REQ-000", "--json"], {
    cwd: dir,
    encoding: "utf8",
    env: ENV,
  });
  let doc: { gate?: Record<string, unknown> } = {};
  try {
    doc = JSON.parse(r.stdout);
  } catch {
    // left empty: the assertions below say what was printed
  }
  return { status: r.status, doc, said: `${r.stdout}${r.stderr}` };
}

test("REQ-861 SCN-861a: a red gate is said, and the worktree is left as it was", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "agent-runs-gate-"));
  try {
    const dir = project(parent);
    agentWork(dir, 0);
    const before = { status: statusOf(dir), matrix: matrixOf(dir) };
    const r = gate(dir);
    assert.equal(r.status, 1, r.said);
    assert.equal(r.doc.gate?.ok, false, r.said);
    assert.match(String(r.doc.gate?.stage), /^test command/, r.said);
    assert.equal(statusOf(dir), before.status, "the gate left a file changed");
    assert.equal(matrixOf(dir), before.matrix, "the gate rewrote the matrix");
  } finally {
    fs.rmSync(parent, { recursive: true, force: true, maxRetries: 10 });
  }
});

test("REQ-861 SCN-861b: a green gate, the agent checks skipped and no agent started", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "agent-runs-gate-"));
  try {
    const reviewer = agent(parent, "reviewer", 'console.log("VERDICT: FAIL");');
    const dir = project(
      parent,
      [
        "checks:",
        "  - name: review",
        '    run: "builtin:review"',
        "    when: end",
        "    gate: true",
        "    profile: reviewer",
      ],
      { reviewer }
    );
    agentWork(dir, 1);
    const r = gate(dir);
    assert.equal(r.status, 0, r.said);
    assert.equal(r.doc.gate?.ok, true, r.said);
    assert.ok(!fs.existsSync(path.join(parent, "reviewer.prompt.md")), "a reviewer was started");
    const checks = (r.doc.gate?.checks || []) as Array<{ name: string; skipped?: string }>;
    const review = checks.find((c) => c.name === "review");
    assert.ok(review, r.said);
    assert.match(String(review!.skipped), /harness runs it after the attempt/);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true, maxRetries: 10 });
  }
});

test("REQ-862 SCN-862a: on the machine, the prompt names the gate with this specgate's path, and Claude Code may run it", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "agent-runs-gate-"));
  try {
    const dir = project(parent);
    const implementer = agent(
      parent,
      "implementer",
      'fs.mkdirSync("src",{recursive:true}); fs.writeFileSync("src/work.ts", "export const work = 1;\\n");'
    );
    const run = spawnSync(
      process.execPath,
      [
        CLI,
        "harness",
        "run",
        "--project-dir",
        dir,
        "--req",
        "REQ-000",
        "--agent",
        implementer,
        "--max-attempts",
        "1",
        "--skip-doctor",
      ],
      { encoding: "utf8", env: ENV }
    );
    const p = fs.readFileSync(path.join(parent, "implementer.prompt.md"), "utf8");
    // This specgate: by its path, or as `specgate` when the PATH's is this one.
    const line = /`([^`]*harness gate REQ-000)`/.exec(p);
    assert.ok(line, `${run.stdout}${run.stderr}\n${p}`);
    assert.ok(
      line![1].includes(CLI) || line![1] === "specgate harness gate REQ-000",
      `not this specgate: ${line![1]}`
    );
    assert.doesNotMatch(p, /Do not run `specgate` yourself/);

    // Claude Code in print mode is allowed the gate command, beside the tests.
    const dry = spawnSync(
      process.execPath,
      [
        CLI,
        "harness",
        "run",
        "--project-dir",
        dir,
        "--req",
        "REQ-000",
        "--dry-run",
        "--agent",
        "claude -p --permission-mode acceptEdits < {prompt_file}",
      ],
      { encoding: "utf8", env: ENV }
    );
    const said = `${dry.stdout}${dry.stderr}`;
    assert.match(said, /Claude Code may run[^\n]*harness gate/, said);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true, maxRetries: 10 });
  }
});

test("REQ-862 SCN-862b: in a sandbox, the prompt is as before", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "agent-runs-gate-"));
  try {
    const dir = project(parent, ["sandbox: node:22"]);
    const r = spawnSync(
      process.execPath,
      [CLI, "harness", "prompt", "REQ-000", "--project-dir", dir],
      {
        encoding: "utf8",
        env: ENV,
      }
    );
    const p = `${r.stdout}${r.stderr}`;
    assert.match(p, /# Implement REQ-000/, p);
    assert.doesNotMatch(p, /harness gate REQ-000/);
    assert.match(p, /Do not run `specgate` yourself/);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true, maxRetries: 10 });
  }
});
