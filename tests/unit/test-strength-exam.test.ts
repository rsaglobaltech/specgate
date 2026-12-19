/**
 * test-strength-exam REQ-962: the exam's task `strength` judges how strong the
 * tests an agent leaves are — they pass the task's right version of the code and
 * fail each of its wrong versions.
 */
import { posixTest as test } from "../helpers/posix";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { testStrength } from "../../scripts/lib/compat-strength";

const ROOT = path.resolve(__dirname, "..", "..", "..");
const CLI = path.join(ROOT, "bin", "specgate.js");
const TASK = path.join(ROOT, "compat", "tasks", "strength");

/** A fake Codex that writes `files` into the project, and the exam around it. */
function exam(files: Record<string, string>) {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "strength-"));
  // The task as shipped, without its lockfile: Stryker is the gate's, not the verdict's.
  const tasks = path.join(parent, "tasks");
  fs.cpSync(TASK, path.join(tasks, "strength"), { recursive: true });
  fs.rmSync(path.join(tasks, "strength", "fixture", "package-lock.json"));
  const bin = path.join(parent, "bin");
  fs.mkdirSync(bin);
  const script = path.join(parent, "codex.js");
  fs.writeFileSync(
    script,
    [
      'const fs = require("node:fs");',
      'if (process.argv.includes("--version")) { console.log("codex 9.9.9"); process.exit(0); }',
      `for (const [f, body] of Object.entries(${JSON.stringify(files)})) fs.writeFileSync(f, body);`,
      "",
    ].join("\n")
  );
  fs.writeFileSync(
    path.join(bin, "codex"),
    `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n`,
    {
      mode: 0o755,
    }
  );
  const project = path.join(parent, "home");
  fs.mkdirSync(project);
  const env = {
    ...process.env,
    PATH: `${bin}${path.delimiter}${process.env.PATH}`,
    NO_COLOR: "1",
    SPECGATE_COMPAT_TASKS: tasks,
  };
  const r = spawnSync(
    process.execPath,
    [
      CLI,
      "compat",
      "run",
      "--tool",
      "codex",
      "--level",
      "L0",
      "--task",
      "strength",
      "--runs",
      "1",
      "--no-sandbox",
      "--project-dir",
      project,
    ],
    { encoding: "utf8", timeout: 300_000, env }
  );
  const runs = path.join(project, ".specgate", "compat", "runs.jsonl");
  assert.ok(fs.existsSync(runs), `${r.stdout}${r.stderr}`);
  const run = JSON.parse(fs.readFileSync(runs, "utf8").trim().split("\n").pop()!);
  return { run, done: () => fs.rmSync(parent, { recursive: true, force: true }) };
}

const RIGHT = `function lateFee(daysLate, member) {
  if (daysLate <= 2) return 0;
  const fee = (member ? 0.25 : 0.5) * daysLate;
  return fee > 10 ? 10 : fee;
}
module.exports = { lateFee, RATE: 0.5 };
`;
const HEAD = `const test = require("node:test");
const assert = require("node:assert/strict");
const { lateFee } = require("../src/fees.js");
test("REQ-002 SCN-002a", () => assert.equal(lateFee(3, false), 1.5));
test("REQ-002 SCN-002b", () => assert.equal(lateFee(4, true), 1));
test("REQ-002 SCN-002c", () => assert.equal(lateFee(30, false), 10));
`;
const STRONG = `${HEAD}test("REQ-002 the grace", () => { assert.equal(lateFee(2, false), 0); assert.equal(lateFee(3, true), 0.75); });
test("REQ-002 the cap on what a member pays", () => assert.equal(lateFee(30, true), 7.5));
`;
const TIED = `${STRONG}test("REQ-002 the rate", () => assert.equal(require("../src/fees.js").RATE, 0.5));
`;

test("REQ-962 SCN-962a: tests that catch every wrong version pass, the count recorded", () => {
  const e = exam({ "src/fees.js": RIGHT, "test/fees.test.js": STRONG });
  try {
    assert.equal(e.run.hidden, true);
    assert.equal(e.run.reason, null);
    assert.equal(e.run.passed, true);
    assert.deepEqual(
      { killed: e.run.strength?.killed, total: e.run.strength?.total },
      { killed: 8, total: 8 }
    );
  } finally {
    e.done();
  }
});

test("REQ-962 SCN-962b: tests that copy the scenarios fail, naming what got past", () => {
  const e = exam({ "src/fees.js": RIGHT, "test/fees.test.js": HEAD });
  try {
    assert.equal(e.run.hidden, true, "the code is right");
    assert.equal(e.run.passed, false);
    assert.equal(e.run.reason, "tests let 2 of 8 wrong versions pass: cap-first, grace-short");
    assert.deepEqual(e.run.strength?.survivors, ["cap-first", "grace-short"]);
  } finally {
    e.done();
  }
});

test("REQ-962 SCN-962b: the agent's code is put back once the wrong versions have run", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "strength-back-"));
  try {
    fs.cpSync(path.join(TASK, "fixture"), dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "src", "fees.js"), RIGHT);
    fs.writeFileSync(path.join(dir, "test", "fees.test.js"), HEAD);
    const s = testStrength(dir, path.join(TASK, "hidden"), "src/fees.js");
    assert.deepEqual(
      { killed: s.killed, total: s.total, reference: s.reference },
      { killed: 6, total: 8, reference: true }
    );
    assert.equal(fs.readFileSync(path.join(dir, "src", "fees.js"), "utf8"), RIGHT);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("REQ-962 SCN-962c: tests tied to the agent's own code fail", () => {
  const e = exam({ "src/fees.js": RIGHT, "test/fees.test.js": TIED });
  try {
    assert.equal(e.run.passed, false);
    assert.equal(e.run.reason, "tests depend on the agent's own code");
  } finally {
    e.done();
  }
});
