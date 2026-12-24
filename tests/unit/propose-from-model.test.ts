/**
 * propose-from-model REQ-1014 … REQ-1016: from a DDD workshop's boards to a
 * draft, found in the help, by the folder of the boards, every answer readable.
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as path from "node:path";
import { git, newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";
import { STEPS } from "../../scripts/agents/commands";

const ROOT = path.resolve(__dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, ""));
const FIX = path.join(ROOT, "tests", "fixtures", "ddd");
const BOARDS = [
  "siniestros-story",
  "siniestros-event-storming",
  "canvas-siniestros",
  "canvas-polizas",
  "canvas-pagos",
].map((n) => path.join(FIX, `${n}.json`));
const DRAFT = "docs/specs/changes/draft-siniestros";

/** A project with the claims workshop's boards in `boards/`, all committed. */
function withProject(body: (dir: string) => void): void {
  const dir = newProject("sg-model-");
  try {
    fs.mkdirSync(path.join(dir, "boards"));
    for (const b of BOARDS) fs.copyFileSync(b, path.join(dir, "boards", path.basename(b)));
    git(dir, "init", "-q");
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "start");
    body(dir);
  } finally {
    removeProject(dir);
  }
}
const from = (dir: string, ...args: string[]) =>
  runCli(["propose", "--from-model", ...args, "--project-dir", dir]);
const has = (dir: string, rel: string) => fs.existsSync(path.join(dir, rel));

test("REQ-1014 SCN-1014a: propose --help names the workshop's boards, and so does what an agent gets", () => {
  const help = runCli(["propose", "--help"]).stdout;
  assert.match(help, /specgate propose --from-model\S* <boards folder \| board\.json…>/);
  assert.match(help, /DDD workshop\s+.*specgate propose --from-model/);
  const draft = STEPS.find((c) => c.name === "draft");
  assert.match((draft?.guidance || []).join("\n"), /specgate propose --from-model/);
});

test("REQ-1014 SCN-1014b: propose --from-model --help explains itself and writes nothing", () =>
  withProject((dir) => {
    const r = from(dir, "--help");
    assert.equal(r.status, 0);
    assert.match(r.stdout, /specgate propose --from-model/);
    assert.match(r.stdout, /--agent/);
    assert.match(r.stdout, /DDD Toolbox/);
    assert.doesNotMatch(r.stdout, /Usage:\s+specgate brief import/);
    assert.equal(has(dir, "docs/brief/models"), false);
  }));

test("REQ-1015 SCN-1015a: the folder of the boards is enough, and what is no board is named", () =>
  withProject((dir) => {
    write(dir, "boards/package.json", '{ "name": "x" }\n');
    const r = from(dir, "boards");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    for (const m of ["siniestros", "polizas", "pagos"])
      assert.ok(has(dir, `docs/brief/models/${m}.yaml`), m);
    assert.ok(has(dir, `${DRAFT}/DRAFTING.md`));
    assert.match(r.stdout, /boards\/package\.json.*not a board/i);
    assert.match(r.stdout, /specgate propose --from-brief polizas/);
  }));

test("REQ-1015: brief import takes the folder too", () =>
  withProject((dir) => {
    const r = runCli(["brief", "import", "boards", "--project-dir", dir, "--json"]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(JSON.parse(r.stdout).brief.import.contexts.length, 3);
  }));

test("REQ-1015 SCN-1015b: the agent named is called with the drafting guide", () =>
  withProject((dir) => {
    const seen = path.join(dir, "..", "seen.txt");
    const agent = path.join(dir, "..", "agent.js");
    fs.writeFileSync(
      agent,
      `let t="";process.stdin.on("data",(d)=>t+=d).on("end",()=>require("node:fs").writeFileSync(require("node:path").join(__dirname,"seen.txt"),t+process.argv.slice(2).join(" ")));\n`
    );
    const r = from(dir, "boards", "--agent", `node ${JSON.stringify(agent)}`);
    assert.ok(fs.existsSync(seen), r.stdout + r.stderr);
    assert.match(fs.readFileSync(seen, "utf8"), /siniestros/);
  }));

test("REQ-1016 SCN-1016a: --json answers the import and the draft in one document", () =>
  withProject((dir) => {
    const r = from(dir, "boards", "--json");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const doc = JSON.parse(r.stdout);
    assert.deepEqual([...doc.import.contexts].sort(), ["pagos", "polizas", "siniestros"]);
    assert.equal(doc.draft.module, doc.import.added[0]);
    assert.equal(doc.import.added.length, 3);
    assert.deepEqual(doc.status, []);
  }));

test("REQ-1016 SCN-1016b: what is wrong is said, with --json too, and nothing is written", () =>
  withProject((dir) => {
    write(dir, "not.json", "a board\n");
    write(dir, "other.json", '{ "name": "x" }\n');
    fs.mkdirSync(path.join(dir, "empty"));
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "files");
    for (const [args, says] of [
      [[], /boards/],
      [["nope.json"], /nope\.json does not exist/],
      [["not.json"], /not\.json.*not JSON/],
      [["other.json"], /other\.json/],
      [["empty"], /empty/],
      [["boards", "nope.json"], /nope\.json does not exist/],
      [["boards", "--nope"], /--nope/],
    ] as Array<[string[], RegExp]>) {
      const human = from(dir, ...args);
      assert.notEqual(human.status, 0, args.join(" "));
      const text = human.stdout + human.stderr;
      assert.match(text, says);
      assert.match(text, /fix:/);
      assert.doesNotMatch(text, /ENOENT|EISDIR|\n\s+at /);
      const machine = from(dir, ...args, "--json");
      assert.equal(machine.status, human.status);
      const doc = JSON.parse(machine.stdout);
      assert.equal(doc.import, null);
      assert.equal(doc.draft, null);
      assert.match(doc.status[0].message, says);
      assert.ok(doc.status[0].code && doc.status[0].fix);
    }
    assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "");
  }));

test("REQ-1016 SCN-1016c: the same boards again say what is next, the draft untouched", () =>
  withProject((dir) => {
    assert.equal(from(dir, "boards").status, 0);
    write(dir, `${DRAFT}/discover.md`, "# Mine\n");
    const human = from(dir, "boards");
    assert.equal(human.status, 0, human.stdout + human.stderr);
    assert.match(human.stdout, /written again/);
    assert.match(human.stdout, /specgate propose --from-brief(?! \w)/);
    const doc = JSON.parse(from(dir, "boards", "--json").stdout);
    assert.deepEqual(doc.import.added, []);
    assert.equal(doc.draft, null);
    assert.equal(doc.next, "specgate propose --from-brief");
    assert.equal(fs.readFileSync(path.join(dir, DRAFT, "discover.md"), "utf8"), "# Mine\n");
  }));
