/**
 * What the text of a branch says of its proof (REQ-1009, REQ-1010): how many
 * assertions and tests a test file has, and whether a line asks if it is being
 * tested. Counts to compare a file with itself, not a parser of any language.
 */

const HASH_COMMENTS = /\.(py|rb)$/;

/** The code with its comments and its strings blanked, read in one pass; lines kept. */
function codeOnly(text: string, file: string): string {
  const hash = HASH_COMMENTS.test(file);
  let out = "";
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const two = text.slice(i, i + 2);
    let end = -1;
    if (two === "//" ? !hash : hash && c === "#") {
      end = text.indexOf("\n", i);
      if (end < 0) end = text.length;
    } else if (two === "/*" && !hash) {
      end = text.indexOf("*/", i + 2);
      end = end < 0 ? text.length : end + 2;
    } else if (c === '"' || c === "'" || c === "`") {
      end = i + 1;
      // A quote with no pair ends with its line; a template goes on.
      while (end < text.length && text[end] !== c && (c === "`" || text[end] !== "\n"))
        end += text[end] === "\\" ? 2 : 1;
      end += text[end] === c ? 1 : 0;
    }
    if (end < 0) {
      out += c;
      i += 1;
    } else {
      out += text.slice(i, end).replace(/[^\n]+/g, " ");
      i = end;
    }
  }
  return out;
}

const count = (text: string, pattern: RegExp) => (text.match(pattern) || []).length;

const ASSERTION =
  /\b(?:assert\w*|expect\w*|verify\w*|should\w*|fail|Assert)(?:<[^<>()\n]{0,80}>)?(?:\(|\.(?!assert))|^[ \t]*assert[ \t]+(?=[\w(!])/gm;

/** The assertions a test file makes, by their usual names. */
export function assertionCount(text: string, file: string): number {
  return count(codeOnly(text, file), ASSERTION);
}

const TEST =
  /(?<![\w.$])(?:test|it)(?:\.\w+)?[ \t]?\(|@(?:Test|ParameterizedTest|RepeatedTest)\b|\bdef[ \t]+test|\bfunc[ \t]+Test|\[(?:Fact|Theory|Test|TestMethod)\b/g;

/** The tests a file declares. */
export function testCount(text: string, file: string): number {
  return count(codeOnly(text, file), TEST);
}

const KNOWN = /\.(?:[cm]?[jt]sx?|py|java|kts?|go)$/i;
/** `Deno.test(`, `StringSpec(`, `testCase(`, `@Property`, `require("node:test")(`. */
const ANY_TEST =
  /(?:test|spec|scenario|property|example|should)\w*[ \t]*\(|@\w*(?:Test|Property|Example|Scenario)|\brequire\([ \t]*\)[ \t]*\(/i;

/**
 * Whether a file holds a test, asked before refusing one: in doubt it does. In
 * a language whose tests are not known here, any line of code is enough.
 */
export function holdsTest(text: string, file: string): boolean {
  const code = codeOnly(text, file);
  return count(code, TEST) > 0 || (KNOWN.test(file) ? ANY_TEST.test(code) : /\S/.test(code));
}

/** The variables a test runner sets for the code it runs. */
export const TEST_RUNNER_VARIABLES = [
  "NODE_TEST_CONTEXT",
  "VITEST",
  "VITEST_WORKER_ID",
  "JEST_WORKER_ID",
  "PYTEST_CURRENT_TEST",
];

const VARIABLE = new RegExp(`\\b(${TEST_RUNNER_VARIABLES.join("|")})\\b(?!:|[ \\t]*=(?!=))`);

/** The runner's variable a line of code reads, or null: not one it sets, removes or comments on. */
export function readsTestRunner(line: string): string | null {
  const code = line.trimStart();
  if (/^(\/\/|\/?\*|#)/.test(code) || /^delete[ \t]/.test(code)) return null;
  if (!/env/i.test(code)) return null;
  return VARIABLE.exec(code)?.[1] ?? null;
}
