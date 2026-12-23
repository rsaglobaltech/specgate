import * as fs from "node:fs";
import * as path from "node:path";

/**
 * Does the project depend on something that runs feature files
 * (honest-delivery REQ-979, REQ-663)? Read from its build files, a module's
 * too: a Maven build names Cucumber in the module that uses it. A `bdd_cmd`
 * over a project with no such runner runs its ordinary tests, whatever tags
 * it is given.
 */
const RUNNER = /cucumber|behave|pytest-bdd|godog|specflow|reqnroll|playwright-bdd/i;
const BUILD_FILES = [
  "package.json",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "libs.versions.toml",
  "pyproject.toml",
  "requirements.txt",
  "go.mod",
];
const SKIP = new Set(["node_modules", "dist", "build", "target", "out", "coverage", "vendor"]);
/** The root, a module, and a module inside one. */
const DEPTH = 3;

export function projectHasGherkinRunner(
  projectDir: string,
  buildFiles: readonly string[] = BUILD_FILES
): boolean {
  const look = (dir: string, depth: number): boolean => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return false;
    }
    const named = entries.some((e) => {
      if (!e.isFile() || !(buildFiles.includes(e.name) || isProjectFile(e.name, buildFiles)))
        return false;
      try {
        return RUNNER.test(fs.readFileSync(path.join(dir, e.name), "utf8"));
      } catch {
        return false;
      }
    });
    if (named) return true;
    return (
      depth > 0 &&
      entries.some(
        (e) =>
          e.isDirectory() &&
          !SKIP.has(e.name) &&
          (!e.name.startsWith(".") || e.name === ".mvn") &&
          look(path.join(dir, e.name), depth - 1)
      )
    );
  };
  // Step definitions at the root: a runner installed outside the project runs them.
  if (
    buildFiles === BUILD_FILES &&
    fs.existsSync(path.join(projectDir, "features", "step_definitions"))
  )
    return true;
  return look(projectDir, DEPTH);
}

/** A .NET project file, whatever its name. */
const isProjectFile = (name: string, wanted: readonly string[]) =>
  wanted === BUILD_FILES && /\.(csproj|fsproj)$/.test(name);
