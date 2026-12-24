"use strict";
/* eslint-disable no-control-regex -- what is tested is what the terminal is sent */

/**
 * REQ-992…994 — a command that takes time shows that it works: under its step,
 * how long it has run, how long is left by its last run, and what it is on.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
import { cli, runCli } from "../helpers/cli";
import { about, lastLine, plainLine, timeLine } from "../../scripts/lib/live-text";

const BIN = path.join(__dirname, "..", "..", "..", "bin", "specgate.js");

/**
 * Runs a command on a real terminal, 80 wide, and gives every byte it was sent.
 * `argv[1]`: the text at which Ctrl-C is pressed, once it is on the screen; empty for never.
 */
const PTY = `
import os, pty, sys, select, struct, fcntl, termios, json
stop = sys.argv[1].encode(); pid, fd = pty.fork()
if pid == 0:
    os.execvp(sys.argv[2], sys.argv[2:])
fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 40, 80, 0, 0))
out = b""; sent = False
while True:
    if stop and not sent and stop in out:
        os.write(fd, b"\\x03"); sent = True
    if select.select([fd], [], [], 0.1)[0]:
        try: data = os.read(fd, 65536)
        except OSError: break
        if not data: break
        out += data
_, status = os.waitpid(pid, 0)
code = os.waitstatus_to_exitcode(status)
print(json.dumps({"out": out.decode("utf8", "replace"), "code": code}))
`;
const python = process.platform === "win32" ? null : "python3";
const hasPty =
  python !== null &&
  spawnSync(python, ["-c", "import pty, os; os.waitstatus_to_exitcode"]).status === 0;
const onTerminal = { skip: hasPty ? false : "needs python3's pty" };

function terminal(dir: string, args: string[], env: Record<string, string> = {}, stop = "") {
  const clean: Record<string, string | undefined> = { ...process.env, TERM: "xterm-256color" };
  for (const k of ["CI", "NO_COLOR", "FORCE_COLOR", "SPECGATE_LIVE_NOTE"]) delete clean[k];
  const r = spawnSync(python, ["-c", PTY, stop, process.execPath, BIN, ...args], {
    cwd: dir,
    encoding: "utf8",
    env: { ...clean, ...env },
  });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout) as { out: string; code: number };
}

