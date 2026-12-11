/**
 * lean-mcp-help (#589): the MCP server lists a few tools within 4 KB
 * (REQ-865), `specgate_describe` opens the rest (REQ-866), and `specgate_call`
 * runs any tool under the guards a direct call has (REQ-867).
 */
import test from "node:test";
import assert from "node:assert/strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { handleMessage } = require("../../packages/mcp-spec-driven/src/server");
const { TOOLS } = require("../../packages/mcp-spec-driven/src/tools");

interface RpcAnswer {
  id: number;
  result?: {
    tools?: Array<{ name: string; description: string; inputSchema: Record<string, unknown> }>;
    content?: Array<{ type: string; text: string }>;
    isError?: boolean;
  };
  error?: { code: number; message: string };
}

/** Send one request and read the one line the server writes back. */
function rpc(method: string, params?: unknown): RpcAnswer {
  const chunks: string[] = [];
  const original = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((chunk: string | Buffer) => {
    chunks.push(chunk.toString());
    return true;
  }) as typeof process.stdout.write;
  try {
    handleMessage({ jsonrpc: "2.0", id: 1, method, params });
  } finally {
    process.stdout.write = original;
  }
  return JSON.parse(chunks.join("").trim());
}

const call = (name: string, args: Record<string, unknown> = {}) =>
  rpc("tools/call", { name, arguments: args });
const text = (a: RpcAnswer) => (a.result && a.result.content ? a.result.content[0].text : "");

const made: string[] = [];
test.after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
/** A project with a spec, no open change and contract edits not allowed. */
function project(): string {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "specgate-lean-mcp-")));
  made.push(dir);
  fs.writeFileSync(path.join(dir, "spec.md"), "# Spec\n\nREQ-001 — Something.\n");
  fs.mkdirSync(path.join(dir, "docs", "specs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "specs", "notes.md"), "# Notes\n");
  return dir;
}

const LISTED = [
  "specgate_status",
  "specgate_change_instructions",
  "specgate_check",
  "mark_requirement_done",
  "read_spec",
  "specgate_describe",
  "specgate_call",
];

// ── REQ-865 ──────────────────────────────────────────────────────────────────

test("REQ-865 SCN-865a: tools/list lists the core and the two meta tools, in at most 4,096 bytes", () => {
  delete process.env.SPECGATE_MCP_TOOLS;
  const answer = rpc("tools/list", {});
  const names = answer.result!.tools!.map((t) => t.name);
  assert.deepEqual(names, LISTED);
  const bytes = Buffer.byteLength(JSON.stringify(answer.result), "utf8");
  assert.ok(bytes <= 4096, `tools/list is ${bytes} bytes`);
});

test("REQ-865 SCN-865b: a tool left off the list still answers by its name, guard and all", () => {
  delete process.env.SPECGATE_MCP_TOOLS;
  const dir = project();
  const names = rpc("tools/list", {}).result!.tools!.map((t) => t.name);
  assert.ok(!names.includes("specgate_new"));
  const answer = call("specgate_new", { projectDir: dir, title: "Not yet" });
  assert.equal(answer.error, undefined, "the name still resolves");
  assert.equal(answer.result!.isError, true);
  assert.match(text(answer), /mcpAllowContractEdits/);
});

test("REQ-865 SCN-865c: SPECGATE_MCP_TOOLS=all lists every tool, the meta tools included", () => {
  process.env.SPECGATE_MCP_TOOLS = "all";
  try {
    const names = rpc("tools/list", {}).result!.tools!.map((t) => t.name);
    for (const name of Object.keys(TOOLS)) assert.ok(names.includes(name), name);
    assert.ok(names.includes("specgate_describe"));
    assert.ok(names.includes("specgate_call"));
    assert.equal(names.length, Object.keys(TOOLS).length + 2);
  } finally {
    delete process.env.SPECGATE_MCP_TOOLS;
  }
});

// ── REQ-866 ──────────────────────────────────────────────────────────────────

test("REQ-866 SCN-866a: specgate_describe with no argument lists every tool, one line each", () => {
  const answer = call("specgate_describe");
  assert.equal(answer.result!.isError, false, text(answer));
  const doc = JSON.parse(text(answer));
  const names = doc.tools.map((t: { name: string }) => t.name);
  for (const name of [...Object.keys(TOOLS), "specgate_describe", "specgate_call"]) {
    assert.ok(names.includes(name), name);
  }
  for (const t of doc.tools) {
    assert.equal(typeof t.summary, "string");
    assert.ok(t.summary.length > 0 && !t.summary.includes("\n"), t.name);
    assert.equal(t.listed, LISTED.includes(t.name), t.name);
  }
});

test("REQ-866 SCN-866b: specgate_describe with a name gives that tool in full", () => {
  const doc = JSON.parse(text(call("specgate_describe", { name: "specgate_new" })));
  assert.equal(doc.name, "specgate_new");
  assert.equal(doc.description, TOOLS.specgate_new.description);
  assert.deepEqual(doc.inputSchema.required, ["projectDir", "title"]);
  assert.equal(doc.command, "new");
  assert.equal(doc.listed, false);
});

test("REQ-866 SCN-866c: specgate_describe with a name no tool has is an error that points at the list", () => {
  const answer = call("specgate_describe", { name: "specgate_nope" });
  assert.equal(answer.result!.isError, true);
  assert.match(text(answer), /specgate_nope/);
  assert.match(text(answer), /no tool/i);
  assert.match(text(answer), /specgate_describe/);
});

// ── REQ-867 ──────────────────────────────────────────────────────────────────

test("REQ-867 SCN-867a: specgate_call answers what the direct call answers", () => {
  const dir = project();
  const direct = call("read_spec", { projectDir: dir });
  const through = call("specgate_call", { name: "read_spec", arguments: { projectDir: dir } });
  assert.equal(through.result!.isError, false, text(through));
  assert.deepEqual(JSON.parse(text(through)), JSON.parse(text(direct)));
});

test("REQ-867 SCN-867b: the contract-edit guard holds through specgate_call", () => {
  const dir = project();
  const direct = call("specgate_new", { projectDir: dir, title: "Not yet" });
  const through = call("specgate_call", {
    name: "specgate_new",
    arguments: { projectDir: dir, title: "Not yet" },
  });
  assert.equal(through.result!.isError, true);
  assert.equal(text(through), text(direct));
  assert.match(text(through), /mcpAllowContractEdits/);
});

test("REQ-867 SCN-867c: specgate_call refuses itself, the describer and a name no tool has", () => {
  for (const name of ["specgate_call", "specgate_describe", "specgate_nope"]) {
    const answer = call("specgate_call", { name, arguments: {} });
    assert.equal(answer.result!.isError, true, name);
    assert.match(text(answer), new RegExp(name), name);
  }
});

test("REQ-867: SPECGATE_MCP_LOG records the tool specgate_call ran, and that it ran through it", () => {
  const dir = project();
  const log = path.join(dir, "mcp.log");
  process.env.SPECGATE_MCP_LOG = log;
  try {
    call("specgate_call", { name: "read_spec", arguments: { projectDir: dir } });
  } finally {
    delete process.env.SPECGATE_MCP_LOG;
  }
  const lines = fs
    .readFileSync(log, "utf8")
    .trim()
    .split("\n")
    .map((l: string) => JSON.parse(l));
  assert.ok(
    lines.some(
      (l: { tool: string; via?: string; known: boolean }) =>
        l.tool === "read_spec" && l.via === "specgate_call" && l.known
    ),
    JSON.stringify(lines)
  );
});
