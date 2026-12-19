/**
 * compat-tools-config REQ-969, REQ-732: the tools a release must be examined
 * with come from `.specgate/compat.yaml`; an optional one never holds it back (#612).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0]!.replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, "package.json"), "utf8")).version;

interface Line {
  tool: string;
  specgate: string;
  passed?: boolean;
  invalid?: string;
  level?: string;
}

/** A project with this compat.yaml (none when null) and these recorded runs. */
function project(config: string | null, lines: Line[] = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "compat-tools-"));
  const runsFile = path.join(dir, ".specgate", "compat", "runs.jsonl");
  fs.mkdirSync(path.dirname(runsFile), { recursive: true });
  if (config !== null) fs.writeFileSync(path.join(dir, ".specgate", "compat.yaml"), config);
  if (lines.length > 0)
    fs.writeFileSync(
      runsFile,
      lines
        .map((l) =>
          JSON.stringify({
            level: "L0",
            version: "9.9.9",
            model: "m",
            ran: true,
            check: true,
            hidden: true,
            testNamesReq: true,
            seconds: 1,
            exit: 0,
            at: "2026-12-19T00:00:00.000Z",
            task: "deliver",
            passed: true,
            ...l,
          })
        )
        .join("\n") + "\n"
    );
  const compat = (...args: string[]) => {
    const r = spawnSync(process.execPath, [CLI, "compat", ...args, "--project-dir", dir], {
      encoding: "utf8",
      timeout: 300_000,
      env: { ...process.env, NO_COLOR: "1" },
    });
    return { status: r.status, stdout: r.stdout, all: `${r.stdout}${r.stderr}` };
  };
  return {
    dir,
    compat,
    tools: () =>
      fs.existsSync(runsFile)
        ? fs
            .readFileSync(runsFile, "utf8")
            .split("\n")
            .filter(Boolean)
            .map((l) => (JSON.parse(l) as { tool: string }).tool)
        : [],
    done: () => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }),
  };
}

const TWO = "required: [claude, codex]\noptional: [opencode]\n";

test("REQ-732 SCN-732c: an optional tool is noted and does not hold the release back", () => {
  const p = project(TWO, [
    { tool: "opencode", specgate: "0.0.1" },
    { tool: "claude", specgate: VERSION },
    { tool: "codex", specgate: VERSION },
  ]);
  try {
    const r = p.compat("check-release");
    assert.equal(r.status, 0, r.all);
    assert.match(r.all, /examined with claude, codex:/);
    assert.match(r.all, /opencode \(optional\): last examined with Specgate 0\.0\.1/);
    const doc = JSON.parse(p.compat("check-release", "--json").stdout);
    assert.deepEqual(doc.compat.required, ["claude", "codex"]);
    assert.deepEqual(doc.compat.optional, [
      { tool: "opencode", specgate: "0.0.1", passed: 1, runs: 1 },
    ]);
    assert.deepEqual(doc.status, []);
  } finally {
    p.done();
  }
});

test("REQ-732 SCN-732d: a required tool still holds the release back", () => {
  const p = project(TWO, [{ tool: "claude", specgate: VERSION }]);
  try {
    const r = p.compat("check-release");
    assert.equal(r.status, 1, r.all);
    assert.match(r.all, /codex: not examined with Specgate/);
    assert.match(r.all, /opencode \(optional\): never examined/);
    const json = p.compat("check-release", "--json");
    assert.equal(json.status, 1);
    const doc = JSON.parse(json.stdout);
    assert.equal(doc.status.length, 1);
    assert.doesNotMatch(JSON.stringify(doc.status), /opencode/);
    assert.deepEqual(doc.compat.optional, [
      { tool: "opencode", specgate: null, passed: 0, runs: 0 },
    ]);
  } finally {
    p.done();
  }
});

test("REQ-732: an optional tool that is not green is said so; invalid runs and other levels do not count", () => {
  const p = project(TWO, [
    { tool: "claude", specgate: VERSION },
    { tool: "codex", specgate: VERSION },
    { tool: "opencode", specgate: "1.10.0", passed: false },
    { tool: "opencode", specgate: "1.10.0" },
    { tool: "opencode", specgate: "1.9.0" },
    { tool: "opencode", specgate: "9.0.0", invalid: "no credit" },
    { tool: "opencode", specgate: "9.0.0", level: "L1" },
  ]);
  try {
    const r = p.compat("check-release");
    assert.equal(r.status, 0, r.all);
    assert.match(r.all, /last examined with Specgate 1\.10\.0 — 1\/2 passed/);
  } finally {
    p.done();
  }
});

const ONE = "required: [codex]\noptional: [claude, opencode]\n";
const FAKES = ["--agent-codex", "node --version", "--agent-claude", "node --version"];

test("REQ-969 SCN-969a: an exam with no tool named runs the required ones only", () => {
  const p = project(ONE);
  try {
    const r = p.compat("run", "--level", "L0", "--runs", "1", ...FAKES);
    assert.deepEqual(p.tools(), ["codex"], r.all);
  } finally {
    p.done();
  }
});

test("REQ-969 SCN-969b: an optional tool runs when it is named", () => {
  const p = project(ONE);
  try {
    const r = p.compat("run", "--tool", "claude", "--level", "L0", "--runs", "1", ...FAKES);
    assert.deepEqual(p.tools(), ["claude"], r.all);
  } finally {
    p.done();
  }
});

/** A release that would pass were the file not refused. */
const GREEN = ["claude", "codex", "opencode"].map((tool) => ({ tool, specgate: VERSION }));

function refused(config: string, says: RegExp) {
  const p = project(config, GREEN);
  try {
    const check = p.compat("check-release", "--json");
    assert.notEqual(check.status, 0, check.all);
    const [d] = JSON.parse(check.stdout).status;
    assert.equal(d.code, "compat_config_invalid");
    assert.match(d.message, says);
    assert.ok(d.fix);
    assert.doesNotMatch(check.all, /was examined with/);
    const run = p.compat("run", "--tool", "claude", "--level", "L0", "--runs", "1", ...FAKES);
    assert.notEqual(run.status, 0, run.all);
    assert.match(run.all, says);
    assert.equal(p.tools().length, GREEN.length, "no tool ran");
  } finally {
    p.done();
  }
}

test("REQ-969 SCN-969c: a name that is not a tool is refused, naming it and the tools there are", () => {
  refused("required: [claude, codexx]\n", /codexx.*claude, codex, opencode/);
});

test("REQ-969 SCN-969d: a list that requires nothing is refused", () => {
  refused("required: []\n", /required/);
});

test("REQ-969: no required, another key, a tool twice, a value that is no list: refused", () => {
  refused("optional: [opencode]\n", /required/);
  refused("", /required/);
  refused("required: [claude]\noptionl: [codex]\n", /optionl/);
  refused("required: [claude, codex]\noptional: [codex]\n", /codex.*twice/);
  refused("required: claude\n", /required.*list/);
});
