/**
 * harness-trust REQ-975, REQ-976: with `sandbox: { runs: all }` every command
 * taken from the project runs in the sandbox — and never on this machine when
 * there is none. `sbx` is a fake that sets IN_SANDBOX in what it runs.
 */
import { posixTest as test } from "../helpers/posix";
import assert from "node:assert/strict";
import { fakeSbx } from "../helpers/fake-sbx";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");
const { readSandbox } = require("../../packages/core/src/domain/Sandbox");
const { commandPlace, endsItself } = require("../../scripts/lib/command-place");
const { runGate } = require("../../scripts/harness/run/gate");

type CliResult = { status: number | null; stdout: string; stderr: string };
const out = (r: CliResult) => `${r.stdout}${r.stderr}`;
const git = (cwd: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
};
const w = (dir: string, rel: string, text: string) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};

/** One approved requirement, and every kind of command a project gives the harness, each logging where it ran. */
function project(opts: { runs?: string; env?: Record<string, string> } = {}) {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-place-"));
  const dir = path.join(parent, "app");
  const log = path.join(parent, "ran.log");
  fs.mkdirSync(dir);
  const sbx = fakeSbx();
  const cli = (...args: string[]): CliResult =>
    spawnSync(process.execPath, [CLI, ...args], {
      cwd: dir,
      encoding: "utf8",
      env: {
        ...process.env,
        SPECGATE_SBX: sbx.bin,
        FAKE_SBX_ENV: JSON.stringify({ IN_SANDBOX: "1" }),
        SPECGATE_SKIP_DOCTOR: "1",
        SPECGATE_PROFILE: "",
        NO_COLOR: "1",
        ...(opts.env || {}),
      },
    });
  w(dir, "package.json", '{"name":"app","version":"1.0.0"}\n');
  w(
    dir,
    "probe.js",
    `require("node:fs").appendFileSync(${JSON.stringify(log)}, process.argv[2] + " " + (process.env.IN_SANDBOX ? "sandbox" : "host") + "\\n");\n`
  );
  assert.equal(cli("init").status, 0);
  assert.equal(cli("propose", "draft-books", "--capability", "books").status, 0);
  w(
    dir,
    "docs/specs/changes/draft-books/specs/books/spec.md",
    "# Delta — books\n\n## ADDED Requirements\n\n### Requirement: REQ-004 — Add a book\n\n" +
      "The system SHALL add a book.\n\n#### Scenario: SCN-004a — Add a book\n\n" +
      '- GIVEN a member named Ana\n- WHEN she adds it\n- THEN she sees "done"\n\n' +
      "<!-- specgate:trace kind=functional actor=Developer -->\n"
  );
  const approved = cli("change", "approve", "draft-books");
  assert.equal(approved.status, 0, out(approved));
  w(dir, ".specgate/gate.yaml", "bdd: required\n");
  w(
    dir,
    "docs/specs/principles.md",
    '# Principles\n\n## P1 — It is probed\n\nEvery change is.\n\n<!-- specgate:principle run="node probe.js principle" -->\n'
  );
  const agent = path.join(parent, "agent.js");
  fs.writeFileSync(
    agent,
    [
      'const fs = require("node:fs");',
      `fs.appendFileSync(${JSON.stringify(log)}, "agent " + (process.env.IN_SANDBOX ? "sandbox" : "host") + "\\n");`,
      'fs.mkdirSync("test", { recursive: true });',
      // The implementer is the first session; the adversary's finds its work there.
      'if (fs.existsSync("lib/a.js")) fs.writeFileSync("test/adversary.test.js", "// probe\\n");',
      "else {",
      '  fs.mkdirSync("lib", { recursive: true });',
      '  fs.writeFileSync("lib/a.js", "// REQ-004\\n");',
      '  fs.writeFileSync("test/a.test.js", "// REQ-004 SCN-004a\\n");',
      "}",
    ].join("\n")
  );
  w(
    dir,
    "harness.config.yaml",
    [
      "harness_version: 1",
      `agent: '"${process.execPath}" "${agent}" {prompt_file}'`,
      'setup_cmd: "node probe.js setup_cmd"',
      'arch_cmd: "node probe.js arch_cmd"',
      'test_cmd: "node probe.js test_cmd"',
      'bdd_cmd: "node probe.js bdd_cmd {tags}"',
      "sandbox:",
      "  engine: sbx",
      "  kit: shell",
      ...(opts.runs ? [`  runs: ${opts.runs}`] : []),
      "checks:",
      "  - name: style",
      '    run: "node probe.js check"',
      "    when: attempt",
      "    gate: true",
      "  - name: adversary",
      '    run: "builtin:adversary"',
      "    when: attempt",
      "    gate: true",
      "",
    ].join("\n")
  );
  git(dir, "init", "-q", "-b", "develop");
  git(dir, "config", "user.email", "place@example.com");
  git(dir, "config", "user.name", "Place Test");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "chore: seed");
  return {
    parent,
    dir,
    sbx,
    cli,
    ran: (): string[] =>
      fs.existsSync(log) ? fs.readFileSync(log, "utf8").trim().split("\n").filter(Boolean) : [],
    done: () => {
      for (const s of Object.values(sbx.state().sandboxes))
        if (s.workspace) fs.rmSync(s.workspace, { recursive: true, force: true });
      fs.rmSync(parent, { recursive: true, force: true });
    },
  };
}

