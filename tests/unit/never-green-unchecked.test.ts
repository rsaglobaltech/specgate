"use strict";

/**
 * REQ-911…REQ-914 — a quality check that could not check never passes: no
 * base branch, a SARIF never written, an agent check with no agent, and a
 * mutation tool given nothing to mutate (#618).
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT_DIR = require("node:path").resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");

const madeDirs: string[] = [];
require("node:test").after(() => {
  for (const d of madeDirs)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const GIT_ENV = {
  GIT_AUTHOR_NAME: "t",
  GIT_AUTHOR_EMAIL: "t@example.com",
  GIT_COMMITTER_NAME: "t",
  GIT_COMMITTER_EMAIL: "t@example.com",
};

function git(dir: string, ...args: string[]) {
  const r = spawnSync("git", args, {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, ...GIT_ENV },
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
}

/**
 * An adopted project with these checks, committed on `branch` in a repository
 * with no remote; `main` too when `withMain`.
 */
function project(checks: string[], branch = "feature/x", withMain = false) {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-nevergreen-"));
  madeDirs.push(parent);
  const dir = path.join(parent, "app");
  fs.mkdirSync(path.join(dir, "lib"), { recursive: true });
  fs.writeFileSync(path.join(dir, "package.json"), '{"name":"d","version":"1.0.0"}');
  fs.writeFileSync(path.join(dir, "lib/index.js"), "module.exports = {};\n");
  const adopt = spawnSync(
    process.execPath,
    [CLI, "adopt", "--project-dir", dir, "--no-capabilities"],
    {
      encoding: "utf8",
      env: { ...process.env, NO_COLOR: "1" },
    }
  );
  assert.equal(adopt.status, 0, adopt.stdout + adopt.stderr);
  const file = path.join(dir, "harness.config.yaml");
  const kept = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "harness_version: 1\n";
  fs.writeFileSync(file, `${kept.trimEnd()}\nchecks:\n${checks.join("\n")}\n`);
  git(dir, "init", "-q", "-b", withMain ? "main" : branch);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "chore: start");
  if (withMain) git(dir, "switch", "-q", "-c", branch);
  return dir;
}

function cli(dir: string, ...args: string[]) {
  const env: Record<string, string | undefined> = { ...process.env, NO_COLOR: "1", ...GIT_ENV };
  delete env.SPECGATE_BASE;
  delete env.GITHUB_BASE_REF;
  return spawnSync(process.execPath, [CLI, ...args], { cwd: dir, encoding: "utf8", env });
}

const json = (r: { stdout: string }) => JSON.parse(r.stdout.slice(r.stdout.indexOf("{")));

/** A local check whose tool writes one finding, in a file the work never touched. */
const scanAllDebt = [
  "  - name: scan",
  `    run: "${process.execPath} -e \\"require('fs').mkdirSync('.specgate/quality',{recursive:true});require('fs').writeFileSync('.specgate/quality/scan.sarif',JSON.stringify({version:'2.1.0',runs:[{results:[{ruleId:'R1',message:{text:'old'},locations:[{physicalLocation:{artifactLocation:{uri:'lib/index.js'},region:{startLine:1}}}]}]}]}))\\""`,
  "    when: attempt",
  "    runner: local",
  "    scope: diff",
  "    sarif: .specgate/quality/scan.sarif",
];

// ── REQ-911 ─────────────────────────────────────────────────────────────────

test("REQ-911 SCN-911a: no base in CI fails the gate", () => {
  const dir = project([
    "  - name: noop",
    `    run: "${process.execPath} -e 0"`,
    "    when: attempt",
    "    runner: local",
  ]);
  const r = cli(dir, "check", "--ci");
  const out = r.stdout + r.stderr;
  assert.equal(r.status, 1, out);
  assert.match(out, /quality_base_unknown/);
  assert.match(out, /fetch-depth: 0/);
  assert.match(out, /--base/);
  assert.match(out, /SPECGATE_BASE/);
});