/** What is left on the screen once every byte is drawn. */
function screen(out: string): string[] {
  const rows: string[][] = [[]];
  let y = 0;
  let x = 0;
  const re = /\x1b\[([\d;?]*)([A-Za-z])|\x1b.|[\s\S]/gu;
  for (const m of out.matchAll(re)) {
    const n = Number(m[1]) || 1;
    if (m[2] === "A") y = Math.max(0, y - n);
    else if (m[2] === "J") {
      rows.length = y + 1;
      rows[y].length = Math.min(rows[y].length, x);
    } else if (m[2] === "K") rows[y] = [];
    else if (m[0].startsWith("\x1b")) continue;
    else if (m[0] === "\r") x = 0;
    else if (m[0] === "\n") {
      y += 1;
      while (rows.length <= y) rows.push([]);
    } else {
      while (rows[y].length < x) rows[y].push(" ");
      rows[y][x] = m[0];
      x += 1;
    }
  }
  return rows.map((r) => r.join("").trimEnd());
}

/** Times are the machine's: the same text without them. */
const untimed = (lines: string[]) => lines.map((l) => l.replace(/ \([\d.]+ ?m?s\)/, ""));

function project(t: any, tests: string) {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-live-test-"));
  t.after(() => fs.rmSync(parent, { recursive: true, force: true }));
  const r = cli("init", "--yes", "--out", parent, "--no-sample-req");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const dir = path.join(parent, "my-spec-driven-app");
  if (!fs.existsSync(path.join(dir, ".git"))) spawnSync("git", ["init", "-q"], { cwd: dir });
  fs.mkdirSync(path.join(dir, "features/core"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "features/core/health.feature"),
    "Feature: Health\n\n  Scenario: SCN-001 the service reports healthy\n    Given the service is running\n    When health is requested\n    Then it reports healthy\n"
  );
  fs.appendFileSync(
    path.join(dir, "docs/specs/traceability.md"),
    "\n| REQ-001 | SCN-001 | `features/core/health.feature` | UC-001 Health | - | - | - | - | - | Draft |\n"
  );
  fs.writeFileSync(path.join(dir, "slow.js"), tests);
  assert.equal(cli("config", "set", "test_cmd", "node slow.js", "--project-dir", dir).status, 0);
  return dir;
}

const SLOW = `console.log("PASS src/orders/cancel.spec.ts"); setTimeout(() => {}, 2500);`;

test(
  "REQ-992 SCN-992a: the time grows while the tests run, and only their result stays",
  onTerminal,
  (t: any) => {
    const dir = project(t, SLOW);
    const { out, code } = terminal(dir, ["check"]);
    assert.equal(code, 0, out);
    assert.match(out, /\x1b\[2m1s\x1b/);
    assert.match(out, /\x1b\[2m2s\x1b/);
    const left = screen(out);
    assert.ok(!left.some((l) => /cancel\.spec|^\s+\d+s$/.test(l)), left.join("\n"));
    assert.equal(left.filter((l) => l.includes("Tests ")).length, 1);
    assert.match(
      left.find((l) => l.includes("Tests "))!,
      /✔.*Tests.*node slow\.js \(\d/
    );
  }
);

test(
  "REQ-992 SCN-992b: an agent that works shows its last words, and what it said stays",
  onTerminal,
  (t: any) => {
    const dir = project(t, SLOW);
    const agent = path.join(dir, "agent.js");
    fs.writeFileSync(
      agent,
      `console.log("Reading the brief"); setTimeout(() => console.log("Writing the draft"), 1500); setTimeout(() => {}, 2600);`
    );
    fs.writeFileSync(path.join(dir, "note.md"), "# Orders\\n\\nCancel an order.\\n");
    const { out } = terminal(dir, ["explore", "orders", "--agent", `node ${agent}`]);
    assert.match(out, /◌ {2}The agent works/);
    assert.match(out, /\x1b\[2mWriting the draft\x1b/);
    const left = screen(out);
    assert.ok(!left.some((l) => l.includes("The agent works")), left.join("\n"));
    assert.ok(left.includes("Reading the brief") && left.includes("Writing the draft"));
  }
);

test(
  "REQ-992 SCN-992c: in CI, off a terminal and without colour nothing is drawn",
  onTerminal,
  (t: any) => {
    const dir = project(t, `setTimeout(() => {}, 1500);`);
    for (const env of [{ CI: "true" }, { NO_COLOR: "1" }, { TERM: "dumb" }] as Record<
      string,
      string
    >[]) {
      const { out } = terminal(dir, ["check", "--no-cache"], env);
      assert.match(out, /Tests .*node slow\.js/);
      assert.ok(!/\x1b\[\d*[AJ]/.test(out), `${JSON.stringify(env)}: ${JSON.stringify(out)}`);
    }
    const piped = runCli(["check", "--no-cache"], { cwd: dir });
    assert.ok(!piped.stdout.includes("\x1b"), piped.stdout);
  }
);

test("REQ-992 SCN-992d: a quick command draws nothing", onTerminal, (t: any) => {
  const dir = project(t, SLOW);
  const { out } = terminal(dir, ["config", "list"]);
  assert.ok(!/\x1b\[\d*[AJ]/.test(out), JSON.stringify(out));
});

test(
  "REQ-992 SCN-992e: Ctrl-C erases the lines and leaves nothing running",
  onTerminal,
  (t: any) => {
    const dir = project(
      t,
      `require("fs").writeFileSync("pid", String(process.pid)); console.log("PASS one"); setTimeout(() => {}, 60000);`
    );
    const { out } = terminal(dir, ["check"], {}, "PASS one");
    assert.match(out, /PASS one/);
    assert.ok(!screen(out).some((l) => /PASS one|^\s+\d+s$/.test(l)), screen(out).join("\n"));
    assert.ok(!out.includes("\x1b[?25l"), "the cursor is never hidden");
    const pid = Number(fs.readFileSync(path.join(dir, "pid"), "utf8"));
    // Ended, and given the moment the system takes to say so on a busy machine.
    const gone = () => {
      try {
        process.kill(pid, 0);
        return false;
      } catch {
        return true;
      }
    };
    for (let i = 0; i < 50 && !gone(); i += 1)
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    assert.ok(gone(), `process ${pid} is still running`);
  }
);

test(
  "REQ-992: the screen a command leaves is the one it leaves without the lines",
  onTerminal,
  (t: any) => {
    const dir = project(t, `console.log("one"); setTimeout(() => process.exit(1), 1500);`);
    const live = terminal(dir, ["check"]);
    const still = terminal(dir, ["check"], { CI: "1" });
    assert.equal(live.code, 1);
    assert.equal(still.code, 1);
    assert.match(live.out, /\x1b\[2mone\x1b/, "the lines were drawn");
    assert.deepEqual(untimed(screen(live.out)), untimed(screen(still.out)));
  }
);

test(
  "REQ-993 SCN-993a: the first run says no time left; the next says it",
  onTerminal,
  (t: any) => {
    const dir = project(t, SLOW);
    const first = terminal(dir, ["check"]).out;
    assert.ok(!/left|last time/.test(first), first);
    const second = terminal(dir, ["check", "--no-cache"]).out;
    assert.match(second, /█+░+ {2}1s · ~\ds left/);
    const git = spawnSync("git", ["status", "--porcelain"], { cwd: dir, encoding: "utf8" }).stdout;
    assert.ok(!git.includes("durations"), git);
  }
);

test("REQ-993 SCN-993b: a third of the way through three minutes", () => {
  assert.equal(timeLine(60_000, 180_000, false), "██████░░░░░░░░░░░░░░  1m 00s · ~2m left");
  assert.equal(timeLine(60_000, 180_000, true), "######--------------  1m 00s · ~2m left");
  assert.equal(about(45_400), "45s");
  assert.equal(about(3_900_000), "1h 05m");
});

test("REQ-993 SCN-993c: slower than the last run", () => {
  assert.equal(timeLine(240_000, 180_000, false), "4m 00s · longer than last time (3m)");
});

test("REQ-994 SCN-994a: the last line the runner printed", onTerminal, (t: any) => {
  assert.equal(
    lastLine("a\nPASS src/orders/cancel.spec.ts\n\n", 74),
    "PASS src/orders/cancel.spec.ts"
  );
  const dir = project(t, SLOW);
  assert.match(terminal(dir, ["check"]).out, /\x1b\[2mPASS src\/orders\/cancel\.spec\.ts\x1b/);
});

test("REQ-994 SCN-994b: a line that would break the screen is cut and cleaned", () => {
  const line = `\x1b[31m${"x".repeat(400)}\x1b[2A\x1b]0;title\x07`;
  assert.equal(plainLine(line, 74), "x".repeat(74));
  assert.equal(plainLine("世界世界", 5), "世界");
  assert.equal(lastLine("10%\r55%\r", 74), "55%");
});

test("REQ-994: a step that goes over the project's files names the one it is on", (t: any) => {
  const dir = project(t, SLOW);
  const note = path.join(dir, "..", "note");
  const plain = runCli(["validate", ".", "--strict"], { cwd: dir });
  const shown = runCli(["validate", ".", "--strict"], {
    cwd: dir,
    env: { ...process.env, SPECGATE_LIVE_NOTE: note },
  });
  assert.equal(shown.stdout, plain.stdout);
  assert.ok(fs.existsSync(path.join(dir, fs.readFileSync(note, "utf8"))));
});

test(
  "REQ-992: tests that pass and print more than a megabyte pass, with the lines and without",
  onTerminal,
  (t: any) => {
    const dir = project(
      t,
      `for (let i = 0; i < 30000; i++) console.log("x".repeat(60)); setTimeout(() => {}, 1300);`
    );
    assert.equal(runCli(["check", "--no-cache"], { cwd: dir }).status, 0);
    assert.equal(terminal(dir, ["check", "--no-cache"]).code, 0);
  }
);
