import * as fs from "node:fs";
import * as path from "node:path";
import { projectFiles } from "./affected";

/** The language of a source file, by its extension (REQ-1024, REQ-1025). */
const LANGUAGES: Record<string, string[]> = {
  Java: [".java"],
  Kotlin: [".kt"],
  Scala: [".scala"],
  Groovy: [".groovy"],
  TypeScript: [".ts", ".tsx", ".mts", ".cts"],
  JavaScript: [".js", ".jsx", ".mjs", ".cjs", ".vue", ".svelte"],
  Python: [".py"],
  Go: [".go"],
  "C#": [".cs"],
  "F#": [".fs"],
  "Visual Basic": [".vb"],
  PHP: [".php"],
  Ruby: [".rb"],
  Rust: [".rs"],
  Swift: [".swift"],
  Dart: [".dart"],
  C: [".c", ".h"],
  "C++": [".cc", ".cpp", ".cxx", ".hpp"],
  "Objective-C": [".m", ".mm"],
  Elixir: [".ex", ".exs"],
  Erlang: [".erl"],
  Clojure: [".clj", ".cljs"],
  Haskell: [".hs"],
  OCaml: [".ml"],
  Lua: [".lua"],
  Perl: [".pl", ".pm"],
  R: [".r"],
  Julia: [".jl"],
  Zig: [".zig"],
  COBOL: [".cbl", ".cob"],
  Fortran: [".f90", ".f95"],
  SQL: [".sql"],
  Shell: [".sh"],
  PowerShell: [".ps1"],
};
const LANGUAGE_OF = new Map(
  Object.entries(LANGUAGES).flatMap(([name, exts]) => exts.map((e) => [e, name] as const))
);
const languageOf = (file: string) => LANGUAGE_OF.get(path.extname(file).toLowerCase());

/** Dependencies and build output, whether git ignores them or not. */
const NOT_ITS = new Set([
  "node_modules",
  "bower_components",
  "vendor",
  "venv",
  "site-packages",
  "__pycache__",
  "pods",
  "dist",
  "build",
  "out",
  "target",
  "obj",
  "coverage",
]);
const notIts = (folder: string) => folder.startsWith(".") || NOT_ITS.has(folder.toLowerCase());

/** Folders read when there is no git to ask: enough for a project, not for a whole disk. */
const MOST_FOLDERS = 5000;

function walk(projectDir: string): string[] {
  const out: string[] = [];
  const queue = [""];
  for (let read = 0; queue.length && read < MOST_FOLDERS; read += 1) {
    const at = queue.shift()!;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(path.join(projectDir, at), { withFileTypes: true });
    } catch {
      continue;
    }
    // A repository inside this folder is another project.
    if (at && entries.some((e) => e.name === ".git")) continue;
    for (const e of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const rel = at ? `${at}/${e.name}` : e.name;
      if (e.isDirectory() && !notIts(e.name)) queue.push(rel);
      else if (e.isFile()) out.push(rel);
    }
  }
  return out;
}

/**
 * The source files of a project, from its root: what git lists, or what is on
 * disk when git lists nothing; never its dependencies nor its build output.
 */
export function sourceFiles(projectDir: string): string[] {
  const listed = projectFiles(projectDir);
  const all = listed?.size ? [...listed] : walk(projectDir);
  return all.filter((f) => languageOf(f) && !f.split("/").slice(0, -1).some(notIts));
}

/** The languages of a project's source files, the one with most files first. */
export function sourceLanguages(projectDir: string): string[] {
  const count = new Map<string, number>();
  for (const f of sourceFiles(projectDir)) {
    const l = languageOf(f)!;
    count.set(l, (count.get(l) ?? 0) + 1);
  }
  return [...count].sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1)).map(([l]) => l);
}
