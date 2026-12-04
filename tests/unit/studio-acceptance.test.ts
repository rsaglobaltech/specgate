/**
 * studio-acceptance: a change's acceptance tests shown, sealed and run once
 * from the studio's Changes (REQ-844), under the rules of the command
 * (REQ-757, REQ-794) and only from the page (REQ-206).
 */
import test from "node:test";
import assert from "node:assert/strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const { spawn, spawnSync } = require("node:child_process");

const { readAcceptanceSeals } = require("../../scripts/lib/acceptance");
const { changesView } = require("../../scripts/lib/studio-app");

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");
const studio = require(path.join(ROOT_DIR, "dist", "studio-test", "studio.cjs"));

const made: string[] = [];
test.after(() => {
  for (const d of made)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const cli = (dir: string, args: string[]) =>
  spawnSync(process.execPath, [CLI, ...args, "--project-dir", dir], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", SPECGATE_ASSUME_TTY: "1", SPECGATE_SKIP_DOCTOR: "1" },
  });

const write = (dir: string, rel: string, text: string) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};

const TEST = "tests/acceptance/export.spec.ts";

/** export-csv with one acceptance test listed for its scenario; approved unless told not to. */
function project(approve = true): { dir: string; scn: string } {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "specgate-studio-acc-")));
  made.push(dir);
  spawnSync("git", ["init", "-q"], { cwd: dir });
  assert.equal(cli(dir, ["adopt", "--no-ci"]).status, 0);
  assert.equal(cli(dir, ["propose", "export-csv", "--capability", "export"]).status, 0);
  const delta = path.join(dir, "docs/specs/changes/export-csv/specs/export/spec.md");
  const id = (fs.readFileSync(delta, "utf8").match(/REQ-\d+/) || ["REQ-002"])[0];
  const scn = `SCN-${id.slice(4)}a`;
  fs.writeFileSync(
    delta,
    [
      "# Delta — export",
      "",
      "## ADDED Requirements",
      "",
      `### Requirement: ${id} — Export the loans as CSV`,
      "",
      "<!-- specgate:trace actor=Librarian kind=functional -->",
      "",
      "The system SHALL export the loans as CSV, one line a loan.",
      "",
      `#### Scenario: ${scn} — Two loans, two lines`,
      "",
      "- GIVEN two loans",
      "- WHEN the librarian exports them",
      "- THEN the file has the header and two lines",
      "",
    ].join("\n")
  );
  if (approve) assert.equal(cli(dir, ["change", "approve", "export-csv"]).status, 0);
  write(dir, TEST, "test('two loans, two lines', () => {});\n");
  write(
    dir,
    "docs/specs/changes/export-csv/acceptance-tests.md",
    `# Acceptance\n\n- ${TEST} — ${scn}\n`
  );
  return { dir, scn };
}

const exportCsv = (dir: string) =>
  changesView(dir).changes.find((c: { id: string }) => c.id === "export-csv");

const render = (change: unknown) =>
  studio.renderChanges("en", { brief: false, modules: [], job: null, step: "" }, [], {
    changes: [change],
  }) as string;

type Call = (
  method: string,
  url: string,
  headers?: Record<string, string>,
  body?: string
) => Promise<{ status: number; body: string; ms: number }>;

async function withStudio(
  dir: string,
  fn: (s: { call: Call; port: number; headers: Record<string, string> }) => Promise<void>
) {
  // Not 49xxx: Windows runners reserve ports there, and the studio cannot listen.
  const port = 40000 + Math.floor(Math.random() * 1000);
  const child = spawn(process.execPath, [CLI, "studio", "--port", String(port)], {
    cwd: dir,
    env: { ...process.env, NO_COLOR: "1" },
    detached: process.platform !== "win32",
  });
  try {
    await new Promise<void>((resolve, reject) => {
      let err = "";
      const timer = setTimeout(() => reject(new Error(`studio did not start: ${err}`)), 8000);
      child.stderr.on("data", (d: Buffer) => (err += d));
      child.stdout.on("data", (d: Buffer) => {
        if (String(d).includes("http://")) {
          clearTimeout(timer);
          resolve();
        }
      });
    });
    const call: Call = (method, url, headers = {}, body = "") =>
      new Promise((resolve, reject) => {
        const t0 = Date.now();
        const req = http.request(
          {
            host: "127.0.0.1",
            port,
            method,
            path: url,
            headers: { host: "localhost", ...headers },
          },
          (res: import("node:http").IncomingMessage) => {
            let data = "";
            res.on("data", (d: Buffer) => (data += d));
            res.on("end", () =>
              resolve({ status: res.statusCode || 0, body: data, ms: Date.now() - t0 })
            );
          }
        );
        req.on("error", reject);
        req.end(body);
      });
    const page = await call("GET", "/");
    const token = (/name="specgate-token" content="([0-9a-f]+)"/.exec(page.body) || [])[1];
    await fn({
      call,
      port,
      headers: { "content-type": "application/json", "x-specgate-token": token },
    });
  } finally {
    const exited = new Promise<void>((resolve) => {
      if (child.exitCode !== null) resolve();
      else child.once("exit", () => resolve());
    });
    if (process.platform === "win32")
      spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"]);
    else {
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {
        child.kill();
      }
    }
    await exited;
  }
}

