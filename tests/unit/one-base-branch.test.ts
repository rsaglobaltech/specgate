"use strict";

/**
 * REQ-920…REQ-922 — one base branch for every command, gitflow included; a
 * named base is never replaced; a stale local branch is not the base (#619).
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
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-base-"));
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

/** The project pushed to a bare origin and cloned, origin's default `main`. */
function cloned(dir: string, parent: string) {
  const bare = path.join(parent, "origin.git");
  git(parent, "clone", "-q", "--bare", dir, bare);
  const clone = path.join(parent, "clone");
  git(parent, "clone", "-q", bare, clone);
  return clone;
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

/** A gitflow clone: main, develop one commit ahead, feature/cart from develop. */
function gitflow() {
  const { parent, dir } = project();
  git(dir, "switch", "-q", "-c", "develop");
  commit(dir, "lib/dev.js", "module.exports = 1;\n");
  git(dir, "switch", "-q", "main");
  const clone = cloned(dir, parent);
  git(clone, "switch", "-q", "-c", "feature/cart", "origin/develop");
  commit(clone, "lib/cart.js", "module.exports = 2;\n");
  return clone;
}

// ── REQ-920 ─────────────────────────────────────────────────────────────────

test("REQ-920 SCN-920a: a feature branch of a gitflow project compares with develop", () => {
  const clone = gitflow();
  const base = baseOf(clone);
  assert.match(base.ref, /^(origin\/)?develop$/);
  assert.equal(base.source, "gitflow");
  const r = cli(clone, {}, "quality", "run", "--stage", "attempt", "--json");
  const j = JSON.parse(r.stdout.slice(r.stdout.indexOf("{")));
  assert.deepEqual(j.quality.changed, ["lib/cart.js"]);
});

test("REQ-920 SCN-920b: a hotfix branch compares with main", () => {
  const clone = gitflow();
  git(clone, "switch", "-q", "-c", "hotfix/1.0.1", "origin/main");
  commit(clone, "lib/fix.js", "module.exports = 3;\n");
  const base = baseOf(clone);
  assert.match(base.ref, /^(origin\/)?main$/);
  assert.equal(base.source, "gitflow");
});

test("REQ-920 SCN-920c: a pull request in CI compares with its target", () => {
  const clone = gitflow();
  git(clone, "switch", "-q", "--detach", "feature/cart");
  const base = baseOf(clone, { GITHUB_BASE_REF: "develop", GITHUB_HEAD_REF: "feature/cart" });
  assert.match(base.ref, /^(origin\/)?develop$/);
  assert.equal(base.source, "pull-request");
});

test("REQ-920 SCN-920c: Azure's refs/heads/ prefix is dropped", () => {
  const clone = gitflow();
  git(clone, "switch", "-q", "--detach", "feature/cart");
  const base = baseOf(clone, { SYSTEM_PULLREQUEST_TARGETBRANCH: "refs/heads/develop" });
  assert.match(base.ref, /^(origin\/)?develop$/);
});

test("REQ-920 SCN-920d: a trunk-based project is judged as before", () => {
  const { dir } = project();
  git(dir, "switch", "-q", "-c", "my-change");
  commit(dir, "lib/x.js", "module.exports = 4;\n");
  assert.equal(baseOf(dir).ref, "main");
});

test("REQ-920: the candidates, in order", () => {
  const { baseCandidates } = require("../../packages/core/src/domain/BaseBranch");
  const refs = (input: object) =>
    baseCandidates({
      explicit: "",
      env: {},
      branch: "",
      prBase: null,
      originHead: null,
      ...input,
    }).map((c: { ref: string; source: string }) => `${c.source}:${c.ref}`);
  assert.deepEqual(refs({ branch: "feature/x", originHead: "main" }), [
    "gitflow:develop",
    "origin-default:main",
    "fallback:master",
  ]);
  assert.deepEqual(refs({ branch: "release/2.0" }).slice(0, 2), ["gitflow:main", "gitflow:master"]);
  assert.deepEqual(refs({ explicit: "x", env: { SPECGATE_BASE: "y" } }).slice(0, 2), [
    "flag:x",
    "env:y",
  ]);
  assert.equal(refs({ env: { CHANGE_TARGET: "develop" } })[0], "pull-request:develop");
  assert.equal(refs({ prBase: "develop", branch: "hotfix/1" })[0], "alm:develop");
});

// ── REQ-921 ─────────────────────────────────────────────────────────────────

test("REQ-921 SCN-921a: a typo in --base is not silently replaced by main", () => {
  const { dir } = project();
  git(dir, "switch", "-q", "-c", "my-change");
  commit(dir, "lib/x.js", "module.exports = 5;\n");
  const r = cli(dir, {}, "quality", "run", "--stage", "attempt", "--base", "mian");
  const out = r.stdout + r.stderr;
  assert.match(out, /quality_base_unknown/);
  assert.match(out, /mian/);
  const base = baseOf(dir, {}, "--base", "mian");
  assert.equal(base.ref, null);
});

// ── REQ-922 ─────────────────────────────────────────────────────────────────

test("REQ-922 SCN-922a: origin's develop wins over a stale local one", () => {
  const { parent, dir } = project();
  git(dir, "switch", "-q", "-c", "develop");
  const clone = cloned(dir, parent);
  git(clone, "switch", "-q", "develop");
  commit(dir, "lib/a.js", "1\n");
  commit(dir, "lib/b.js", "2\n");
  git(parent, "-C", path.join(parent, "origin.git"), "fetch", "-q", dir, "develop:develop");
  git(clone, "fetch", "-q", "origin");
  git(clone, "switch", "-q", "-c", "feature/cart", "origin/develop");
  commit(clone, "lib/cart.js", "3\n");
  const base = baseOf(clone);
  assert.equal(base.ref, "origin/develop");
});
