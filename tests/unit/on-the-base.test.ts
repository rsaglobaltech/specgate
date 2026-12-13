"use strict";

/**
 * REQ-956 — on the base branch there is nothing to compare with: the main
 * line is never measured against itself, locally or in CI.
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
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stdout}${r.stderr}`);
  return r.stdout.trim();
}

function commit(dir: string, file: string, text: string) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", `chore: ${file}`);
}

/** An adopted project with one quality check, committed on `main`. */
function project() {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-onbase-"));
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
  fs.writeFileSync(
    file,
    `${kept.trimEnd()}\nchecks:\n  - name: noop\n    run: "${process.execPath} -e 0"\n    when: attempt\n    runner: local\n`
  );
  git(dir, "init", "-q", "-b", "main");
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "chore: start");
  return { parent, dir };
}

const CI_VARS = [
  "SPECGATE_BASE",
  "GITHUB_BASE_REF",
  "GITHUB_HEAD_REF",
  "GITHUB_REF_NAME",
  "CI_MERGE_REQUEST_TARGET_BRANCH_NAME",
  "CI_COMMIT_REF_NAME",
  "SYSTEM_PULLREQUEST_TARGETBRANCH",
  "BUILD_SOURCEBRANCH",
  "CHANGE_TARGET",
  "BRANCH_NAME",
];

function cli(dir: string, extraEnv: Record<string, string>, ...args: string[]) {
  const env: Record<string, string | undefined> = { ...process.env, NO_COLOR: "1", ...GIT_ENV };
  for (const v of CI_VARS) delete env[v];
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: dir,
    encoding: "utf8",
    env: { ...env, ...extraEnv },
  });
}

/** The base `quality run --json` measured against. */
function baseOf(dir: string, env: Record<string, string> = {}, ...more: string[]) {
  const r = cli(dir, env, "quality", "run", "--stage", "attempt", "--json", ...more);
  const j = JSON.parse(r.stdout.slice(r.stdout.indexOf("{")));
  assert.ok(j.quality && j.quality.base, r.stdout + r.stderr);
  return j.quality.base;
}

test("REQ-956 SCN-956a: the first check after adopting, on main", () => {
  const { dir } = project();
  fs.appendFileSync(path.join(dir, ".specgate/gate.yaml"), "# tuned on day one\n");
  const r = cli(dir, {}, "check");
  const text = r.stdout + r.stderr;
  assert.doesNotMatch(text, /controls_changed_on_branch/, text);
  assert.match(text, /this is main, the base branch: nothing to compare with/, text);
});

test("REQ-956 SCN-956b: a CI build of main", () => {
  const { dir } = project();
  const r = cli(dir, {}, "quality", "run", "--stage", "ci", "--json");
  const j = JSON.parse(r.stdout.slice(r.stdout.indexOf("{")));
  assert.doesNotMatch(r.stdout + r.stderr, /quality_base_unknown/, r.stdout + r.stderr);
  const failed = (j.quality.outcomes || []).filter((o: { name: string; ok: boolean }) => !o.ok);
  assert.deepEqual(
    failed.map((o: { name: string }) => o.name),
    [],
    r.stdout
  );
  assert.deepEqual(j.quality.changed, []);
});

test("REQ-956 SCN-956c: a branch still compares with main", () => {
  const { dir } = project();
  git(dir, "switch", "-q", "-c", "my-change");
  commit(dir, "lib/more.js", "module.exports = 3;\n");
  const base = baseOf(dir);
  assert.equal(base.ref, "main");
});