const seal = JSON.stringify({ change: "export-csv", layer: "acceptance" });

test("REQ-844 SCN-844d: not before the change is approved — listed, sealing not offered", () => {
  const p = project(false);
  const c = exportCsv(p.dir);
  assert.equal(c.acceptance.approved, false);
  assert.deepEqual(c.acceptance.files, [{ path: TEST, scenarios: [p.scn], state: "unsealed" }]);
  const html = render(c);
  assert.match(html, /Acceptance tests/);
  assert.match(html, /not sealed/);
  assert.match(html, /The change is approved first/);
  assert.doesNotMatch(html, /Approve and seal/);
});

test("REQ-844 SCN-844a: sealed from the page — not from a process", async () => {
  const p = project();
  assert.match(render(exportCsv(p.dir)), />Approve and seal the acceptance tests</);
  await withStudio(p.dir, async ({ call, port, headers }) => {
    const before = JSON.parse((await call("GET", "/api/changes")).body).changes.find(
      (c: { id: string }) => c.id === "export-csv"
    );
    assert.equal(before.acceptance.files[0].state, "unsealed");

    const fromShell = await call("POST", "/api/approve", headers, seal);
    assert.equal(fromShell.status, 403, fromShell.body);
    assert.equal(readAcceptanceSeals(p.dir, "export-csv"), null, "nothing sealed");

    const fromPage = await call(
      "POST",
      "/api/approve",
      { ...headers, origin: `http://localhost:${port}` },
      seal
    );
    assert.equal(fromPage.status, 200, fromPage.body);
    assert.deepEqual(JSON.parse(fromPage.body).sealed, [TEST]);
    assert.match(readAcceptanceSeals(p.dir, "export-csv").seals[TEST], /^sha256:[0-9a-f]{64}$/);
    const after = JSON.parse((await call("GET", "/api/changes")).body).changes.find(
      (c: { id: string }) => c.id === "export-csv"
    );
    assert.equal(after.acceptance.files[0].state, "sealed");
  });
});

test("REQ-844 SCN-844b: changed since its seal — said, and sealing again offered", () => {
  const p = project();
  assert.equal(cli(p.dir, ["change", "approve", "export-csv", "--layer", "acceptance"]).status, 0);
  assert.equal(exportCsv(p.dir).acceptance.files[0].state, "sealed");
  assert.doesNotMatch(render(exportCsv(p.dir)), /Approve and seal/);
  write(p.dir, TEST, "test('two loans, two lines', () => { /* bent */ });\n");
  const c = exportCsv(p.dir);
  assert.equal(c.acceptance.files[0].state, "changed");
  const html = render(c);
  assert.match(html, /changed since its seal/);
  assert.match(html, />Approve and seal them again</);
});

test("REQ-844 SCN-844c: the first run, in the background — the studio answers meanwhile", async () => {
  const p = project();
  write(
    p.dir,
    "fail-later.js",
    "setTimeout(() => { console.error(\"Error: Cannot find module '../../../src/fees.js'\"); process.exit(1); }, 1500);\n"
  );
  fs.appendFileSync(
    path.join(p.dir, "harness.config.yaml"),
    '\nacceptance_cmd: "node fail-later.js {files}"\n'
  );
  await withStudio(p.dir, async ({ call, port, headers }) => {
    const r = await call(
      "POST",
      "/api/approve",
      { ...headers, origin: `http://localhost:${port}` },
      seal
    );
    assert.equal(r.status, 200, r.body);
    assert.equal(JSON.parse(r.body).running, true);
    const ping = await call("GET", "/api/ping");
    assert.equal(ping.status, 200);
    assert.ok(ping.ms < 1000, `the studio answered in ${ping.ms} ms while the tests ran`);
    const run = async () =>
      JSON.parse((await call("GET", "/api/changes")).body).changes.find(
        (c: { id: string }) => c.id === "export-csv"
      ).acceptance.run;
    assert.equal((await run()).running, true);
    let last = await run();
    for (let i = 0; i < 50 && last.running; i++) {
      await new Promise((res) => setTimeout(res, 200));
      last = await run();
    }
    assert.equal(last.running, false);
    assert.equal(last.passed, false);
    assert.match(last.output, /Cannot find module '\.\.\/\.\.\/\.\.\/src\/fees\.js'/);
    const html = render({
      ...exportCsv(p.dir),
      acceptance: { ...exportCsv(p.dir).acceptance, run: last },
    });
    assert.match(html, /They ran once and fail:/);
    assert.match(html, /Cannot find module/);
  });
});
