"use strict";

/**
 * REQ-959 — a check's mark says what happened to it: ✔ passed, ✖ failed and
 * gates, ▲ failed and advises, · did not run.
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

function project(checks: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-marks-"));
  madeDirs.push(dir);
  fs.writeFileSync(path.join(dir, "harness.config.yaml"), `harness_version: 1\nchecks:\n${checks}`);
  return dir;
}

const quality = (dir: string) =>
  spawnSync(process.execPath, [CLI, "quality", "run", "--project-dir", dir], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", SPECGATE_ASCII: "" },
  });

const PASSES = `  - name: noop\n    run: "${process.execPath.replace(/\\/g, "/")} -e 0"\n    when: attempt\n    runner: local\n`;

test("REQ-959 SCN-959a: an agent check outside the harness", () => {
  const dir = project(`${PASSES}  - name: review\n    run: builtin:review\n    when: attempt\n`);
  const r = quality(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^\s+✔\s+noop\b/m, r.stdout);
  assert.match(r.stdout, /^\s+·\s+review\b/m, r.stdout);
  assert.doesNotMatch(r.stdout, /^\s+✔\s+review\b/m, r.stdout);
  assert.match(r.stdout, /1 passed, 1 did not run/, r.stdout);
});

test("REQ-959 SCN-959b: an advisory check that fails", () => {
  const dir = project(
    `  - name: advice\n    run: "${process.execPath.replace(/\\/g, "/")} -e process.exit(1)"\n    when: attempt\n    runner: local\n    gate: false\n`
  );
  const r = quality(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^\s+▲\s+advice\b/m, r.stdout);
  assert.match(r.stdout, /1 advised/, r.stdout);
});
