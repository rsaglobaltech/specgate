/**
 * verify-on-openspec REQ-1019: which files hold what an old test proved, and
 * whether its output says that it could not even start. Pure.
 */

/** What a runner or a compiler says of a file, a package or a name that is not there. */
const NOT_THERE = [
  /\bCannot find (?:module|package)\b/,
  /\bERR_MODULE_NOT_FOUND\b/,
  /\bdoes not provide an export named\b/,
  /\bFailed to (?:resolve import|load url)\b/,
  /\bCOMPILATION ERROR\b|\bCompilation failed\b|\bcannot find symbol\b|\bUnresolved reference\b/,
  /\berror: package [\w.]+ does not exist\b/,
  /\berror TS\d+:/,
  /\b(?:ModuleNotFoundError|ImportError)\b/,
  /\[(?:setup|build) failed\]/,
];
const NO_FUNCTION = /([A-Za-z_$][\w$]*)\)? is not a (?:function|constructor)\b/g;

/**
 * The test did not start on the new code: a file moved, a name changed. `inCode`
 * says if the code still has a name: a function it has and does not work is
 * broken, not moved.
 */
export function cannotLoad(output: string, inCode: (name: string) => boolean): boolean {
  if (NOT_THERE.some((p) => p.test(output))) return true;
  return [...output.matchAll(NO_FUNCTION)].some((m) => !inCode(m[1]));
}

const TEST_FOLDER =
  /^(test|tests|__tests__|testing|integration-tests|e2e|testdata|test-data|fixtures|__fixtures__|__snapshots__|__mocks__)$/i;
/** Documents and specifications: what was agreed, compared elsewhere. */
const DOCUMENTS = /^(docs|features|openspec|\.[^/]+)\//;

/** A file in a folder of tests, whatever it is: their data and their helpers. */
export function besideTests(rel: string): boolean {
  if (DOCUMENTS.test(rel)) return false;
  const folders = rel.split("/").slice(0, -1);
  return folders.some((f) => TEST_FOLDER.test(f)) || /^specs?$/i.test(folders[0] ?? "");
}

/** The names a file can be called by from a test: its own, without its extension, and its folder. */
function calledBy(rel: string): string[] {
  const parts = rel.split("/");
  const name = parts.pop() || "";
  const folder = parts.pop() || "";
  return [name, name.replace(/\.[^.]+$/, ""), TEST_FOLDER.test(folder) ? "" : folder].filter(
    (n) => n.length > 2
  );
}

/**
 * The files among `texts` that reach a changed one, by naming it or by naming
 * one that does. A snapshot carries the name of its test instead.
 */
export function reaching(
  changed: readonly string[],
  texts: ReadonlyMap<string, string>
): Set<string> {
  const out = new Set(changed);
  const queue = [...changed];
  for (let target = queue.shift(); target !== undefined; target = queue.shift()) {
    const names = calledBy(target);
    const own = target.split("/").pop() || "";
    for (const [file, text] of texts) {
      if (out.has(file)) continue;
      const name = file.split("/").pop() || "";
      if (!own.startsWith(`${name}.`) && !names.some((n) => text.includes(n))) continue;
      out.add(file);
      queue.push(file);
    }
  }
  return out;
}
