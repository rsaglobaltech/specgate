/**
 * review-prompts REQ-856 (#587): an agent the harness starts to judge the work
 * — reviewer, adversary, advisory reviewer — gets a prompt of its own role, not
 * the implementer's.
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

/** A script agent that keeps the prompt it was given as `<name>.prompt.md`, then runs `body` in the worktree. */
function agent(parent: string, name: string, body: string): string {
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

const promptOf = (parent: string, name: string) =>
  fs.readFileSync(path.join(parent, `${name}.prompt.md`), "utf8");

/** A project whose gate runs `tests.js`, which passes once src/work.ts says `work = 1`. */
function project(
  parent: string,
  config: string[],
  profiles: Record<string, string>,
  advisory: string[] = []
) {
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
  fs.writeFileSync(
    tests,
    'const fs = require("fs"); process.exit(fs.existsSync("src/work.ts") && /work = 1/.test(fs.readFileSync("src/work.ts", "utf8")) ? 0 : 1);'
  );
  fs.mkdirSync(path.join(dir, ".harness"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, ".harness", "profiles.yaml"),
    [
      "profiles_version: 1",
      "profiles:",
      ...Object.entries(profiles).flatMap(([n, a]) => [
        `  ${n}:`,
        `    agent: ${JSON.stringify(a)}`,
        ...(advisory.includes(n) ? ["    advisory: true"] : []),
      ]),

      "",
    ].join(NL)
  );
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

function harness(dir: string, implementer: string, attempts: number) {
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
      implementer,
      "--max-attempts",
      String(attempts),
      "--skip-doctor",
    ],
    { encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } }
  );
  return `${r.stdout}${r.stderr}`;
}

const GOOD =
  'fs.mkdirSync("src",{recursive:true}); fs.writeFileSync("src/work.ts", "export const work = 1;\\n");';

function notTheImplementers(prompt: string) {
  assert.doesNotMatch(prompt, /^# Implement /m);
  assert.doesNotMatch(prompt, /^## Definition of done/m);
  assert.doesNotMatch(prompt, /^## Suggested approach/m);
  assert.doesNotMatch(prompt, /^## Reviewer findings/m);
}

test("REQ-856 SCN-856a: the reviewer is told to review, with the verdict to give and the diff", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "review-prompts-"));
  try {
    const reviewer = agent(parent, "reviewer", 'console.log("VERDICT: PASS");');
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
    const out = harness(dir, agent(parent, "implementer", GOOD), 1);
    const p = promptOf(parent, "reviewer");
    assert.match(p, /^# Review REQ-000$/m, out);
    assert.match(p, /^## Your task$/m);
    assert.match(p, /change no file/i);
    assert.match(p, /VERDICT: PASS/);
    // feedback-files REQ-864: the change is named by its file, not inlined.
    assert.match(p, /\.specops\/harness-feedback\/REQ-000-review\.diff/);
    assert.match(p, /^## Requirement facts$/m);
    notTheImplementers(p);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true, maxRetries: 10 });
  }
});

test("REQ-856 SCN-856b: the adversary is told to break it with one test", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "review-prompts-"));
  try {
    const adversary = agent(parent, "adversary", "");
    const dir = project(
      parent,
      [
        "checks:",
        "  - name: adversary",
        '    run: "builtin:adversary"',
        "    when: end",
        "    gate: true",
        "    profile: adversary",
      ],
      { adversary }
    );
    const out = harness(dir, agent(parent, "implementer", GOOD), 1);
    const p = promptOf(parent, "adversary");
    assert.match(p, /^# Try to break REQ-000$/m, out);
    assert.match(p, /^## Your task$/m);
    assert.match(p, /one additional test/);
    assert.match(p, /^## Requirement facts$/m);
    notTheImplementers(p);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true, maxRetries: 10 });
  }
});

test("REQ-856 SCN-856c: the advisory reviewer is told to review the previous attempt, as advice", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "review-prompts-"));
  try {
    const reviewer = agent(parent, "advisor", 'console.log("- src/work.ts:1 — work should be 1");');
    const dir = project(parent, ["review_profile: advisor"], { advisor: reviewer }, ["advisor"]);
    const implementer = agent(
      parent,
      "implementer",
      'fs.mkdirSync("src",{recursive:true}); fs.writeFileSync("src/work.ts", process.env.SPECGATE_ATTEMPT === "1" ? "export const work = 0;\\n" : "export const work = 1;\\n");'
    );
    const out = harness(dir, implementer, 2);
    assert.ok(fs.existsSync(path.join(parent, "advisor.prompt.md")), out);
    const p = promptOf(parent, "advisor");
    assert.match(p, /^# Review REQ-000$/m, out);
    assert.match(p, /^## Your task$/m);
    assert.match(p, /change no file/i);
    assert.match(p, /handed to the implementer as advice/);
    assert.match(p, /^## Why the gate rejected the previous attempt/m);
    assert.doesNotMatch(p, /do not start over/);
    notTheImplementers(p);
    // The implementer of the second attempt still gets the implementer's prompt, with the findings.
    const impl = promptOf(parent, "implementer");
    assert.match(impl, /^# Implement REQ-000$/m);
    assert.match(impl, /^## Reviewer findings$/m);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true, maxRetries: 10 });
  }
});
