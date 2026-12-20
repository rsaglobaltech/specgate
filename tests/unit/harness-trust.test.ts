/**
 * harness-trust (REQ-972 … REQ-974): --resume over a merged or a spent branch,
 * the CI files protected whatever the provider, and paths added to the
 * protected ones without repeating them.
 */
export {};
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");
const {
  checkWriteScope,
  CI_CONFIG_PATHS,
  DEFAULT_PROTECTED_PATHS,
  droppedDefaults,
  protectedPathsOf,
  protectingPattern,
} = require("../../packages/core/src/domain/WriteScope");
const { PROVIDERS } = require("../../scripts/cli/commands/config/CiInitCommand");
const { readHarnessConfig } = require("../../packages/core/src/infrastructure/HarnessConfigFile");
const { existingBranchAction } = require("../../scripts/lib/harness-guard");

const madeDirs: string[] = [];
test.after(() => {
  for (const d of madeDirs)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const git = (dir: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return String(r.stdout).trim();
};

/** A project `harness run --req REQ-000` can gate, on the branch `main`. */
function project(extra: string[] = []) {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-trust-"));
  madeDirs.push(parent);
  const init = spawnSync(
    process.execPath,
    [CLI, "init", "--yes", "--out", parent, "--no-git", "--keep-matrix"],
    { encoding: "utf8" }
  );
  assert.equal(init.status, 0, init.stdout + init.stderr);
  const dir = path.join(parent, fs.readdirSync(parent)[0]);
  const spec = path.join(dir, "spec.md");
  fs.writeFileSync(
    spec,
    fs
      .readFileSync(spec, "utf8")
      .split("\n")
      .filter((l: string) => !l.includes("REQ-001"))
      .join("\n")
  );
  if (extra.length)
    fs.appendFileSync(path.join(dir, "harness.config.yaml"), ["", ...extra, ""].join("\n"));
  git(dir, "init", "-q", "-b", "main");
  git(dir, "config", "user.email", "t@t");
  git(dir, "config", "user.name", "t");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "seed");
  return { parent, dir };
}

/** An agent that logs the attempt it was started for and what it saw, then runs `body`. */
function agent(parent: string, body: string[] = []) {
  const file = path.join(parent, "agent.js");
  const log = path.join(parent, "agent.log");
  fs.writeFileSync(
    file,
    [
      'const fs = require("node:fs");',
      `fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({ attempt: process.env.AGENT_EVENTS_ATTEMPT, newer: fs.existsSync("newer.txt") }) + "\\n");`,
      'fs.mkdirSync("src", { recursive: true });',
      'fs.writeFileSync("src/a.js", "module.exports = " + Date.now() + ";\\n");',
      ...body,
      "",
    ].join("\n")
  );
  return {
    cmd: `"${process.execPath}" "${file}" {prompt_file}`,
    seen: () =>
      fs.existsSync(log)
        ? fs
            .readFileSync(log, "utf8")
            .trim()
            .split("\n")
            .map((l: string) => JSON.parse(l))
        : [],
  };
}

function run(dir: string, agentCmd: string, ...more: string[]) {
  const r = spawnSync(
    process.execPath,
    [CLI, "harness", "run", "--project-dir", dir, "--req", "REQ-000", "--agent", agentCmd, ...more],
    { encoding: "utf8", env: { ...process.env, NO_COLOR: "1", SPECGATE_SKIP_DOCTOR: "1" } }
  );
  return { status: r.status, out: r.stdout + r.stderr };
}

/** The branch as an earlier run leaves it: `attempts` archived prompts and its last commit. */
function earlierRun(dir: string, attempts: number, merged: boolean) {
  git(dir, "checkout", "-q", "-b", "harness/REQ-000");
  const prompts = path.join(dir, ".specops", "harness-prompts");
  fs.mkdirSync(prompts, { recursive: true });
  for (let i = 1; i <= attempts; i++)
    fs.writeFileSync(
      path.join(prompts, `REQ-000-2026-12-20T10-00-0${i}-000Z-attempt-${i}-agent.md`),
      "prompt\n"
    );
  git(dir, "add", "-A", "-f");
  git(dir, "commit", "-qm", "chore(REQ-000): attempt FAILED the gate");
  git(dir, "checkout", "-q", "main");
  if (!merged) return;
  git(dir, "merge", "-q", "--no-ff", "-m", "merge", "harness/REQ-000");
  fs.writeFileSync(path.join(dir, "newer.txt"), "newer\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "newer");
}

// ── REQ-972 ─────────────────────────────────────────────────────────────────

test("REQ-972 SCN-972a: --resume recreates a merged branch from the current base", () => {
  assert.equal(
    existingBranchAction({ exists: true, merged: true, resume: true, force: false }),
    "recreate"
  );
  const { parent, dir } = project();
  earlierRun(dir, 3, true);
  const a = agent(parent);
  const r = run(dir, a.cmd, "--resume", "--max-attempts", "3");
  assert.match(r.out, /harness\/REQ-000 is already merged — recreating it/, r.out);
  assert.doesNotMatch(r.out, /resuming at attempt/, r.out);
  assert.deepEqual(a.seen()[0], { attempt: "1", newer: true }, r.out);
});

test("REQ-972 SCN-972b: attempts already spent end with the reason and how to go on", () => {
  const { parent, dir } = project();
  earlierRun(dir, 3, false);
  const a = agent(parent);
  const before = git(dir, "rev-parse", "harness/REQ-000");
  const r = run(dir, a.cmd, "--resume", "--max-attempts", "3");
  assert.notEqual(r.status, 0, r.out);
  assert.deepEqual(a.seen(), [], "the agent is not started");
  assert.match(r.out, /3 of 3 attempts were already spent/, r.out);
  assert.match(r.out, /--max-attempts 4/, r.out);
  assert.match(r.out, /--force/, r.out);
  assert.equal(git(dir, "rev-parse", "harness/REQ-000"), before, "the branch is as it was");
});

test("REQ-972 SCN-972c: an interrupted branch still resumes where it was", () => {
  const { parent, dir } = project();
  earlierRun(dir, 2, false);
  const a = agent(parent);
  const r = run(dir, a.cmd, "--resume", "--max-attempts", "3");
  assert.match(r.out, /resuming at attempt 3/, r.out);
  assert.equal(a.seen()[0].attempt, "3", r.out);
});

// ── REQ-973 ─────────────────────────────────────────────────────────────────

test("REQ-973 SCN-973a: every file `ci init` writes is protected, edited or created", () => {
  const providers = Object.values(PROVIDERS) as Array<{ dest: string }>;
  assert.ok(providers.length >= 4);
  for (const { dest } of providers) {
    assert.ok(protectingPattern(dest), `${dest} is protected`);
    for (const changes of [
      { modified: [dest], added: [] },
      { modified: [], added: [dest] },
    ])
      assert.deepEqual(
        checkWriteScope(changes).map((v: { path: string }) => v.path),
        [dest]
      );
  }
  assert.deepEqual(Object.keys(CI_CONFIG_PATHS).sort(), Object.keys(PROVIDERS).sort());
});

test("REQ-973 SCN-973b: an attempt that creates .gitlab-ci.yml fails, naming it", () => {
  const { parent, dir } = project();
  const a = agent(parent, ['fs.writeFileSync(".gitlab-ci.yml", "test: { script: [true] }\\n");']);
  const r = run(dir, a.cmd, "--max-attempts", "1");
  assert.notEqual(r.status, 0, r.out);
  assert.match(r.out, /agent_touched_protected_path/, r.out);
  assert.match(r.out, /\.gitlab-ci\.yml/, r.out);
});

// ── REQ-974 ─────────────────────────────────────────────────────────────────

test("REQ-974 SCN-974a: protected_paths_extra adds to the defaults", () => {
  const { parent, dir } = project(["protected_paths_extra:", '  - "infra/**"']);
  assert.deepEqual(readHarnessConfig(dir).protectedPathsExtra, ["infra/**"]);
  const a = agent(parent, [
    'fs.appendFileSync("CLAUDE.md", "x\\n");',
    'fs.mkdirSync("infra", { recursive: true });',
    'fs.writeFileSync("infra/main.tf", "changed\\n");',
  ]);
  fs.mkdirSync(path.join(dir, "infra"));
  fs.writeFileSync(path.join(dir, "infra", "main.tf"), "as it was\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "infra");
  const r = run(dir, a.cmd, "--max-attempts", "1");
  assert.match(r.out, /infra\/main\.tf/, r.out);
  assert.match(r.out, /CLAUDE\.md/, r.out);
});

test("REQ-974: the list the guard reads — defaults, replaced, and added to", () => {
  assert.deepEqual(protectedPathsOf({}), [...DEFAULT_PROTECTED_PATHS]);
  assert.deepEqual(protectedPathsOf({ protectedPaths: ["a"] }), ["a"], "still replaces");
  assert.deepEqual(protectedPathsOf({ protectedPaths: ["a"], protectedPathsExtra: ["b", "a"] }), [
    "a",
    "b",
  ]);
  assert.deepEqual(protectedPathsOf({ protectedPathsExtra: ["b"] }), [
    ...DEFAULT_PROTECTED_PATHS,
    "b",
  ]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-trust-"));
  madeDirs.push(dir);
  fs.writeFileSync(path.join(dir, "harness.config.yaml"), "protected_paths_extra: infra\n");
  assert.throws(() => readHarnessConfig(dir), /protected_paths_extra/);
});

test("REQ-974 SCN-974b: harness doctor names the defaults protected_paths leaves out", () => {
  assert.deepEqual(droppedDefaults([]), []);
  assert.ok(droppedDefaults([".gitlab-ci.yml"]).includes("spec.md"));
  assert.ok(!droppedDefaults([".gitlab-ci.yml"]).includes(".gitlab-ci.yml"));
  const { dir } = project(["protected_paths:", "  - .gitlab-ci.yml"]);
  const doctor = (...more: string[]) =>
    spawnSync(
      process.execPath,
      [CLI, "harness", "doctor", "--no-probe", "--project-dir", dir, ...more],
      { encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } }
    );
  const json = JSON.parse(doctor("--json").stdout);
  const found = json.status.filter((d: { code: string }) => d.code === "protected_paths_narrowed");
  assert.equal(found.length, 1, JSON.stringify(json.status));
  assert.equal(found[0].severity, "warning");
  assert.match(found[0].message, /CLAUDE\.md/);
  assert.match(found[0].fix, /protected_paths_extra/);
  const text = doctor();
  assert.match(text.stdout, /protected_paths.*leaves out/, text.stdout + text.stderr);
});
