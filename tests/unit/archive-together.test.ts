/**
 * REQ-1035, REQ-1036 — several changes are closed with one run: all of them,
 * or none.
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { allOrNothing } from "../../scripts/lib/archive-together";
import { cliJson, newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";

/** A change: its capability, and its requirement with what the delta does to it. */
interface Change {
  id: string;
  capability: string;
  req: string;
  op?: "ADDED" | "MODIFIED";
  status?: string;
}

const THREE: Change[] = [
  { id: "cancel", capability: "orders", req: "REQ-031" },
  { id: "refund", capability: "orders", req: "REQ-032" },
  { id: "notify", capability: "mail", req: "REQ-033" },
];

const requirement = (req: string, text: string, status: string) =>
  [
    `### Requirement: ${req} — ${text}`,
    "",
    `The system SHALL let the customer ${text}.`,
    "",
    `#### Scenario: SCN-${req.slice(4)}a — ${text}`,
    "",
    "- GIVEN an order of two items paid by the customer",
    `- WHEN the customer asks to ${text}`,
    `- THEN the order reads ${text}`,
    "",
    `<!-- specgate:trace status=${status} actor=Customer kind=functional -->`,
    "",
  ].join("\n");

function open(dir: string, c: Change): void {
  const base = `docs/specs/changes/${c.id}`;
  write(dir, `${base}/change.yaml`, "specgate_change_version: 1\nschema: lite\n");
  write(
    dir,
    `${base}/specs/${c.capability}/spec.md`,
    `# Delta — ${c.capability}\n\n## ${c.op ?? "ADDED"} Requirements\n\n` +
      requirement(c.req, `${c.id} it`, c.status ?? "Implemented")
  );
}

/** A project with those changes, a suite that counts its runs and fails while `src/broken` exists. */
function withChanges(
  changes: Change[],
  body: (p: { dir: string; runs(): number; open(): string[] }) => void,
  prepare: (dir: string) => void = () => {}
): void {
  const dir = newProject("sg-together-");
  const logDir = fs.mkdtempSync(path.join(os.tmpdir(), "sg-together-log-"));
  const log = path.join(logDir, "runs");
  try {
    write(
      dir,
      "suite.js",
      `require("fs").appendFileSync(${JSON.stringify(log)}, "x");\n` +
        'if (require("fs").existsSync("src/broken")) process.exit(1);\n'
    );
    write(dir, "harness.config.yaml", 'harness_version: 1\ntest_cmd: "node suite.js"\n');
    prepare(dir);
    for (const c of changes) open(dir, c);
    body({
      dir,
      runs: () => (fs.existsSync(log) ? fs.readFileSync(log, "utf8").length : 0),
      open: () =>
        changes
          .map((c) => c.id)
          .filter((id) => fs.existsSync(path.join(dir, "docs/specs/changes", id))),
    });
  } finally {
    removeProject(dir);
    fs.rmSync(logDir, { recursive: true, force: true });
  }
}

/** Every file of the specification with its text. */
function contract(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const root of ["docs/specs", "features", "spec.md", ".gitattributes"]) {
    const at = path.join(dir, root);
    if (!fs.existsSync(at)) continue;
    const files = fs.statSync(at).isDirectory()
      ? fs.readdirSync(at, { recursive: true, encoding: "utf8" }).map((f) => path.join(root, f))
      : [root];
    for (const f of files)
      if (fs.statSync(path.join(dir, f)).isFile())
        out[f] = fs.readFileSync(path.join(dir, f), "utf8");
  }
  return out;
}

const codes = (doc: any): string[] => (doc.status || []).map((d: { code: string }) => d.code);
const said = (doc: any): string => JSON.stringify(doc.status);

