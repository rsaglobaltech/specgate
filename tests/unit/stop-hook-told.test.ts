/**
 * no-silent-failures REQ-860 (#590): the Stop hook blocks a red gate once per
 * message of the person's; the second stop is let through, and the person is
 * told, not only a log.
 */
import { test } from "node:test";
import * as assert from "node:assert/strict";

const { decide, hookOutput } = require("../../scripts/plugin/gate-hook");

const RED = () => ({
  ok: false,
  diagnostics: [{ code: "strict_tdd_1", message: "no test", fix: "write it" }],
});
const GREEN = () => ({ ok: true, diagnostics: [] });

test("REQ-860 SCN-860a: the first stop on a red gate is refused, and the agent is told why", () => {
  const out = hookOutput(decide({ cwd: "/p", prompt_id: "a" }, RED, () => false));
  assert.equal(out.code, 2);
  assert.match(out.stderr, /strict_tdd_1/);
  assert.equal(out.stdout, "");
});

test("REQ-860 SCN-860b: the second stop on a red gate ends the session, and the person is shown the findings", () => {
  const out = hookOutput(decide({ cwd: "/p", prompt_id: "a" }, RED, () => true));
  assert.equal(out.code, 0);
  const shown = JSON.parse(out.stdout);
  assert.match(shown.systemMessage, /still red/);
  assert.match(shown.systemMessage, /not finished/);
  assert.match(shown.systemMessage, /strict_tdd_1/);
  assert.match(shown.systemMessage, /fix: write it/);
});

test("REQ-860: a green gate says nothing", () => {
  const out = hookOutput(decide({ cwd: "/p", prompt_id: "a" }, GREEN, () => false));
  assert.deepEqual(out, { code: 0, stdout: "", stderr: "" });
});
