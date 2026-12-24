/** The daily loop — four verbs over the gate (ADR-0035) — and the gate. */
import * as fs from "node:fs";
import * as path from "node:path";

export default [
  {
    name: "explore writes nothing, the tour leaves the repository untouched, events are masked (ADR-0037)",
    covers: ["explore", "onboard", "harness events"],
    run(dir, t) {
      t.nodeRepo(dir);
      t.ok(t.sg(dir, "init"), "init");
      const before = t.read(dir, "spec.md");
      const brief = t.sg(dir, "explore", "Should totals round half-up?");
      t.ok(brief, "explore");
      t.expect(/## The question/.test(brief.stdout), "explore prints the brief", brief);
      const tour = t.sg(dir, "onboard", "--tour");
      t.ok(tour, "onboard --tour");
      t.expect(
        /specgate propose <your-first-change>/.test(tour.stdout),
        "the tour ends with the real first step",
        tour
      );
      t.expect(t.read(dir, "spec.md") === before, "the repository is untouched");

      const events = path.join(dir, "events.jsonl");
      const stream = [
        {
          type: "assistant",
          message: {
            content: [
              {
                type: "tool_use",
                id: "a",
                name: "Bash",
                input: { command: "TOKEN=s3cr3tvalue npm test" },
              },
            ],
          },
        },
        {
          type: "user",
          message: { content: [{ type: "tool_result", tool_use_id: "a", content: "ℹ pass 2" }] },
        },
        { type: "result", subtype: "success", result: "Done." },
      ]
        .map((e) => JSON.stringify(e))
        .join("\n");
      const adapted = t.sgEnv(
        dir,
        { __stdin: stream, AGENT_EVENTS_FILE: events },
        "harness",
        "events",
        "--from",
        "claude"
      );
      t.ok(adapted, "harness events --from claude");
      const recorded = t.read(dir, "events.jsonl");
      t.expect(/"kind":"test"/.test(recorded), "a test step is recorded", adapted);
      t.expect(!recorded.includes("s3cr3tvalue"), "the secret is masked", adapted);
    },
  },
  {
    name: "brownfield Node: init, then propose → apply → archive (ADR-0035)",
    covers: ["init", "propose", "apply", "archive", "status"],
    run(dir, t) {
      t.nodeRepo(dir);
      t.ok(t.sg(dir, "init"), "init in a repo with code");
      const proposed = t.sg(dir, "propose", "round-totals", "--json");
      t.ok(proposed, "propose");
      const [first] = t.json(proposed).change.reqRange;
      t.write(
        dir,
        "docs/specs/changes/round-totals/specs/round-totals/spec.md",
        `# Delta — round-totals\n\n## ADDED Requirements\n\n` +
          `### Requirement: ${first} — Totals are rounded to the cent\n\n` +
          `The system SHALL round every order total half-up to the cent.\n\n` +
          `#### Scenario: SCN-${first.slice(4)}a — A total of 10.005 EUR\n\n` +
          `- GIVEN an order totalling 10.005 EUR\n- WHEN the total is computed\n` +
          `- THEN the total is 10.01 EUR\n\n` +
          `<!-- specgate:trace kind=functional actor=Customer -->\n`
      );
      const status = t.json(t.sg(dir, "status", "--json"));
      t.expect(
        status.requirements.some((r) => r.id === first && r.change === "round-totals"),
        "status lists the open change's requirement",
        status
      );
      t.fails(t.sg(dir, "archive", "round-totals"), "archive before the requirement is delivered");
      t.write(
        dir,
        "test/totals.test.js",
        `// ${first} SCN-${first.slice(4)}a\nrequire("node:test");\n`
      );
      t.ok(t.sg(dir, "change", "approve", "round-totals"), "a person approves the change");
      t.ok(t.sg(dir, "apply"), "apply takes the next requirement through the gate");
      t.ok(t.sg(dir, "archive", "round-totals"), "archive once it is delivered");
      t.expect(
        /status=Implemented/.test(t.read(dir, "docs/specs/capabilities/round-totals/spec.md")),
        "archived as Implemented"
      );
      t.ok(t.sg(dir, "check"), "check after the loop");
    },
  },
  {
    name: "the installed binary reports its version and the four-verb help",
    covers: [],
    run(dir, t) {
      const v = t.sg(dir, "--version");
      t.ok(v, "--version");
      t.expect(v.stdout.includes(t.version), `--version should print ${t.version}`, v);
      const help = t.sg(dir, "--help");
      t.ok(help, "--help");
      for (const verb of ["init", "propose", "apply", "status", "archive", "check"]) {
        t.expect(new RegExp(`\\b${verb}\\b`).test(help.stdout), `--help should list ${verb}`, help);
      }
      t.expect(!/\breq\s{2,}/.test(help.stdout), "--help should not list req any more", help);
      t.ok(t.sg(dir, "--help", "--all"), "--help --all");
    },
  },
  {
    name: "brownfield Node: init adopts, then new → test → done, no req link",
    covers: ["init", "new", "done", "check", "validate", "status"],
    run(dir, t) {
      t.nodeRepo(dir);
      const init = t.sg(dir, "init");
      t.ok(init, "init in a repo with code");
      t.expect(/Existing code found/.test(t.out(init)), "init should say it adopted", init);
      t.expect(
        t.read(dir, "src/orders/index.js").includes("Math.round"),
        "adopt must not touch code"
      );
      t.expect(
        t.read(dir, "docs/specs/traceability.md").includes("specgate:derived"),
        "matrix generated"
      );
      t.ok(t.sg(dir, "check"), "check on a fresh adoption");

      const created = t.sg(dir, "new", "Totals are rounded to the cent", "--json");
      t.ok(created, "new");
      const req = t.json(created).requirement;
      t.expect(t.exists(dir, req.featureFile), "new should write the feature file");

      // Plain `done`, as the help teaches it: it used to say ✔ here and leave
      // the next `check` — the one in CI — to fail on the same requirement.
      // With no test it refuses first for that (ADR-0035); with one, for the
      // placeholders.
      t.fails(t.sg(dir, "done", req.id), "done before any test names it");
      t.write(
        dir,
        "test/totals.test.js",
        `// ${req.id} ${req.scenarioId}\nrequire("node:test");\n`
      );
      const premature = t.sg(dir, "done", req.id);
      t.fails(premature, "done on a scenario of placeholders");
      t.expect(
        /scenario_placeholder_step/.test(t.out(premature)),
        "the refusal names the placeholders",
        premature
      );

      t.fillScenario(dir, req.featureFile, [
        "an order totalling 10.005 EUR",
        "the total is computed",
        "the total is 10.01 EUR",
      ]);
      t.write(
        dir,
        "test/totals.test.js",
        `// ${req.id} ${req.scenarioId}\nrequire("node:test");\n`
      );
      fs.appendFileSync(
        path.join(dir, "src/orders/index.js"),
        `// ${req.id}: rounding to the cent\n`
      );

      t.ok(t.sg(dir, "done", req.id), "done once the scenario and a test that names it exist");
      t.expect(
        /\| test\/totals\.test\.js \| Implemented \|$/.test(t.matrixRow(dir, req.id)),
        "test derived"
      );
      t.expect(
        /`src\/orders\/index\.js`/.test(t.matrixRow(dir, req.id)),
        "code derived from its mention"
      );
      t.ok(t.sg(dir, "validate", ".", "--strict"), "validate --strict (what CI runs)");

      const status = t.sg(dir, "status", "--json");
      t.ok(status, "status --json");
      t.expect(
        t.json(status).counts.DONE >= 1,
        "status should count the delivered requirement",
        status
      );
    },
  },
  {
    name: "a stale generated matrix fails validate, and check repairs it",
    covers: ["validate", "check"],
    run(dir, t) {
      t.nodeRepo(dir);
      t.ok(t.sg(dir, "init"), "init");
      t.ok(t.sg(dir, "new", "Orders can be cancelled"), "new");
      t.write(dir, "test/cancel.test.js", "// REQ-002\n");
      const v = t.sg(dir, "validate", ".", "--json");
      t.fails(v, "validate on a stale matrix");
      t.expect(v.stdout.includes("matrix_stale"), "the code is matrix_stale", v);
      t.sg(dir, "check");
      t.ok(t.sg(dir, "validate", "."), "validate after check regenerated");
    },
  },
  {
    name: "the gate refuses a delivered requirement whose test file is gone",
    covers: ["req link", "check"],
    run(dir, t) {
      t.nodeRepo(dir);
      t.ok(t.sg(dir, "init"), "init");
      const req = t.json(t.sg(dir, "new", "Refunds are logged", "--json")).requirement;
      t.fillScenario(dir, req.featureFile, [
        "a paid order",
        "it is refunded",
        "the refund is logged",
      ]);
      t.writeTest(
        dir,
        "test/refund.test.js",
        `${req.id} ${req.id.replace("REQ", "SCN")}: the refund is logged`
      );
      t.ok(t.sg(dir, "done", req.id, "--strict"), "done --strict");
      // Pin the link explicitly, then delete the file: a rotted link.
      t.ok(t.sg(dir, "req", "link", req.id, "--test", "test/refund.test.js"), "req link");
      fs.rmSync(path.join(dir, "test/refund.test.js"));
      t.fails(
        t.sg(dir, "check", "--json"),
        "check with the delivered requirement's test file deleted"
      );
    },
  },
  {
    name: "check runs the project's tests, and fails when they fail",
    covers: ["check"],
    run(dir, t) {
      t.nodeRepo(dir);
      t.ok(t.sg(dir, "init"), "init");
      t.write(dir, "fail.js", "process.exit(3);\n");
      t.write(dir, "pass.js", "process.exit(0);\n");
      t.fails(t.sg(dir, "check", "--test-cmd", "node fail.js"), "check with a failing suite");
      t.ok(t.sg(dir, "check", "--test-cmd", "node pass.js"), "check with a passing suite");
      t.write(dir, "harness.config.yaml", 'test_cmd: "node fail.js"\n');
      t.fails(t.sg(dir, "check"), "check reading test_cmd from harness.config.yaml");
    },
  },
];
