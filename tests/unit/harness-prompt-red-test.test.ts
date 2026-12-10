/**
 * harness-prompt-red-test REQ-855 (#594): the harness prompt says the gate runs
 * the whole suite and that an older red test is repaired in its code, instead of
 * an unconditional "do not touch unrelated files" the gate contradicts.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { buildPrompt } from "../../scripts/harness/prompt";

const req = {
  requirement: "REQ-002",
  scenario_id: "SCN-002a",
  feature_file: "features/fees/REQ-002.feature",
  status: "Draft",
  category: "NEEDS_EVERYTHING",
};

function prompt(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "red-test-"));
  try {
    return buildPrompt(req, dir, { testCmd: "npm test --silent" });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("REQ-855 SCN-855a: the gate's whole suite and the old red test, stated", () => {
  const p = prompt();
  assert.match(p, /the gate runs the whole test suite/);
  assert.match(
    p,
    /a test of a requirement delivered before that is red is repaired in that requirement's code, within this attempt/
  );
  assert.match(p, /never by changing that test or the specification/);
});

test("REQ-855 SCN-855b: the scope kept otherwise, without the unconditional rule", () => {
  const p = prompt();
  assert.match(p, /Keep to the files this requirement needs, with one exception/);
  assert.doesNotMatch(p, /Do not touch unrelated files\./);
});