/** Every command the project gives the harness to judge an attempt with. */
const PROJECT_COMMANDS = ["setup_cmd", "arch_cmd", "test_cmd", "bdd_cmd", "principle", "check"];

test("REQ-975 SCN-975a: with runs: all no command of the project's runs on the host", () => {
  const p = project({ runs: "all" });
  try {
    const r = p.cli("harness", "run", "--max-attempts", "1", "--req", "REQ-004");
    assert.match(out(r), /1 passed/, out(r));
    const ran = p.ran();
    assert.deepEqual(
      ran.filter((l) => l.endsWith(" host")),
      [],
      ran.join(", ")
    );
    for (const name of PROJECT_COMMANDS)
      assert.ok(ran.includes(`${name} sandbox`), `${name} ran: ${ran.join(", ")}`);
    assert.equal(
      ran.filter((l) => l === "test_cmd sandbox").length,
      2,
      "the gate's and the adversary's"
    );
  } finally {
    p.done();
  }
});

test("REQ-975 SCN-975b: without the setting only the agent is in the sandbox, as before", () => {
  const p = project();
  try {
    const r = p.cli("harness", "run", "--max-attempts", "1", "--req", "REQ-004");
    assert.match(out(r), /1 passed/, out(r));
    const ran = p.ran();
    assert.ok(ran.includes("agent sandbox"));
    for (const name of PROJECT_COMMANDS) assert.ok(ran.includes(`${name} host`), ran.join(", "));
  } finally {
    p.done();
  }
});

