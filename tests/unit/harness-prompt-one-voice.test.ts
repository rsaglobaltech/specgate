/**
 * harness-prompt-one-voice REQ-853 (#584): the harness prompt quotes the
 * project's rules from AGENTS.md without the interactive workflow that its
 * Definition of done forbids, says which voice wins, and names one test command.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { buildPrompt } from "../../scripts/harness/prompt";

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0]!.replace(/[\\/]dist$/, "")
);
/** The exam's project: an AGENTS.md as `specgate init` writes it, and REQ-002. */
const FIXTURE = path.join(ROOT_DIR, "compat", "tasks", "deliver", "fixture");

const req = {
  requirement: "REQ-002",
  scenario_id: "SCN-002a",
  feature_file: "features/fees/REQ-002.feature",
  status: "Draft",
  category: "NEEDS_EVERYTHING",
};

function project(edit?: (agentsMd: string) => string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "one-voice-"));
  fs.cpSync(FIXTURE, dir, { recursive: true });
  if (edit) {
    const file = path.join(dir, "AGENTS.md");
    fs.writeFileSync(file, edit(fs.readFileSync(file, "utf8")));
  }
  return dir;
}

/** The prompt's quoted rules: from their heading to the next section of the prompt's own. */
function rulesOf(prompt: string): string {
  const start = prompt.indexOf("## Project rules (AGENTS.md");
  assert.ok(start >= 0, "the prompt quotes AGENTS.md");
  const end = prompt.indexOf("## Definition of done", start);
  return prompt.slice(start, end < 0 ? undefined : end);
}

test("REQ-853 SCN-853a: the interactive workflow left out, Never and project rules kept", () => {
  const dir = project();
  try {
    const prompt = buildPrompt(req, dir, { testCmd: "npm test --silent" });
    assert.doesNotMatch(prompt, /`specgate status` — what is left/);
    assert.doesNotMatch(prompt, /`specgate apply REQ-007`/);
    assert.doesNotMatch(prompt, /`specgate archive <change-id>`/);
    assert.doesNotMatch(prompt, /start every commit message with the ticket key/);
    const rules = rulesOf(prompt);
    assert.match(rules, /## Never/);
    assert.match(rules, /Edit `spec\.md`, `features\/`, `docs\/specs\/` or this file/);
    assert.match(rules, /Never delete or weaken an existing test/);
    assert.match(rules, /Stack: Node\.js/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("REQ-853 SCN-853b: the team's own section after Specgate's block is kept as written", () => {
  const dir = project(
    (md) => `${md.trimEnd()}\n\n## Our conventions\n\n- Money is in cents, never floats.\n`
  );
  try {
    const rules = rulesOf(buildPrompt(req, dir, { testCmd: "npm test --silent" }));
    assert.match(rules, /## Our conventions\n\n- Money is in cents, never floats\./);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("REQ-853 SCN-853c: before the quoted rules, the prompt says which voice wins", () => {
  const dir = project();
  try {
    const rules = rulesOf(buildPrompt(req, dir, { testCmd: "npm test --silent" }));
    const statement = rules.indexOf("the harness runs it in this run");
    assert.ok(statement > 0, rules);
    assert.ok(statement < rules.indexOf("## Never"), "the statement comes before the rules");
    assert.match(rules, /the Definition of done below says what is yours/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("REQ-853 SCN-853d: one test command — the gate's", () => {
  const dir = project();
  try {
    assert.match(
      fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8"),
      /The test command is `echo 'configure your test command'`/
    );
    const prompt = buildPrompt(req, dir, { testCmd: "npm test --silent" });
    assert.doesNotMatch(prompt, /echo 'configure your test command'/);
    assert.match(rulesOf(prompt), /The test command is `npm test --silent`\./);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("REQ-853 SCN-853e: an AGENTS.md written by hand is quoted whole, after the statement", () => {
  const hand =
    "# Our agents\n\n## Work\n\n1. Run `make check` before you stop.\n\n## Never\n\n- Touch `vendor/`.\n";
  const dir = project(() => hand);
  try {
    const rules = rulesOf(buildPrompt(req, dir, { testCmd: "npm test --silent" }));
    assert.match(rules, /the harness runs it in this run/);
    assert.ok(rules.includes(hand.trimEnd()), rules);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