test("REQ-911 SCN-911b: no base outside CI warns and counts every new finding", () => {
  const dir = project(scanAllDebt);
  const r = cli(dir, "quality", "run", "--stage", "attempt");
  const out = r.stdout + r.stderr;
  assert.equal(r.status, 1, out);
  assert.match(out, /quality_base_unknown/);
  assert.match(out, /1 new finding/);
});

test("REQ-911 SCN-911b: with a base, the untouched file's finding does not count", () => {
  const dir = project(scanAllDebt, "feature/x", true);
  const r = cli(dir, "quality", "run", "--stage", "attempt");
  const out = r.stdout + r.stderr;
  assert.equal(r.status, 0, out);
  assert.doesNotMatch(out, /quality_base_unknown/);
});

test("REQ-911 SCN-911c: the commits check is skipped, not passed", () => {
  const dir = project(["  - name: commits", "    run: builtin:commits", "    when: attempt"]);
  const r = cli(dir, "quality", "run", "--stage", "attempt", "--json");
  const commits = json(r).quality.outcomes.find((o: { name: string }) => o.name === "commits");
  assert.ok(commits, r.stdout);
  assert.match(commits.skipped, /base branch/);
  assert.equal(commits.ok, false);
});

// ── REQ-912 ─────────────────────────────────────────────────────────────────

test("REQ-912 SCN-912a: exit 0 with no SARIF fails", () => {
  const dir = project(
    [
      "  - name: scan",
      `    run: "${process.execPath} -e 0"`,
      "    when: attempt",
      "    runner: local",
      "    sarif: out/scan.sarif",
    ],
    "feature/x",
    true
  );
  const r = cli(dir, "quality", "run", "--stage", "attempt");
  const out = r.stdout + r.stderr;
  assert.equal(r.status, 1, out);
  assert.match(out, /exited 0 without writing out\/scan\.sarif/);
});

// ── REQ-913 ─────────────────────────────────────────────────────────────────

test("REQ-913 SCN-913a: a review with no agent is skipped", () => {
  const { agentChecks } = require("../../scripts/harness/run/gate");
  const { runCheck } = require("../../scripts/lib/quality-run");
  const dir = project([], "feature/x", true);
  const agents = agentChecks(dir, { id: "REQ-001" }, { agent: "" }, 5000, "");
  const check = {
    name: "review",
    run: "builtin:review",
    when: "end",
    gate: true,
    runner: "local",
    env: [],
    volumes: [],
    scope: "diff",
    timeout: 60,
  };
  const ctx = { req: "REQ-001", base: "main", changedFiles: [], reportDir: ".specgate/quality/t" };
  const o = runCheck(dir, check, ctx, { diffCoverage: null, mutationScore: null }, agents);
  assert.equal(o.ok, false);
  assert.match(o.skipped, /profile:/);
  const adversary = runCheck(
    dir,
    { ...check, name: "adversary", run: "builtin:adversary" },
    ctx,
    { diffCoverage: null, mutationScore: null },
    agents
  );
  assert.equal(adversary.ok, false);
  assert.ok(adversary.skipped, JSON.stringify(adversary));
});

// ── REQ-914 ─────────────────────────────────────────────────────────────────

test("REQ-914 SCN-914a: no changed class, no PIT run", () => {
  const dir = project(
    [
      "  - name: mutation",
      `    run: "${process.execPath} -e \\"require('fs').writeFileSync('ran.txt','-DtargetClasses={changed_classes}')\\""`,
      "    when: end",
      "    runner: local",
    ],
    "feature/x",
    true
  );
  fs.writeFileSync(path.join(dir, "lib/index.js"), "module.exports = { a: 1 };\n");
  const r = cli(dir, "quality", "run", "--stage", "end");
  const out = r.stdout + r.stderr;
  assert.equal(r.status, 0, out);
  assert.equal(fs.existsSync(path.join(dir, "ran.txt")), false, "the tool must not run");
  const j = json(cli(dir, "quality", "run", "--stage", "end", "--json"));
  const m = j.quality.outcomes.find((o: { name: string }) => o.name === "mutation");
  assert.equal(m.ok, true);
  assert.match(JSON.stringify(j), /nothing changed to mutate/);
});
