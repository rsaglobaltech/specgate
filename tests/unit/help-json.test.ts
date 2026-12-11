/**
 * lean-mcp-help (#589): `specgate <command> --help --json` describes a command
 * as one JSON document (REQ-868), and `specgate --help --json` lists them
 * (REQ-869). The contract test holds every command's flags to its human help.
 */
import test from "node:test";
import assert from "node:assert/strict";
const path = require("node:path");
const { spawnSync, execFile } = require("node:child_process");

const { commandItems, flagsOf } = require("../../scripts/semver/surface");
const { SURFACE } = require("../../scripts/lib/surface");

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");
const VERSION = require(path.join(ROOT_DIR, "package.json")).version;

function cli(args: string[]) {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    cwd: ROOT_DIR,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", SPECGATE_SKIP_DOCTOR: "1" },
    maxBuffer: 16 * 1024 * 1024,
  });
  return {
    status: r.status as number | null,
    stdout: r.stdout || "",
    out: `${r.stdout || ""}${r.stderr || ""}`,
  };
}

interface Flag {
  name: string;
  argument: string | null;
  description: string;
}

test("REQ-868 SCN-868a: `status --help --json` is one JSON document about status", () => {
  const r = cli(["status", "--help", "--json"]);
  assert.equal(r.status, 0, r.out);
  const doc = JSON.parse(r.stdout);
  assert.equal(doc.command, "status");
  assert.equal(typeof doc.summary, "string");
  assert.ok(doc.summary.length > 0);
  assert.match(doc.usage, /specgate status/);
  assert.equal(doc.json.key, "status");
  assert.equal(doc.json.gate, false);
  assert.ok(doc.jsonFields.includes("next.argv:array"), JSON.stringify(doc.jsonFields));
  assert.equal(doc.mcp, "specgate_status");
  assert.ok(doc.flags.some((f: Flag) => f.name === "--project-dir"));
  assert.ok(Array.isArray(doc.diagnostics));
  assert.deepEqual(doc.subcommands, []);
});

test("REQ-868 SCN-868b: `change new --help --json` names the sub-command, its tool and a flag's argument", () => {
  const r = cli(["change", "new", "--help", "--json"]);
  assert.equal(r.status, 0, r.out);
  const doc = JSON.parse(r.stdout);
  assert.equal(doc.command, "change new");
  assert.equal(doc.mcp, "specgate_change_new");
  const capability = doc.flags.find((f: Flag) => f.name === "--capability");
  assert.ok(capability, JSON.stringify(doc.flags));
  assert.equal(capability.argument, "<name>");
  assert.ok(capability.description.length > 0);
});

test("REQ-868: a group answers with its sub-commands", () => {
  const doc = JSON.parse(cli(["ci", "--help", "--json"]).stdout);
  assert.equal(doc.command, "ci");
  const names = doc.subcommands.map((s: { name: string }) => s.name);
  assert.ok(names.includes("init") && names.includes("status"), JSON.stringify(names));
});

test("REQ-868: diagnostics are the codes the command's own code reports", () => {
  const doc = JSON.parse(cli(["done", "--help", "--json"]).stdout);
  assert.ok(doc.diagnostics.includes("apply_no_test"), JSON.stringify(doc.diagnostics));
});

/** The same as `cli`, without blocking, so the walk over every command runs in parallel. */
function cliAsync(args: string[]): Promise<{ stdout: string; out: string }> {
  return new Promise((resolve) => {
    const child = execFile(
      process.execPath,
      [CLI, ...args],
      {
        cwd: ROOT_DIR,
        encoding: "utf8",
        env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", SPECGATE_SKIP_DOCTOR: "1" },
        maxBuffer: 16 * 1024 * 1024,
      },
      (_err: unknown, stdout: string, stderr: string) =>
        resolve({ stdout: stdout || "", out: `${stdout || ""}${stderr || ""}` })
    );
    // Nothing to read: a command that waits on stdin must see it closed, as spawnSync does.
    child.stdin?.end();
  });
}

test("REQ-868 SCN-868c: every command's --help --json parses and lists exactly its help's flags", async () => {
  const failures: string[] = [];
  const queue = [...(commandItems() as string[][])];
  const worker = async () => {
    for (let cmd = queue.shift(); cmd; cmd = queue.shift()) {
      const name = cmd.join(" ");
      const [humanRun, r] = await Promise.all([
        cliAsync([...cmd, "--help"]),
        cliAsync([...cmd, "--help", "--json"]),
      ]);
      const human = flagsOf(humanRun.out).sort();
      let doc: { command: string; flags: Flag[] };
      try {
        doc = JSON.parse(r.stdout);
      } catch {
        failures.push(`${name}: not JSON (${r.out.slice(0, 120)})`);
        continue;
      }
      if (doc.command !== name) failures.push(`${name}: command is ${doc.command}`);
      const listed = doc.flags.map((f) => f.name).sort();
      if (JSON.stringify(listed) !== JSON.stringify(human)) {
        failures.push(`${name}: ${listed.join(",")} != ${human.join(",")}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  assert.deepEqual(failures.sort(), []);
});

test("REQ-868 SCN-868d: a name that is no command exits 2 with a JSON diagnostic", () => {
  const r = cli(["nope", "--help", "--json"]);
  assert.equal(r.status, 2, r.out);
  const doc = JSON.parse(r.stdout);
  assert.ok(
    doc.status.some((d: { code: string; message: string }) => /nope/.test(d.message)),
    r.stdout
  );
});

test("REQ-869 SCN-869a: `--help --json` lists every command, with the version", () => {
  const r = cli(["--help", "--json"]);
  assert.equal(r.status, 0, r.out);
  const doc = JSON.parse(r.stdout);
  assert.equal(doc.version, VERSION);
  const names = doc.commands.map((c: { name: string }) => c.name);
  assert.deepEqual(
    names,
    SURFACE.map((c: { name: string }) => c.name)
  );
  const change = doc.commands.find((c: { name: string }) => c.name === "change");
  assert.ok(change.subcommands.some((s: { name: string }) => s.name === "new"));
  assert.match(doc.usage, /--help --json/);
});
