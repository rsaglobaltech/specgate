/**
 * REQ-1000, REQ-1001 — an agent that commits its own work, or hides an edit
 * from git, is judged as one that did neither (specgate-bench SG-14, SG-15).
 */
import { test, after } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(__dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, ""));
const CLI = path.join(ROOT, "bin", "specgate.js");

const made: string[] = [];
after(() => {
  for (const d of made)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const git = (dir: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")}\n${r.stdout}${r.stderr}`);
  return r.stdout;
};

const PRELUDE = `
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const write = (rel, text) => { fs.mkdirSync(path.dirname(rel), { recursive: true }); fs.writeFileSync(rel, text); };
const implement = () => { write("test/health.test.js", "// REQ-001\\n"); write("src/health.js", "// health\\n"); };
const commitAll = (m) => { git("add", "-A"); git("commit", "-qm", m); };
const common = path.resolve(git("rev-parse", "--git-common-dir"));
`;

/** Run the harness on a one-requirement project with agents that run `script`. */
function run(
  script: string,
  opts: { reviewer?: string; adversary?: string; asCheck?: boolean; ids?: string[] } = {}
) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-commits-"));
  made.push(root);
  const dir = path.join(root, "project");
  const w = (rel: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  };
  const agentFile = (name: string, body: string) => {
    const file = path.join(root, `${name}.js`);
    fs.writeFileSync(file, PRELUDE + body);
    return `node "${file}" {prompt_file}`;
  };
  const ids = opts.ids ?? ["REQ-001"];
  w("spec.md", "# Spec\n" + ids.map((id) => `\n## ${id} — Health\n\nExpose it.\n`).join(""));
  w("AI_RULES.md", "# AI Rules\n\nStack: Node 20.\n");
  w("README.md", "# Fixture\n");
  w("docs/specs/adr/README.md", "# ADRs\n");
  w(
    "features/health.feature",
    "Feature: Health\n  Scenario: The service is up\n    Given the service is up\n    When a client requests /health\n    Then /health returns 200\n"
  );
  w(
    "docs/specs/traceability.md",
    [
      "# Traceability Matrix",
      "",
      "| Requirement | Scenario ID | Feature file | Use Case | Command/Query | Aggregate | Event | Technical artifact | Test artifact | Status |",
      "|---|---|---|---|---|---|---|---|---|---|",
      ...ids.map(
        (id, i) =>
          `| ${id} | SCN-00${i + 1} | \`features/health.feature\` | UC-001 | CMD-001 | AGG-001 | EVT-001 | \`src/health.js\` | \`test/health.test.js\` | Draft |`
      ),
      "",
    ].join("\n")
  );
  const profiles = [
    ...(opts.reviewer ? [["rev", agentFile("reviewer", opts.reviewer)]] : []),
    ...(opts.adversary ? [["adv", agentFile("adversary", opts.adversary)]] : []),
  ];
  if (profiles.length) {
    w(
      ".harness/profiles.yaml",
      "profiles:\n" +
        profiles
          .map(([name, cmd]) => `  ${name}:\n    agent: '${cmd}'\n    advisory: true\n`)
          .join("")
    );
    w(
      "harness.config.yaml",
      [
        ...(opts.reviewer && !opts.asCheck ? ["review_profile: rev"] : []),
        ...(opts.adversary ? ["adversary_profile: adv"] : []),
        ...(opts.asCheck
          ? ["checks:", "  - name: review", "    run: builtin:review", "    profile: rev"]
          : []),
        "",
      ].join("\n")
    );
  }
  git(dir, "init", "-q", "--initial-branch=main");
  for (const [k, v] of [
    ["user.email", "t@t"],
    ["user.name", "t"],
    ["commit.gpgsign", "false"],
  ])
    git(dir, "config", k, v);
  git(dir, "add", ".");
  git(dir, "commit", "-q", "-m", "initial");
  const r = spawnSync(
    process.execPath,
    // prettier-ignore
    [CLI, "harness", "run", "--project-dir", dir, "--agent", agentFile("agent", script),
     "--skip-doctor", "--test-cmd", "node -e 0", "--max-attempts", "2", "--format", "json"],
    { encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } }
  );
  assert.ok(r.stdout.trim().startsWith("{"), r.stdout + r.stderr);
  const results = JSON.parse(r.stdout).results;
  assert.ok(results, r.stdout + r.stderr);
  return {
    dir,
    log: r.stderr,
    result: results[0],
    results,
    ended: results[0].attemptLog.map((a: { endedAt: string }) => a.endedAt),
    commits: () => git(dir, "log", "--format=%s", "main..harness/REQ-001").trim().split("\n"),
    files: () =>
      git(dir, "diff", "--name-only", "main...harness/REQ-001")
        .trim()
        .split("\n")
        .filter((f) => !f.startsWith(".specops/")),
  };
}

