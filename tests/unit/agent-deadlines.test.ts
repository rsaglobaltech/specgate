/**
 * agent-deadlines REQ-857, REQ-858 (#588): every agent specgate starts has a
 * time limit, and the harness agent is told its limits.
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

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "agent-deadlines-"));
const rm = (d: string) => fs.rmSync(d, { recursive: true, force: true, maxRetries: 10 });
const gitIn =
  (dir: string) =>
  (...args: string[]) =>
    spawnSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", ...args], {
      cwd: dir,
      encoding: "utf8",
    });

/** A script that never returns: it holds a child of its own, as a real agent's tools do. */
function hangingAgent(parent: string, before = ""): string {
  const file = path.join(parent, "hang.js");
  fs.writeFileSync(
    file,
    [
      'const fs = require("fs");',
      before,
      'require("child_process").spawn(process.execPath, ["-e", "setInterval(()=>{},1000)"], { stdio: "inherit" });',
      "setInterval(() => {}, 1000);",
      "",
    ].join(NL)
  );
  return `"${process.execPath}" "${file}"`;
}

test("REQ-857 SCN-857a: a drafting agent that hangs is stopped at its limit, and what it wrote outside is put back", () => {
  const dir = tmp();
  try {
    const git = gitIn(dir);
    git("init", "-q");
    fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
    fs.writeFileSync(path.join(dir, "docs", "notes.md"), "before\n");
    git("add", "-A");
    git("commit", "-q", "-m", "start");
    const command = hangingAgent(
      dir,
      'fs.writeFileSync("docs/notes.md", "the agent was here\\n");'
    );
    git("add", "-A");
    git("commit", "-q", "-m", "agent");
    // In a child process, with a deadline of its own: run here, a hang would hold the test runner.
    const driver = path.join(dir, "..", `drive-${path.basename(dir)}.js`);
    fs.writeFileSync(
      driver,
      `const { runConfinedAgent } = require(${JSON.stringify(require.resolve("../../scripts/draft/confined-agent"))});` +
        `process.stdout.write(JSON.stringify(runConfinedAgent(${JSON.stringify({ projectDir: dir, changeId: "draft-x", command, prompt: "draft", showOutput: false })})));`
    );
    const started = Date.now();
    const child = spawnSync(process.execPath, [driver], {
      encoding: "utf8",
      env: { ...process.env, SPECGATE_AGENT_TIMEOUT: "1" },
      timeout: 30_000,
      killSignal: "SIGKILL",
    });
    fs.rmSync(driver, { force: true });
    assert.ok(child.stdout, `it ended: ${child.error || child.stderr}`);
    const run = JSON.parse(child.stdout);
    assert.ok(Date.now() - started < 20_000, "it ended at the limit, not when the agent did");
    assert.equal(run.ok, false);
    assert.equal(run.problem, "agent_timed_out");
    assert.match(run.detail, /1 s/);
    assert.match(run.detail, /SPECGATE_AGENT_TIMEOUT/);
    assert.deepEqual(run.reverted, ["docs/notes.md"]);
    assert.equal(
      fs.readFileSync(path.join(dir, "docs", "notes.md"), "utf8").replace(/\r\n/g, "\n"),
      "before\n"
    );
  } finally {
    rm(dir);
  }
});

test("REQ-857: an agent that reads its prompt on stdin still gets it", () => {
  const { runConfinedAgent } = require("../../scripts/draft/confined-agent");
  const dir = tmp();
  try {
    const git = gitIn(dir);
    git("init", "-q");
    fs.writeFileSync(path.join(dir, "seed.md"), "x\n");
    git("add", "-A");
    git("commit", "-q", "-m", "start");
    const script = path.join(os.tmpdir(), `stdin-agent-${process.pid}.js`);
    fs.writeFileSync(
      script,
      'const fs=require("fs");const t=fs.readFileSync(0,"utf8");fs.mkdirSync("docs/specs/changes/draft-y",{recursive:true});fs.writeFileSync("docs/specs/changes/draft-y/got.md",t);'
    );
    const run = runConfinedAgent({
      projectDir: dir,
      changeId: "draft-y",
      command: `"${process.execPath}" "${script}"`,
      prompt: "the prompt on stdin",
      showOutput: false,
    });
    fs.rmSync(script, { force: true });
    assert.equal(run.ok, true, run.detail);
    assert.equal(
      fs.readFileSync(path.join(dir, "docs/specs/changes/draft-y/got.md"), "utf8"),
      "the prompt on stdin"
    );
  } finally {
    rm(dir);
  }
});

