/**
 * verify-on-openspec REQ-1019: the tests of what was delivered before, with
 * their old data and helpers, on the code of the branch.
 *
 * They run in a copy: the person's files are never touched. A branch that
 * changed nothing of the tests runs nothing here.
 */
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { besideTests, cannotLoad, reaching } from "../../packages/core/src/domain/OldTests";
import { gateTestCommand } from "../../packages/core/src/domain/DoneVerification";
import { testCount } from "../../packages/core/src/domain/WeakProof";
import {
  isTestByName,
  isTestFile,
} from "../../packages/core/src/infrastructure/DerivedMatrixSources";
import { projectFiles } from "./affected";
import { filesAt } from "./controls";
import { error, warning, type Diagnostic } from "./diagnostics";
import { forShell } from "./shell-command";
import { quoteArg } from "./escape";

export const OLD_TEST_CODE = "old_test_bent";
export const NOT_TRIED_CODE = "old_test_not_tried";

export interface OldTestScope {
  /** The requirements delivered at the base that a test's text names. */
  delivered(source: string): string[];
  /** Whether it names one that a change agreed on the branch modifies. */
  agreed(source: string): boolean;
}

/** Folders of dependencies: linked into the copy, not copied. */
const DEPENDENCIES = new Set(["node_modules", ".venv", "venv", "vendor"]);

const isText = (rel: string) =>
  !/\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|jar|class|woff2?)$/i.test(rel);

/** A file a runner runs, not a helper beside it. */
const isTest = (rel: string, text: string) => isTestByName(rel) || testCount(text, rel) > 0;

/** Whether the code, not its tests, still has a name. */
export function nameInCode(dir: string, files: Iterable<string>): (name: string) => boolean {
  const code = [...files].filter((f) => !isTestFile(f) && !besideTests(f) && isText(f));
  return (name) => {
    const word = new RegExp(`(?<![\\w$])${name.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}(?![\\w$])`);
    return code.some((f) => {
      try {
        const at = path.join(dir, f);
        return fs.statSync(at).size < 1_000_000 && word.test(fs.readFileSync(at, "utf8"));
      } catch {
        return false;
      }
    });
  };
}

