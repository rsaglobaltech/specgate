"use strict";

/**
 * docs/quality.md's claims that no test held (#623): each fails here if the
 * behaviour it describes is removed.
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
const NL = String.fromCharCode(10);

const { stagesPassed } = require("../../scripts/lib/quality-run");
const { qualityHint } = require("../../scripts/harness/run/gate");
const { newFindings } = require("../../packages/core/src/domain/Sarif");

const madeDirs: string[] = [];
require("node:test").after(() => {
  for (const d of madeDirs)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});
function tmp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-claims-"));
  madeDirs.push(dir);
  return dir;
}
const w = (dir: string, rel: string, text: string) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};
const json = (r: { stdout: string }) => JSON.parse(r.stdout.slice(r.stdout.indexOf("{")));

test("REQ-219: a gating check that could not run passes locally and fails under --ci", () => {
  const skipped = { name: "deps", gate: true, ok: false, skipped: "Docker is not running here." };
  const advisory = { name: "review", gate: false, ok: false, skipped: "no agent" };
  assert.equal(stagesPassed([skipped, advisory], false), true, "reported and skipped locally");
  assert.equal(stagesPassed([skipped, advisory], true), false, "CI should run everything");
  assert.equal(stagesPassed([advisory], true), true, "an advisory check never fails it");
});

test(
  "REQ-232: quality doctor --pull pulls the images of the checks that run in Docker",
  // The fake docker is a shell script: Windows cannot run it from PATH.
  { skip: process.platform === "win32" },
  () => {
    const dir = tmp();
    const bin = tmp();
    const log = path.join(bin, "docker.log");
    // A docker that answers with Linux containers, has no image yet, and logs what it is asked.
    w(
      bin,
      "docker",
      [
        "#!/bin/sh",
        `echo "$@" >> "${log}"`,
        'case "$1" in',
        "  version) echo linux ;;",
        "  image) exit 1 ;;",
        "  pull) exit 0 ;;",
        "esac",
        "",
      ].join(NL)
    );
    fs.chmodSync(path.join(bin, "docker"), 0o755);
    w(
      dir,
      "harness.config.yaml",
      [
        "harness_version: 1",
        "checks:",
        "  - name: scan",
        '    run: "scan ."',
        "    runner: docker",
        "    image: example/scan:1.2.3",
        "  - name: here",
        '    run: "true"',
        "    runner: local",
        "",
      ].join(NL)
    );
    const r = spawnSync(
      process.execPath,
      [CLI, "quality", "doctor", "--pull", "--json", "--project-dir", dir],
      {
        cwd: dir,
        encoding: "utf8",
        env: { ...process.env, NO_COLOR: "1", PATH: `${bin}${path.delimiter}${process.env.PATH}` },
      }
    );
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const pulls = fs
      .readFileSync(log, "utf8")
      .split(NL)
      .filter((l: string) => l.startsWith("pull"));
    assert.deepEqual(pulls, ["pull -q example/scan:1.2.3"]);
    const rows = json(r).quality.checks;
    assert.equal(rows.find((c: { name: string }) => c.name === "scan").pulled, "pulled");
    assert.equal(rows.find((c: { name: string }) => c.name === "here").pulled, undefined);
  },
  { skip: process.platform === "win32" ? "a shell script stands in for docker" : false }
);

test("REQ-220: the next attempt is told to fix, never to silence or lower the bar", () => {
  const found = qualityHint({ name: "spotbugs" });
  assert.match(found, /Fix what the check found/);
  assert.match(found, /Do not silence it/);
  assert.match(found, /@SuppressWarnings/);
  assert.match(found, /eslint-disable/);
  assert.match(found, /baseline edit/);
  assert.match(
    qualityHint({ name: "coverage", measure: { kind: "coverage" } }),
    /do not lower the threshold/
  );
  assert.match(
    qualityHint({ name: "mutation", measure: { kind: "mutation" } }),
    /surviving mutant/
  );
});

test("REQ-225: Vitest without its coverage provider gets a commented check naming it", () => {
  const dir = tmp();
  w(dir, "package.json", JSON.stringify({ devDependencies: { vitest: "2" } }));
  const r = spawnSync(process.execPath, [CLI, "quality", "init", "--project-dir", dir], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1" },
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const text = fs.readFileSync(path.join(dir, "harness.config.yaml"), "utf8");
  assert.match(
    text,
    /# Coverage needs @vitest\/coverage-v8 in devDependencies[^\n]*\n\s*# - name: coverage/
  );
  assert.doesNotMatch(text, /^\s*- name: coverage/m);
});

test("REQ-222: with scope: diff only the changed files' findings count; with all, every new one", () => {
  const finding = (p: string) => ({
    rule: "r",
    level: "error",
    path: p,
    line: 1,
    message: "m",
    fingerprint: `r|${p}|h`,
  });
  const found = [finding("src/changed.js"), finding("src/untouched.js")];
  const empty = { version: 1, checks: {} };
  const diff = newFindings(found, empty, "c", ["src/changed.js"]);
  assert.deepEqual(
    diff.fresh.map((f: { path: string }) => f.path),
    ["src/changed.js"]
  );
  const all = newFindings(found, empty, "c", null);
  assert.equal(all.fresh.length, 2);
});