test("REQ-857 SCN-857b: `change author` with an agent that hangs exits at its limit", () => {
  const parent = tmp();
  try {
    const init = spawnSync(process.execPath, [CLI, "init", "--yes", "--out", parent, "--no-git"], {
      encoding: "utf8",
    });
    assert.equal(init.status, 0, init.stdout + init.stderr);
    const dir = path.join(parent, fs.readdirSync(parent)[0]!);
    const git = gitIn(dir);
    git("init", "-q");
    git("add", "-A");
    git("commit", "-q", "-m", "seed");
    const made = spawnSync(
      process.execPath,
      [CLI, "change", "new", "slow-one", "--capability", "core", "--project-dir", dir],
      { encoding: "utf8", cwd: dir }
    );
    assert.equal(made.status, 0, made.stdout + made.stderr);
    git("add", "-A");
    git("commit", "-q", "-m", "the change");
    const started = Date.now();
    const r = spawnSync(
      process.execPath,
      [
        CLI,
        "change",
        "author",
        "slow-one",
        "--artifact",
        "discover",
        "--agent",
        `${hangingAgent(parent)} {prompt_file}`,
      ],
      {
        encoding: "utf8",
        cwd: dir,
        env: { ...process.env, SPECGATE_AGENT_TIMEOUT: "1", NO_COLOR: "1" },
        timeout: 60_000,
      }
    );
    const out = `${r.stdout}${r.stderr}`;
    assert.ok(Date.now() - started < 30_000, `it ended at the limit: ${out}`);
    assert.equal(r.status, 1, out);
    assert.match(out, /1 s/);
    assert.match(out, /SPECGATE_AGENT_TIMEOUT/);
  } finally {
    rm(parent);
  }
});

/** A harness project whose first attempt passes; the agent keeps its prompt beside the project. */
function harnessRun(config: string[]) {
  const parent = tmp();
  const out = path.join(parent, "out");
  fs.mkdirSync(out);
  const init = spawnSync(
    process.execPath,
    [CLI, "init", "--yes", "--out", out, "--no-git", "--keep-matrix"],
    { encoding: "utf8" }
  );
  assert.equal(init.status, 0, init.stdout + init.stderr);
  const dir = path.join(out, fs.readdirSync(out)[0]!);
  const spec = path.join(dir, "spec.md");
  fs.writeFileSync(
    spec,
    fs
      .readFileSync(spec, "utf8")
      .split(NL)
      .filter((l) => !l.includes("REQ-001"))
      .join(NL)
  );
  const tests = path.join(parent, "tests.js");
  fs.writeFileSync(tests, "process.exit(0);");
  fs.writeFileSync(
    path.join(dir, "harness.config.yaml"),
    [
      "harness_version: 1",
      `test_cmd: ${JSON.stringify(`"${process.execPath}" "${tests}"`)}`,
      ...config,
      "",
    ].join(NL)
  );
  const git = gitIn(dir);
  git("init", "-q", "-b", "main");
  // The harness refuses a repository with no git identity (CI runners have none).
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "T");
  git("add", "-A");
  git("commit", "-qm", "chore: seed");
  const kept = path.join(parent, "prompt.md");
  const agentFile = path.join(parent, "agent.js");
  fs.writeFileSync(
    agentFile,
    `const fs=require("fs");fs.writeFileSync(${JSON.stringify(kept)}, fs.readFileSync(process.argv[2],"utf8"));` +
      'fs.mkdirSync("src",{recursive:true});fs.writeFileSync("src/work.ts","export const work = 1;\\n");'
  );
  const r = spawnSync(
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
      `"${process.execPath}" "${agentFile}" {prompt_file}`,
      "--max-attempts",
      "2",
      "--skip-doctor",
    ],
    { encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } }
  );
  const said = `${r.stdout}${r.stderr}`;
  assert.ok(fs.existsSync(kept), said);
  const prompt = fs.readFileSync(kept, "utf8");
  rm(parent);
  return prompt;
}

const limitsOf = (prompt: string) => {
  const at = prompt.indexOf("## Your limits");
  assert.ok(at >= 0, prompt);
  const rest = prompt.slice(at + 3);
  const next = rest.indexOf("\n## ");
  return next < 0 ? rest : rest.slice(0, next);
};

test("REQ-858 SCN-858a: the prompt states the time, the attempt and the budget", () => {
  const limits = limitsOf(harnessRun(["timeouts: { agent: 300 }", "max_cost_usd: 5"]));
  assert.match(limits, /300 seconds/);
  assert.match(limits, /timeouts\.agent/);
  assert.match(limits, /attempt 1 of 2/i);
  assert.match(limits, /\$5\.00/);
  assert.match(limits, /\$0\.00 spent/);
});

test("REQ-858 SCN-858b: with no budget the prompt states the time and the attempt only", () => {
  const limits = limitsOf(harnessRun([]));
  assert.match(limits, /\d+ seconds/);
  assert.match(limits, /attempt 1 of 2/i);
  assert.doesNotMatch(limits, /max_cost_usd|max_tokens|\$/);
});
