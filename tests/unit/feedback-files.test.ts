/**
 * feedback-files REQ-863, REQ-864 (#586): what the gate and the reviewer said
 * reaches the agent whole, in a file it can read, instead of a tail cut to fit
 * the prompt; and the reviewer reads the change from a file.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { handOver } from "../../scripts/harness/run/feedback";
import { buildPrompt } from "../../scripts/harness/prompt";

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0]!.replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");
const NL = "\n";
const ENV = { ...process.env, NO_COLOR: "1", SPECGATE_SKIP_DOCTOR: "1" };

/** A script agent: `body` is plain JavaScript run in the worktree, `kept` the parent dir. */
function agent(parent: string, name: string, body: string): string {
  const file = path.join(parent, `${name}.js`);
  fs.writeFileSync(
    file,
    [
      'const fs = require("fs");',
      'const path = require("path");',
      'const { execSync } = require("child_process");',
      `const kept = ${JSON.stringify(parent)};`,
      "const prompt = fs.readFileSync(process.argv[2], 'utf8');",
      body,
      "",
    ].join(NL)
  );
  return `"${process.execPath}" "${file}" {prompt_file}`;
}

/** A project with REQ-000, `src/sum.ts` committed, this test command, checks and profiles. */
function project(
  parent: string,
  testScript: string,
  config: string[] = [],
  profiles: Record<string, string> = {}
) {
  const out = path.join(parent, "out");
  fs.mkdirSync(out);
  const init = spawnSync(
    process.execPath,
    [CLI, "init", "--yes", "--out", out, "--no-git", "--keep-matrix"],
    { encoding: "utf8", env: ENV }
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
  fs.mkdirSync(path.join(dir, "src"), { recursive: true });
  fs.writeFileSync(path.join(dir, "src", "sum.ts"), "export const sum = 0;\n");
  const tests = path.join(parent, "tests.js");
  fs.writeFileSync(tests, testScript);
  if (Object.keys(profiles).length) {
    fs.mkdirSync(path.join(dir, ".harness"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, ".harness", "profiles.yaml"),
      [
        "profiles_version: 1",
        "profiles:",
        ...Object.entries(profiles).flatMap(([n, a]) => [
          `  ${n}:`,
          `    agent: ${JSON.stringify(a)}`,
        ]),
        "",
      ].join(NL)
    );
  }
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
  return { dir, git };
}

function harness(dir: string, implementer: string, attempts: number) {
  return spawnSync(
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
    ],
    { encoding: "utf8", env: ENV }
  );
}

/** The agent's work: a test naming REQ-000, and `src/sum.ts` edited. */
const IMPLEMENT =
  'fs.mkdirSync("tests", { recursive: true }); fs.writeFileSync("tests/sum.test.js", "// REQ-000 SCN-000a\\n");' +
  'fs.writeFileSync("src/sum.ts", "export const sum = 2; // the agent edited this line\\n");';

test("REQ-863 SCN-863a SCN-863c: a long gate output reaches the next attempt whole, in a file git does not see", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "feedback-files-"));
  try {
    // 500 lines; the error that matters is on line 3, far from the tail.
    const testScript = [
      "console.log('> test');",
      "console.log('running 497 cases');",
      "console.log('Error: src/sum.ts:12 expected 3, got 2');",
      "for (let i = 1; i <= 497; i++) console.log('ok ' + i + ' - a case that passed, with a line long enough to fill the tail');",
      // process.exit would drop the piped stdout not yet flushed (Linux): 177 of 500 lines.
      "process.exitCode = 1;",
    ].join(NL);
    const implementer = agent(
      parent,
      "implementer",
      [
        "const n = fs.readdirSync(kept).filter((f) => f.startsWith('prompt-')).length + 1;",
        "fs.writeFileSync(path.join(kept, 'prompt-' + n + '.md'), prompt);",
        "if (n === 2) {",
        "  const f = '.specops/harness-feedback/REQ-000-gate.txt';",
        "  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(kept, 'gate-file.txt'));",
        "  fs.writeFileSync(path.join(kept, 'status-2.txt'), execSync('git status --porcelain --untracked-files=all', { encoding: 'utf8' }));",
        "}",
        IMPLEMENT,
      ].join(NL)
    );
    const { dir, git } = project(parent, testScript);
    const r = harness(dir, implementer, 2);
    const said = r.stdout + r.stderr;

    const second = fs.readFileSync(path.join(parent, "prompt-2.md"), "utf8");
    assert.match(second, /\.specops\/harness-feedback\/REQ-000-gate\.txt/, second);
    assert.match(second, /\b50\d lines\b/, "the prompt says how long the output is");
    assert.match(second, /src\/sum\.ts:12/, "the first located line is named");
    assert.match(second, /> test/, "the output's first lines are shown");

    const whole = fs.readFileSync(path.join(parent, "gate-file.txt"), "utf8");
    assert.match(whole, /src\/sum\.ts:12 expected 3, got 2/);
    assert.match(whole, /ok 497 - /, "the file holds the whole output");

    // SCN-863c: neither git status nor any commit carries the directory.
    const status = fs.readFileSync(path.join(parent, "status-2.txt"), "utf8");
    assert.doesNotMatch(status, /harness-feedback/, status);
    const committed = git("log", "--all", "--name-only", "--format=").stdout;
    assert.match(committed, /src\/sum\.ts/, `the attempt was committed: ${said}`);
    assert.doesNotMatch(committed, /harness-feedback/, committed);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true, maxRetries: 10 });
  }
});

