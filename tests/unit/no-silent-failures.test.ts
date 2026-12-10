/**
 * no-silent-failures REQ-859 (#590): an answer from `agent ask` that cannot be
 * read is asked for once more, then said — never turned into nothing.
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import { removeProject } from "../helpers/project";
import { agentProject } from "../helpers/fake-agent";
import * as api from "../../scripts/api";

const REQUEST = "allow cancelling up to 24 h before shipping";

test("REQ-859 SCN-859a: an unreadable answer is asked for once more, with why it could not be read", async () => {
  const p = agentProject("badjson");
  try {
    const asked: any = await api.agentAsk(p.dir, REQUEST);
    assert.equal(p.runs(), 2, "the agent was asked once more");
    const again = p.prompt("badjson");
    assert.match(again, /\.specgate-ask\.json could not be read/);
    assert.match(again, /JSON/);
    assert.match(again, /change no other file/i);
    const file = asked.plan.files.find((f: any) => f.path === "spec.md");
    assert.equal(file.why, "Mended answer.");
    assert.ok(!(asked.status || []).some((d: any) => d.code === "ask_answer_unreadable"));
  } finally {
    removeProject(p.dir);
  }
});

test("REQ-859 SCN-859b: an answer still unreadable is said, with the file, the error and a fix", async () => {
  const p = agentProject("badjson-always");
  try {
    const asked: any = await api.agentAsk(p.dir, REQUEST);
    assert.equal(p.runs(), 2, "asked once more, and no more");
    const d = (asked.status || []).find((x: any) => x.code === "ask_answer_unreadable");
    assert.ok(d, JSON.stringify(asked.status));
    assert.equal(d.severity, "warning");
    assert.equal(d.target, ".specgate-ask.json");
    assert.match(d.message, /JSON/);
    assert.ok(d.fix);
    assert.equal(asked.plan.files.length, 1, "the plan still carries what the agent changed");
  } finally {
    removeProject(p.dir);
  }
});

test("REQ-859: an agent that changes nothing and writes no answer is not asked again", async () => {
  const p = agentProject("noop");
  try {
    await api.agentAsk(p.dir, REQUEST);
    assert.equal(p.runs(), 1);
  } finally {
    removeProject(p.dir);
  }
});