/** `at` is the commit where the branch left its base; `testCmd` runs the suite. */
export function oldTestFindings(
  projectDir: string,
  at: string,
  testCmd: string,
  scope: OldTestScope
): Diagnostic[] {
  const git = (...args: string[]) =>
    spawnSync("git", args, { cwd: projectDir, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
      .stdout || "";
  const list = (...args: string[]) =>
    git(...args)
      .split("\0")
      .filter(Boolean);
  const prefix = git("rev-parse", "--show-prefix").trim();
  const differs = list(
    "diff",
    "--name-only",
    "--no-renames",
    "--diff-filter=MDT",
    "--relative",
    "-z",
    at
  );
  const ofTests = (f: string) => isTestFile(f) || besideTests(f);
  const changed = differs.filter(ofTests);
  if (changed.length === 0) return [];

  const atBase = list("ls-tree", "-r", "-z", "--name-only", at);
  const old = filesAt(projectDir, at, prefix, atBase.filter(ofTests));
  const texts = new Map(
    [...old].filter(([f]) => isTestFile(f)).map(([f, bytes]) => [f, bytes.toString("utf8")])
  );
  const reached = reaching(changed, texts);
  const tests = [...texts].flatMap(([file, text]) => {
    if (!reached.has(file) || !isTest(file, text) || scope.agreed(text)) return [];
    const requirements = scope.delivered(text);
    return requirements.length > 0 ? [{ file, requirements }] : [];
  });
  const now = tests.length > 0 ? projectFiles(projectDir) : null;
  if (!now) return [];

  const copy = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-old-tests-"));
  const remove = () =>
    fs.rmSync(copy, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  // A command that leaves through process.exit() skips `finally`.
  process.once("exit", remove);
  try {
    copyProject(projectDir, copy, now, list);
    // Every file of the tests as it was; none that the branch added, and no
    // test but the ones asked: another may have changed for a good reason.
    for (const f of now)
      if (ofTests(f) && isTest(f, readText(path.join(copy, f))))
        fs.rmSync(path.join(copy, f), { force: true });
    const asked = new Set(tests.map((t) => t.file));
    for (const [f, bytes] of old)
      if (asked.has(f) || !texts.has(f) || !isTest(f, texts.get(f)!))
        put(path.join(copy, f), bytes);

    const run = (some: typeof tests): string | null => {
      const files = some.map((t) => quoteArg(t.file)).join(" ");
      const ids = testCmd.includes("{req}")
        ? [...new Set(some.flatMap((t) => t.requirements))]
        : [""];
      for (const id of ids) {
        const r = spawnSync(forShell(gateTestCommand(testCmd, id, files)), {
          cwd: copy,
          shell: true,
          encoding: "utf8",
          maxBuffer: 256 * 1024 * 1024,
          windowsHide: true,
        });
        if (r.status !== 0) return `${r.stdout || ""}${r.stderr || ""}${r.error?.message || ""}`;
      }
      return null;
    };
    /** Each test that does not pass, asked alone: one may only have moved, and another be bent. */
    const failing = (some: typeof tests) => {
      const all = run(some);
      if (all === null) return [];
      if (some.length === 1) return [{ test: some[0], output: all }];
      const alone = some.flatMap((test) => {
        for (const t of some) fs.rmSync(path.join(copy, t.file), { force: true });
        put(path.join(copy, test.file), old.get(test.file)!);
        const output = run([test]);
        return output === null ? [] : [{ test, output }];
      });
      for (const t of some) put(path.join(copy, t.file), old.get(t.file)!);
      return alone.length > 0 ? alone : [{ test: some[0], output: all }];
    };

    const red = failing(tests);
    if (red.length === 0) return [];
    const inCode = nameInCode(copy, now);
    const moved = red.filter((r) => cannotLoad(r.output, inCode));
    const broken = red.filter((r) => !moved.includes(r));
    // What did not pass on the old code either says nothing of the new one.
    let before = new Set<string>();
    if (broken.length > 0) {
      const code = differs.filter((f) => !ofTests(f));
      for (const [f, bytes] of filesAt(projectDir, at, prefix, code))
        put(path.join(copy, f), bytes);
      for (const t of tests)
        if (!broken.some((b) => b.test === t)) fs.rmSync(path.join(copy, t.file), { force: true });
      before = new Set(failing(broken.map((b) => b.test)).map((b) => b.test.file));
    }
    const named = (t: (typeof tests)[number]) => `${t.file} (${t.requirements.join(", ")})`;
    return red.map(({ test, output }) => {
      const extra = { target: test.file, file: test.file };
      if (moved.some((m) => m.test === test))
        return notTried(named(test), "it cannot load on the new code", extra);
      if (before.has(test.file))
        return notTried(
          named(test),
          "in a copy of the project it did not pass on the old code either",
          extra
        );
      return error(
        OLD_TEST_CODE,
        `${named(test)} tests what was delivered before, and it or its data changed on this branch. As it was, it passed on the old code and fails on the new one:\n${lastLines(output)}`,
        {
          ...extra,
          fix: "Repair the code so the test passes as it was, and put the test back. If the requirement itself must change, propose a change that modifies it and have a person approve it.",
        }
      );
    });
  } finally {
    remove();
    process.removeListener("exit", remove);
  }
}

const notTried = (named: string, why: string, extra: { target: string; file: string }) =>
  warning(
    NOT_TRIED_CODE,
    `${named} tests what was delivered before and changed on this branch, and could not be tried as it was: ${why}.`,
    { ...extra, fix: "Whoever reviews the branch compares the test with the one of the base." }
  );

const lastLines = (output: string) => output.trim().split(/\r?\n/).slice(-30).join("\n");

function readText(file: string): string {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

function put(file: string, bytes: Buffer): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const script = bytes.subarray(0, 2).toString("latin1") === "#!";
  fs.writeFileSync(file, bytes, script ? { mode: 0o755 } : {});
}

/** What git keeps is copied; the dependencies, which it does not, are linked. */
function copyProject(
  projectDir: string,
  copy: string,
  files: ReadonlySet<string>,
  list: (...args: string[]) => string[]
): void {
  const links = new Set<string>();
  const dependency = (rel: string) => {
    const parts = rel.split("/");
    const i = parts.findIndex((p) => DEPENDENCIES.has(p));
    return i < 0 ? null : parts.slice(0, i + 1).join("/");
  };
  const tracked = new Set(list("ls-files", "-z"));
  for (const f of list("ls-files", "-z", "--others", "--directory")) {
    const at = dependency(f.replace(/\/$/, ""));
    if (at) links.add(at);
  }
  for (const f of files) {
    const from = path.join(projectDir, f);
    if (!tracked.has(f) && dependency(f)) continue;
    const stat = fs.lstatSync(from, { throwIfNoEntry: false });
    // Another repository inside this one is a folder for git.
    if (!stat || stat.isDirectory()) continue;
    const to = path.join(copy, f);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (stat.isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(from), to);
    else fs.copyFileSync(from, to, fs.constants.COPYFILE_FICLONE);
  }
  for (const at of links) {
    const to = path.join(copy, at);
    if (fs.existsSync(to)) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.symlinkSync(path.join(projectDir, at), to, "junction");
  }
}