test("REQ-1035 SCN-1035a: three changes are closed with one run of the tests", () =>
  withChanges(THREE, (p) => {
    const r = runCli(["archive", "cancel", "refund", "notify", "--project-dir", p.dir]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(p.runs(), 1);
    assert.deepEqual(p.open(), []);
    for (const c of THREE) assert.match(r.stdout, new RegExp(`-${c.id}\\b`));
  }));

test("REQ-1035 SCN-1035b: together, the project reads the same as one by one", () => {
  // The third changes a requirement that was there, in the capability of the first two.
  const changes: Change[] = [
    ...THREE.slice(0, 2),
    { id: "retry", capability: "orders", req: "REQ-030", op: "MODIFIED" },
  ];
  const before = (dir: string) =>
    write(
      dir,
      "docs/specs/capabilities/orders/spec.md",
      `# Orders\n\n## Requirements\n\n${requirement("REQ-030", "retry a payment", "Implemented")}`
    );
  let together = {};
  withChanges(
    changes,
    (p) => {
      const r = runCli(["archive", ...changes.map((c) => c.id), "--project-dir", p.dir]);
      assert.equal(r.status, 0, r.stdout + r.stderr);
      together = contract(p.dir);
    },
    before
  );
  withChanges(
    changes,
    (p) => {
      for (const c of changes) {
        const r = runCli(["archive", c.id, "--project-dir", p.dir]);
        assert.equal(r.status, 0, r.stdout + r.stderr);
      }
      assert.deepEqual(together, contract(p.dir));
    },
    before
  );
});

test("REQ-1035 SCN-1035c: a dry run answers for each, in order, and writes nothing", () =>
  withChanges(THREE.slice(0, 2), (p) => {
    const was = contract(p.dir);
    const { status, doc } = cliJson(p.dir, "archive", "refund", "cancel", "--dry-run");
    assert.equal(status, 0, said(doc));
    assert.deepEqual(
      doc.archive.map((a: { change: string }) => a.change),
      ["refund", "cancel"]
    );
    assert.ok(doc.archive.every((a: { dryRun: boolean }) => a.dryRun));
    const files = doc.archive.flatMap((a: any) => a.writes.map((w: { file: string }) => w.file));
    assert.ok(files.includes("docs/specs/capabilities/orders/spec.md"), files.join());
    assert.deepEqual(contract(p.dir), was);
    assert.equal(p.runs(), 0);
    // One change answers as it always did.
    assert.equal(cliJson(p.dir, "archive", "cancel", "--dry-run").doc.archive.change, "cancel");
  }));

test("REQ-1036 SCN-1036a: one that is not delivered keeps all open, and nothing runs", () =>
  withChanges([...THREE.slice(0, 2), { ...THREE[2], status: "Draft" }], (p) => {
    const { status, doc } = cliJson(p.dir, "archive", "cancel", "refund", "notify");
    assert.notEqual(status, 0);
    assert.equal(doc.archive, null);
    assert.deepEqual(codes(doc), ["archive_requirements_pending"]);
    assert.match(said(doc), /notify/);
    assert.equal(p.runs(), 0);
    assert.deepEqual(p.open(), ["cancel", "refund", "notify"]);
  }));

test("REQ-1036: one named twice, or that does not exist, is refused before anything runs", () =>
  withChanges(THREE.slice(0, 2), (p) => {
    for (const ids of [
      ["cancel", "refund", "cancel"],
      ["cancel", "nobody"],
    ]) {
      const { status, doc } = cliJson(p.dir, "archive", ...ids);
      assert.notEqual(status, 0);
      assert.deepEqual(codes(doc), ["archive_change_not_found"]);
    }
    assert.equal(p.runs(), 0);
    assert.deepEqual(p.open(), ["cancel", "refund"]);
  }));

test("REQ-1036 SCN-1036b: a failing suite closes none", () =>
  withChanges(THREE.slice(0, 2), (p) => {
    write(p.dir, "src/broken", "");
    const was = contract(p.dir);
    const { status, doc } = cliJson(p.dir, "archive", "cancel", "refund");
    assert.notEqual(status, 0);
    assert.deepEqual(codes(doc), ["archive_suite_failed"]);
    assert.match(said(doc), /'cancel', 'refund' stay open/);
    assert.deepEqual(contract(p.dir), was);
  }));

test("REQ-1036 SCN-1036c: two that change the same requirement are refused, both named", () =>
  withChanges(
    [
      { id: "first", capability: "orders", req: "REQ-010", op: "MODIFIED" },
      { id: "second", capability: "orders", req: "REQ-010", op: "MODIFIED" },
    ],
    (p) => {
      const { status, doc } = cliJson(p.dir, "archive", "first", "second");
      assert.notEqual(status, 0);
      assert.deepEqual(codes(doc), ["change_overlap"]);
      assert.match(said(doc), /REQ-010.*first.*second/);
      assert.equal(p.runs(), 0);
      assert.deepEqual(p.open(), ["first", "second"]);
    },
    (dir) =>
      write(
        dir,
        "docs/specs/capabilities/orders/spec.md",
        `# Orders\n\n## Requirements\n\n${requirement("REQ-010", "pay", "Implemented")}`
      )
  ));

test("REQ-1036 SCN-1036d: when the second cannot be written, the project is as it was", () =>
  withChanges(THREE, (p) => {
    // The suite, the last thing before writing, leaves a file where a folder must go.
    fs.appendFileSync(
      path.join(p.dir, "suite.js"),
      'require("fs").mkdirSync("features", { recursive: true });\n' +
        'require("fs").writeFileSync("features/mail", "in the way");\n'
    );
    const was = { ...contract(p.dir), [path.join("features", "mail")]: "in the way" };
    const { status, doc } = cliJson(p.dir, "archive", "cancel", "notify");
    assert.notEqual(status, 0);
    assert.deepEqual(codes(doc), ["archive_spec_update_failed"], said(doc));
    assert.match(said(doc), /notify/);
    assert.deepEqual(contract(p.dir), was);
    assert.deepEqual(
      p.open(),
      THREE.map((c) => c.id)
    );
  }));

test("REQ-1036: what was written, removed or moved is put back, and only that", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sg-together-"));
  try {
    write(dir, "docs/specs/a.md", "a");
    write(dir, "docs/specs/changes/x/change.yaml", "x");
    write(dir, "features/b.feature", "b");
    write(dir, "src/mine.js", "1");
    const was = contract(dir);
    assert.throws(
      () =>
        allOrNothing(dir, () => {
          write(dir, "docs/specs/a.md", "changed");
          write(dir, "spec.md", "new");
          fs.rmSync(path.join(dir, "features"), { recursive: true });
          fs.mkdirSync(path.join(dir, "docs/specs/changes/archive"));
          fs.renameSync(
            path.join(dir, "docs/specs/changes/x"),
            path.join(dir, "docs/specs/changes/archive/x")
          );
          write(dir, "src/mine.js", "2");
          throw new Error("disk full");
        }),
      /disk full/
    );
    assert.deepEqual(contract(dir), was);
    assert.ok(!fs.existsSync(path.join(dir, "docs/specs/changes/archive")));
    assert.equal(fs.readFileSync(path.join(dir, "src/mine.js"), "utf8"), "2");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