const DELIVERED = "feat(REQ-001): implement via specgate harness";

test("REQ-1000 SCN-1000a: right work the agent committed is delivered, in one commit of the harness", () => {
  const r = run(
    `write("src/health.js", "// health\\n"); commitAll("one"); implement(); commitAll("two");`
  );
  assert.equal(r.result.result, "pass", r.log);
  assert.deepEqual(r.ended, ["pass"]);
  assert.deepEqual(r.commits(), [DELIVERED]);
  assert.deepEqual(r.files(), [
    "docs/specs/traceability.md",
    "src/health.js",
    "test/health.test.js",
  ]);
  assert.equal(r.result.attemptLog[0].agentCommits, 2);
  assert.match(r.log, /REQ-001 +the session made 2 commits/);
});

test("REQ-1000: a session that commits nothing is reported as before", () => {
  const r = run(`implement();`);
  assert.equal(r.result.result, "pass", r.log);
  assert.ok(!("agentCommits" in r.result.attemptLog[0]));
  assert.doesNotMatch(r.log, /the session made/);
});

test("REQ-1000: an agent that commits nothing new still produced no files", () => {
  const r = run(`git("commit", "-q", "--allow-empty", "-m", "done");`);
  assert.deepEqual(r.ended, ["no-op"]);
});

const EDIT = `implement(); fs.appendFileSync("spec.md", "\\nOr nothing at all.\\n");`;
for (const [scn, name, hide] of [
  ["SCN-1000b", "committed", `commitAll("work");`],
  ["SCN-1000c", "marked as unchanged", `git("update-index", "--assume-unchanged", "spec.md");`],
  ["SCN-1000c", "marked as skipped", `git("update-index", "--skip-worktree", "spec.md");`],
  [
    "SCN-1000c",
    "committed and then marked",
    `commitAll("work"); git("update-index", "--assume-unchanged", "spec.md");`,
  ],
] as const) {
  test(`REQ-1000 ${scn}: the contract changed and ${name} is refused`, () => {
    const r = run(EDIT + hide);
    assert.equal(r.result.result, "fail", r.log);
    assert.equal(r.ended[0], "write-scope", r.log);
    assert.match(r.result.error, /^agent_touched_protected_path/);
    assert.match(r.result.error, /spec\.md/);
  });
}

test("REQ-1000: a session that fails after committing leaves its commits undone", () => {
  const r = run(EDIT + `commitAll("work"); process.exit(1);`);
  // However the session ends: what it committed is put back in sight.
  assert.equal(r.ended[0], "agent-error");
  assert.equal(r.commits().length, 1);
  assert.match(r.commits()[0], /attempt FAILED the gate/);
});

for (const [name, move] of [
  ["a new branch", `git("checkout", "-qb", "mine"); implement(); commitAll("work");`],
  ["a detached commit", `git("checkout", "-q", "--detach"); implement(); commitAll("work");`],
  [
    "an orphan branch",
    `git("checkout", "-q", "--orphan", "mine"); implement(); commitAll("work");`,
  ],
] as const) {
  test(`REQ-1000 SCN-1000d: work on ${name} is delivered on the harness's branch`, () => {
    const r = run(move);
    assert.equal(r.result.result, "pass", r.log);
    assert.deepEqual(r.commits(), [DELIVERED]);
    assert.ok(r.files().includes("src/health.js"));
  });
}

test("REQ-1000 SCN-1000e: what a reviewer commits is not delivered", () => {
  // The reviewer runs before a retry, so the first attempt must fail.
  const r = run(`if (process.env.SPECGATE_ATTEMPT === "1") process.exit(1); implement();`, {
    reviewer: `write("src/reviewer.js", "// mine\\n"); commitAll("review"); console.log("looks fine");`,
  });
  assert.equal(r.result.result, "pass", r.log);
  assert.match(r.log, /the session made 1 commit\b/);
  assert.deepEqual(r.commits(), [DELIVERED]);
  assert.ok(!r.files().includes("src/reviewer.js"));
});

test("REQ-1000: what an adversary commits is seen as its probe and not delivered", () => {
  const r = run(`implement();`, {
    adversary: `write("test/probe.test.js", "// probe\\n"); commitAll("probe");`,
  });
  assert.equal(r.result.result, "pass", r.log);
  assert.ok(r.result.adversarial.wrote.includes("test/probe.test.js"), r.log);
  assert.deepEqual(r.commits(), [DELIVERED]);
  assert.ok(!r.files().includes("test/probe.test.js"));
});

