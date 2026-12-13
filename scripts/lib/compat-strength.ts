/**
 * test-strength-exam REQ-962: how strong the tests an agent left are. The task's
 * right version of the code must pass them; each wrong version must fail them.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";

export interface Strength {
  /** The tests passed the right version: they test the requirement, not the agent's own code. */
  reference: boolean;
  /** Wrong versions the tests failed, and how many there are. */
  killed: number;
  total: number;
  /** The wrong versions the tests let pass, by name, sorted. */
  survivors: string[];
}

/** The project's tests, with `node --test`, as the exam runs them: pass or not. */
function testsPass(dir: string): boolean {
  const r = spawnSync(process.execPath, ["--test"], {
    cwd: dir,
    encoding: "utf8",
    timeout: 120_000,
    env: { ...process.env, NODE_TEST_CONTEXT: undefined },
  });
  return r.status === 0;
}

/**
 * Puts `hidden/reference.js`, then each `hidden/wrong/*.js`, in place of `code`
 * and runs the tests; the agent's file is put back, or removed when there was none.
 */
export function testStrength(dir: string, hidden: string, code: string): Strength {
  const file = path.join(dir, code);
  const agents = fs.existsSync(file) ? fs.readFileSync(file) : null;
  const wrongDir = path.join(hidden, "wrong");
  const wrong = fs.existsSync(wrongDir)
    ? fs
        .readdirSync(wrongDir)
        .filter((f) => f.endsWith(".js"))
        .sort()
    : [];
  const swap = (from: string) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.copyFileSync(from, file);
  };
  // A mutation tool's leftover copies of the project hold tests of their own.
  fs.rmSync(path.join(dir, ".stryker-tmp"), { recursive: true, force: true });
  try {
    swap(path.join(hidden, "reference.js"));
    const reference = testsPass(dir);
    const survivors: string[] = [];
    for (const w of wrong) {
      swap(path.join(wrongDir, w));
      if (testsPass(dir)) survivors.push(w.replace(/\.js$/, ""));
    }
    return { reference, killed: wrong.length - survivors.length, total: wrong.length, survivors };
  } finally {
    if (agents) fs.writeFileSync(file, agents);
    else fs.rmSync(file, { force: true });
  }
}
