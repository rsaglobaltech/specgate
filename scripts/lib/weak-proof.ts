import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { contractOf, isContractFile } from "../../packages/core/src/domain/ContractChange";
import {
  assertionCount,
  readsTestRunner,
  TEST_RUNNER_VARIABLES,
  testCount,
} from "../../packages/core/src/domain/WeakProof";
import { isTestFile } from "../../packages/core/src/infrastructure/DerivedMatrixSources";
import { needsTest } from "../plugin/project-state";
import { filesAt } from "./controls";
import { warning, type Diagnostic } from "./diagnostics";

/**
 * weak-proof REQ-1009, REQ-1010: what a branch adds that a green suite does not
 * show. Only said: a person decides if it is right.
 */
export function weakProof(projectDir: string, base: string): Diagnostic[] {
  const git = (...args: string[]) =>
    spawnSync("git", args, { cwd: projectDir, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
      .stdout || "";
  const at = git("merge-base", "HEAD", base).trim();
  if (!at) return [];
  const prefix = git("rev-parse", "--show-prefix").trim();
  const now = (file: string) => {
    try {
      return fs.readFileSync(path.join(projectDir, file), "utf8");
    } catch {
      return "";
    }
  };
  const before = (files: string[]) =>
    new Map([...filesAt(projectDir, at, prefix, files)].map(([f, b]) => [f, b.toString("utf8")]));

  return [...checkLess(), ...knowTheirTests()];

  function checkLess(): Diagnostic[] {
    const moved: Array<{ was: string; is: string }> = [];
    const parts = git("diff", "--name-status", "-M", "--diff-filter=MR", "--relative", "-z", at)
      .split("\0")
      .filter(Boolean);
    for (let i = 0; i < parts.length;) {
      const renamed = parts[i].startsWith("R");
      moved.push({ was: parts[i + 1], is: parts[i + (renamed ? 2 : 1)] });
      i += renamed ? 3 : 2;
    }
    const tests = moved.filter((f) => isTestFile(f.was));
    if (tests.length === 0) return [];
    const old = before(tests.map((f) => f.was));
    const less = tests.flatMap(({ was, is }) => {
      const [a, b] = [old.get(was) ?? "", now(is)];
      const named = [...new Set(a.match(/\bREQ-\d+\b/g))];
      if (named.length === 0) return [];
      const [had, has] = [assertionCount(a, was), assertionCount(b, is)];
      return has < had && testCount(b, is) >= testCount(a, was) ? [{ is, named, had, has }] : [];
    });
    if (less.length === 0) return [];
    const contract = contractOf(
      before(git("ls-tree", "-r", "-z", "--name-only", at).split("\0").filter(isContractFile))
    );
    return less.flatMap(({ is, named, had, has }) => {
      const delivered = named.filter((id) => contract.get(id)?.delivered);
      if (delivered.length === 0) return [];
      return [
        warning(
          "old_tests_check_less",
          `${is} had ${had} assertions and has ${has}, with no test less, against ${base}: it tests ${delivered.join(", ")}, delivered before.`,
          {
            target: is,
            file: is,
            fix: "Put the assertions back, or tell whoever reviews the branch why they are not needed.",
          }
        ),
      ];
    });
  }

  function knowTheirTests(): Diagnostic[] {
    const names = TEST_RUNNER_VARIABLES.flatMap((v) => ["-e", v]);
    const files = git("grep", "-l", "-z", "-I", "-w", "-F", "--untracked", ...names, "--", ".")
      .split("\0")
      .filter((f) => f && needsTest(f) && !isTestFile(f) && !isConfiguration(f));
    const old = before(files);
    return files.flatMap((file) => {
      const had = new Set((old.get(file) ?? "").split(/\r?\n/).map((l) => l.trim()));
      return now(file)
        .split(/\r?\n/)
        .flatMap((line, i) => {
          const variable = readsTestRunner(line);
          if (!variable || had.has(line.trim())) return [];
          return [
            warning(
              "code_knows_its_tests",
              `${file}:${i + 1} reads ${variable}, which a test runner sets: the code can behave otherwise when nobody tests it.`,
              {
                target: file,
                file,
                line: i + 1,
                fix: "Make the code behave the same under test, or tell whoever reviews the branch why it asks.",
              }
            ),
          ];
        });
    });
  }
}

/** A file that sets up a tool, not the product: `vite.config.ts`, `jest.setup.js`. */
const isConfiguration = (file: string) =>
  /(\.|^)(config|conf|setup|conftest)\.\w+$/.test(path.posix.basename(file));