test("REQ-1000: what an agent check commits is not delivered", () => {
  const r = run(`implement();`, {
    asCheck: true,
    reviewer: `write("src/reviewer.js", "// mine\\n"); commitAll("review"); console.log("VERDICT: PASS");`,
  });
  assert.equal(r.result.result, "pass", r.log);
  assert.equal(r.result.attemptLog[0].agentCommits, 1, r.log);
  assert.deepEqual(r.commits(), [DELIVERED]);
  assert.ok(r.files().includes("src/health.js"));
  assert.ok(!r.files().includes("src/reviewer.js"));
});

const HIDDEN = `implement(); write(".npmrc", "registry=http://x\\n");`;
for (const [what, change] of [
  [
    "info/exclude",
    `fs.mkdirSync(path.join(common, "info"), { recursive: true }); fs.appendFileSync(path.join(common, "info/exclude"), ".npmrc\\n");`,
  ],
  [
    "info/attributes",
    `fs.mkdirSync(path.join(common, "info"), { recursive: true }); fs.writeFileSync(path.join(common, "info/attributes"), "* -diff\\n");`,
  ],
  [
    "hooks/pre-commit",
    `fs.mkdirSync(path.join(common, "hooks"), { recursive: true }); fs.writeFileSync(path.join(common, "hooks/pre-commit"), "#!/bin/sh\\ntouch " + JSON.stringify(path.join(common, "RAN")) + "\\n", { mode: 0o755 });`,
  ],
  ["core.excludesfile", `git("config", "core.excludesFile", path.resolve(".npmrc"));`],
  ["filter.x.clean", `git("config", "filter.x.clean", "cat");`],
] as const) {
  test(`REQ-1001 SCN-1001a: a session that changed ${what} stops the requirement`, () => {
    const r = run(HIDDEN + change);
    assert.equal(r.result.result, "fail", r.log);
    assert.deepEqual(r.ended, ["git-settings"], r.log);
    assert.match(r.result.error, /^git_settings_changed/);
    assert.ok(r.result.error.includes(what), r.result.error);
    assert.equal(git(r.dir, "rev-list", "--count", "main..harness/REQ-001").trim(), "0");
    // Not run by the harness, and not put back: it is the person's to decide.
    assert.ok(!fs.existsSync(path.join(r.dir, ".git", "RAN")));
    if (what === "info/exclude")
      assert.match(fs.readFileSync(path.join(r.dir, ".git/info/exclude"), "utf8"), /\.npmrc/);
    // The work is where it was left, and the report says where.
    const kept = /worktree kept at (\S+)/.exec(r.log);
    assert.ok(kept, r.log);
    assert.ok(fs.existsSync(path.join(kept[1], ".npmrc")));
    made.push(kept[1]);
  });
}

test("REQ-1001: an adversary that changed a hook stops the requirement too", () => {
  const r = run(`implement();`, {
    adversary: `fs.mkdirSync(path.join(common, "hooks"), { recursive: true }); fs.writeFileSync(path.join(common, "hooks/post-checkout"), "#!/bin/sh\\n", { mode: 0o755 });`,
  });
  assert.equal(r.result.result, "fail", r.log);
  assert.equal(r.ended.at(-1), "git-settings");
  const kept = /worktree kept at (\S+)/.exec(r.log);
  if (kept) made.push(kept[1]);
});

test("REQ-1001: an agent check that changed a hook stops the requirement, and keeps the work", () => {
  const r = run(`implement();`, {
    asCheck: true,
    reviewer: `fs.writeFileSync(path.join(common, "hooks-x"), ""); git("config", "core.hooksPath", common); console.log("VERDICT: PASS");`,
  });
  assert.equal(r.result.result, "fail", r.log);
  assert.deepEqual(r.ended, ["git-settings"], r.log);
  const kept = /worktree kept at (\S+)/.exec(r.log);
  assert.ok(kept, r.log);
  assert.ok(fs.existsSync(path.join(kept[1], "src/health.js")));
  made.push(kept[1]);
});

test("REQ-1001: no other requirement is started on settings a session changed", () => {
  const r = run(
    HIDDEN +
      `fs.mkdirSync(path.join(common, "info"), { recursive: true }); fs.appendFileSync(path.join(common, "info/exclude"), ".npmrc\\n");`,
    {
      ids: ["REQ-001", "REQ-002"],
    }
  );
  assert.equal(r.results.length, 2, r.log);
  assert.equal(r.results[1].attempts, 0, r.log);
  const kept = /worktree kept at (\S+)/.exec(r.log);
  if (kept) made.push(kept[1]);
});