test("REQ-863 SCN-863b: a short gate output is shown whole in the prompt, with no file", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "feedback-files-"));
  try {
    const failure = [
      "Gate failed at: test command",
      "",
      "Error: src/sum.ts:12 expected 3, got 2",
      "1 failed",
      "exit 1",
    ].join(NL);
    const handed = handOver(dir, "REQ-001", "gate", failure);
    assert.equal(handed, undefined, "a short text is not written to a file");
    assert.equal(fs.existsSync(path.join(dir, ".specops", "harness-feedback")), false);
    const prompt = buildPrompt(
      { requirement: "REQ-001", statement: "The system SHALL sum." },
      dir,
      { previousFailure: failure, attempt: 2, maxAttempts: 3 }
    );
    for (const line of failure.split(NL).filter(Boolean)) assert.ok(prompt.includes(line), line);
    assert.doesNotMatch(prompt, /harness-feedback/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10 });
  }
});

test("REQ-864 SCN-864a: the reviewer is told where the change is, and not given it inline", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "feedback-files-"));
  try {
    const reviewer = agent(
      parent,
      "reviewer",
      [
        "fs.writeFileSync(path.join(kept, 'review-prompt.md'), prompt);",
        "const f = '.specops/harness-feedback/REQ-000-review.diff';",
        "if (fs.existsSync(f)) fs.copyFileSync(f, path.join(kept, 'review.diff'));",
        "console.log('VERDICT: PASS');",
      ].join(NL)
    );
    const { dir } = project(
      parent,
      "process.exit(0);",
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
    const r = harness(dir, agent(parent, "implementer", IMPLEMENT), 1);
    const said = r.stdout + r.stderr;
    assert.ok(fs.existsSync(path.join(parent, "review-prompt.md")), `no reviewer ran: ${said}`);
    const prompt = fs.readFileSync(path.join(parent, "review-prompt.md"), "utf8");
    assert.match(prompt, /\.specops\/harness-feedback\/REQ-000-review\.diff/, prompt);
    assert.match(prompt, /src\/sum\.ts/, "the files it touches are listed");
    assert.doesNotMatch(prompt, /the agent edited this line/, "the change is not inlined");
    const diff = fs.readFileSync(path.join(parent, "review.diff"), "utf8");
    assert.match(diff, /\+export const sum = 2; \/\/ the agent edited this line/);
  } finally {
    fs.rmSync(parent, { recursive: true, force: true, maxRetries: 10 });
  }
});

test("REQ-863: --resume in a worktree that still holds the file hands the whole output back", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "feedback-files-"));
  try {
    const git = (...args: string[]) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git("init", "-q", "-b", "main");
    git("config", "user.email", "t@example.com");
    git("config", "user.name", "T");
    git("commit", "-q", "--allow-empty", "-m", "chore: seed");
    const whole = ["Gate failed at: test command", "Error: src/sum.ts:12 expected 3, got 2"]
      .concat(Array.from({ length: 200 }, (_, i) => `ok ${i + 1}`))
      .join(NL);
    const file = handOver(dir, "REQ-001", "gate", whole);
    assert.equal(file, ".specops/harness-feedback/REQ-001-gate.txt");
    const prompt = buildPrompt(
      { requirement: "REQ-001", statement: "The system SHALL sum." },
      dir,
      {
        previousFailure: whole,
        previousFailureFile: file,
        attempt: 2,
        maxAttempts: 3,
      }
    );
    assert.doesNotMatch(prompt, /ok 200\b/, "the prompt shows only the start");
    const archive = path.join(dir, ".specops", "harness-prompts");
    fs.mkdirSync(archive, { recursive: true });
    fs.writeFileSync(
      path.join(archive, "REQ-001-2026-12-10T10-00-00-000Z-attempt-2-agent.md"),
      prompt
    );
    const { resumeFrom } = require("../../scripts/harness/run/requirement");
    assert.equal(resumeFrom(dir, "REQ-001").previousFailure, whole);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10 });
  }
});
