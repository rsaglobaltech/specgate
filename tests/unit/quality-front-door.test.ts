"use strict";

/**
 * REQ-258, REQ-950…REQ-952 — the quality level's first use: the tools' own
 * folders stay out of git and out of mutation, Stryker uses the project's
 * runner, and a failed install says why.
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

const { changedSources, changedClasses } = require("../../packages/core/src/domain/QualityChecks");

const madeDirs: string[] = [];
require("node:test").after(() => {
  for (const d of madeDirs)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});
function project(files: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-front-"));
  madeDirs.push(dir);
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}
const init = (dir: string, ...args: string[]) =>
  spawnSync(process.execPath, [CLI, "quality", "init", ...args, "--project-dir", dir], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1" },
  });
const read = (dir: string, rel: string) => fs.readFileSync(path.join(dir, rel), "utf8");
const pkg = (dev: Record<string, string>) => JSON.stringify({ devDependencies: dev });

test("REQ-258 SCN-258b: a Node project's coverage and mutation folders", () => {
  const dir = project({ "package.json": pkg({ vitest: "2" }) });
  assert.equal(init(dir).status, 0);
  const ignored = read(dir, ".gitignore").split(/\r?\n/);
  for (const entry of [".specgate/quality/", "coverage/", "reports/", ".stryker-tmp/"]) {
    assert.ok(ignored.includes(entry), `${entry} not in .gitignore: ${ignored.join(" | ")}`);
  }
});

test("REQ-258: an application folder's tool output is ignored under its folder", () => {
  const dir = project({
    "package.json": pkg({ vitest: "2" }),
    "apps/api/pom.xml": "<project/>",
  });
  assert.equal(init(dir).status, 0);
  const ignored = read(dir, ".gitignore").split(/\r?\n/);
  assert.ok(ignored.includes("apps/api/target/"), ignored.join(" | "));
});

test("REQ-950 SCN-950a: a coverage report left behind is not mutated", () => {
  assert.deepEqual(
    changedSources([
      "src/shipping.ts",
      "coverage/lcov-report/sorter.js",
      "apps/web/dist/main.js",
      "reports/mutation/x.js",
      ".stryker-tmp/sandbox/src/a.ts",
    ]),
    ["src/shipping.ts"]
  );
  assert.deepEqual(
    changedClasses(["src/main/java/a/A.java", "build/generated/src/main/java/a/B.java"]),
    ["a.A"]
  );
});

test("REQ-951 SCN-951a: Vitest with its Stryker runner", () => {
  const dir = project({
    "package.json": pkg({
      vitest: "2",
      "@stryker-mutator/core": "10",
      "@stryker-mutator/vitest-runner": "10",
    }),
  });
  assert.equal(init(dir, "--level", "strict").status, 0);
  assert.match(
    read(dir, "harness.config.yaml"),
    /^\s+run: "[^"]*stryker run [^"]*--testRunner vitest/m
  );
});

test("REQ-951 SCN-951b: the runner plugin is missing", () => {
  const dir = project({ "package.json": pkg({ vitest: "2", "@stryker-mutator/core": "10" }) });
  assert.equal(init(dir, "--level", "strict").status, 0);
  const text = read(dir, "harness.config.yaml");
  assert.match(text, /@stryker-mutator\/vitest-runner[^\n]*\n\s*# - name: mutation/);
});

test("REQ-952 SCN-952a: the install keeps its errors", () => {
  for (const lock of ["package-lock.json", "pnpm-lock.yaml", "yarn.lock"]) {
    const dir = project({ "package.json": pkg({ vitest: "2", typescript: "5" }), [lock]: "" });
    fs.writeFileSync(path.join(dir, "tsconfig.json"), "{}");
    assert.equal(init(dir).status, 0);
    const text = read(dir, "harness.config.yaml");
    assert.doesNotMatch(text, /--silent|--reporter=silent/, `${lock}: ${text}`);
    if (lock !== "yarn.lock") assert.match(text, /--loglevel=error/, lock);
  }
});