test("REQ-975 SCN-975c: a chain gates what it merged in the sandbox too, and leaves no worktree", () => {
  const p = project({ runs: "all" });
  try {
    const r = p.cli("harness", "run", "--chain", "--max-attempts", "1", "--req", "REQ-004");
    assert.match(out(r), /merged into the chain's branch, gate green/, out(r));
    assert.deepEqual(
      p.ran().filter((l) => l.endsWith(" host")),
      []
    );
    const trees = spawnSync("git", ["worktree", "list"], { cwd: p.dir, encoding: "utf8" }).stdout;
    assert.equal(trees.trim().split("\n").length, 1, trees);
    const status = spawnSync("git", ["status", "--porcelain", "-uno"], {
      cwd: p.dir,
      encoding: "utf8",
    });
    assert.equal(status.stdout, "");
  } finally {
    p.done();
  }
});

test("REQ-976 SCN-976a: no sandbox can be made — the run fails with the reason, and nothing ran here", () => {
  const p = project({ runs: "all", env: { FAKE_SBX_FAIL_CREATE: "no hypervisor" } });
  try {
    const r = p.cli("harness", "run", "--max-attempts", "1", "--req", "REQ-004");
    assert.notEqual(r.status, 0, out(r));
    assert.match(out(r), /no hypervisor/, out(r));
    assert.deepEqual(p.ran(), []);
  } finally {
    p.done();
  }
});

test("REQ-976 SCN-976b: a sandbox gone before the gate — stopped once, named, nothing ran here", () => {
  const p = project({ runs: "all" });
  const bin = process.env.SPECGATE_SBX;
  try {
    process.env.SPECGATE_SBX = p.sbx.bin;
    const box = path.join(p.parent, "box");
    fs.mkdirSync(path.join(box, "wt"), { recursive: true });
    fs.writeFileSync(path.join(box, ".specgate-sandbox"), "sg-gone\n");
    const sandbox = readSandbox({ engine: "sbx", kit: "shell", runs: "all" });
    const gone = runGate(path.join(box, "wt"), "node probe.js test_cmd", 10_000, {}, { sandbox });
    assert.equal(gone.ok, false);
    assert.equal(gone.stage, "sandbox");
    assert.match(gone.couldNotRun, /the sandbox sg-gone is gone/);
    const outside = runGate(p.dir, "node probe.js test_cmd", 10_000, {}, { sandbox });
    assert.match(outside.couldNotRun, /no sandbox holds/);
    assert.throws(() => commandPlace(p.dir, sandbox).line("true"), /no sandbox holds/);
    assert.deepEqual(p.ran(), []);
  } finally {
    if (bin === undefined) delete process.env.SPECGATE_SBX;
    else process.env.SPECGATE_SBX = bin;
    p.done();
  }
});

test("REQ-975: a container gets the command, the named variables and nothing else", () => {
  const sandbox = readSandbox({ image: "node:24", runs: "all" });
  assert.equal(sandbox.runs, "all");
  const line = commandPlace("/w/wt", sandbox).line("npm test", {
    env: ["SONAR_TOKEN"],
    timeoutMs: 60_000,
  });
  assert.match(line, /^docker run --rm -i --network none /);
  assert.match(line, /-v \/w\/wt:\/w\/wt -w \/w\/wt -e SONAR_TOKEN node:24 sh -c /);
  assert.match(line, /timeout -k 5 70 /, "it ends itself inside, after the host's deadline");
  assert.equal(commandPlace("/w/wt", readSandbox({ image: "node:24" })), null);
  assert.equal(commandPlace("/w/wt", undefined), null);
  assert.equal(readSandbox({ image: "i", runs: "agent" }).runs, undefined);
  assert.throws(() => readSandbox({ image: "i", runs: "tests" }), /sandbox\.runs is agent or all/);
  const r = spawnSync("sh", ["-c", endsItself('echo "it\'s" $((1+1)); exit 3', 5_000)], {
    encoding: "utf8",
  });
  assert.equal(r.stdout, "it's 2\n");
  assert.equal(r.status, 3);
});

test("REQ-975 SCN-975d: every command key of the configuration is accounted for", () => {
  const src = fs.readFileSync(
    path.join(ROOT_DIR, "packages/core/src/infrastructure/HarnessConfigFile.ts"),
    "utf8"
  );
  const keys = new Set([...src.matchAll(/^\s+"([a-z]+_cmd)",/gm)].map((m) => m[1]));
  // pr_cmd opens the pull request with the person's credentials, on the host;
  // acceptance_cmd is `check`'s and the first acceptance run's, never a harness run's.
  assert.deepEqual(
    [...keys].sort(),
    [...PROJECT_COMMANDS.filter((c) => c.endsWith("_cmd")), "pr_cmd", "acceptance_cmd"].sort(),
    "a new command key runs in the sandbox with runs: all, and is probed here"
  );
  // Each shell the harness starts for an attempt: agents, and commands `placed`.
  const gate = fs.readFileSync(path.join(ROOT_DIR, "scripts/harness/run/gate.ts"), "utf8");
  for (const m of gate.matchAll(/runWithDeadline\((\w+)/g))
    assert.ok(["placed", "agentLine", "line"].includes(m[1]), `runWithDeadline(${m[1]}…`);
  for (const f of ["scenario-runs", "steering", "quality-run"]) {
    const text = fs.readFileSync(path.join(ROOT_DIR, `scripts/lib/${f}.ts`), "utf8");
    const bare = [...text.matchAll(/forShell\((?!placed)([^)]*)/g)].map((m) => m[1]);
    // `check` and `done`, run by a person, run the project's commands where they are.
    const allowed: Record<string, string[]> = {
      "scenario-runs": ["command"],
      steering: ["p.run"],
      "quality-run": [],
    };
    assert.deepEqual(bare, allowed[f], `${f}: a command that bypasses the sandbox`);
  }
});
