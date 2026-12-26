import { codeAndText } from "./CodeComments";

/**
 * A test file with the tests that do not run blanked (honest-delivery REQ-978):
 * a skipped test names a requirement and proves nothing, so it is no link.
 *
 * Only what the file itself says for certain: `skip`, `todo`, `xit`, `@Disabled`,
 * `@pytest.mark.skip`…, and a file that ends the process before its first test.
 * A condition — `{ skip: process.platform === "win32" }` — is left alone: the
 * test runs somewhere. The comments right above a skipped test go with it. Every
 * line break stays, so line numbers are what they were.
 */

const JS = /\.(js|jsx|mjs|cjs|ts|tsx|mts|cts)$/i;
const JVM = /\.(java|kt|kts|groovy)$/i;
const PY = /\.py$/i;

type Range = [from: number, to: number];

/** From the opening bracket at `at` to just after the one that closes it. */
function closing(code: string, at: number): number {
  const pairs: Record<string, string> = { "(": ")", "{": "}" };
  const open = code[at];
  const close = pairs[open];
  let depth = 0;
  for (let i = at; i < code.length; i += 1) {
    if (code[i] === open) depth += 1;
    else if (code[i] === close && --depth === 0) return i + 1;
  }
  return code.length;
}

const lineStart = (s: string, at: number) => s.lastIndexOf("\n", at - 1) + 1;

/** Where the comments directly above the line of `at` begin. */
function withCommentsAbove(source: string, at: number): number {
  let from = lineStart(source, at);
  while (from > 0) {
    const prev = lineStart(source, from - 1);
    if (!/^\s*(\/\/|\/\*|\*|#)/.test(source.slice(prev, from))) break;
    from = prev;
  }
  return from;
}

/** Is `at` outside every bracket: code that runs when the file loads? */
function topLevel(code: string, at: number): boolean {
  let depth = 0;
  for (let i = 0; i < at; i += 1) {
    if (code[i] === "{" || code[i] === "(") depth += 1;
    else if (code[i] === "}" || code[i] === ")") depth -= 1;
  }
  return depth === 0;
}

const JS_CALL =
  /(?<![\w$.])(?:(?:test|it|describe|suite|context|specify)(?:\.(?:only|concurrent|sequential|serial))*\.(?:skip|todo|fixme)|xit|xtest|xdescribe|xspecify|test|it|describe|suite)\s*\(/g;
const NOT_RUN = /\.(?:skip|todo|fixme)\s*\($|^x/;
const OPTION = /[{,]\s*(?:skip|todo)\s*:\s*(?:true\b|["'`])/;
const FIRST_STATEMENT = /=>\s*\{\s*(?:t|ctx|context|test|this)\.(?:skip|todo)\s*\(\s*(?:\)|["'`])/;

function jsRanges(source: string, code: string): Range[] {
  const out: Range[] = [];
  const exit = /^[ \t]*process\.exit\s*\(/m.exec(code);
  const first = new RegExp(JS_CALL.source).exec(code);
  if (exit && first && exit.index < first.index && topLevel(code, exit.index))
    return [[exit.index, source.length]];
  for (const m of code.matchAll(JS_CALL)) {
    const end = closing(code, m.index + m[0].length - 1);
    if (!NOT_RUN.test(m[0])) {
      // Its own options and first statement, never those of a test inside it.
      const body = code.slice(m.index + m[0].length, end);
      const inner = new RegExp(JS_CALL.source).exec(body);
      const own = inner ? body.slice(0, inner.index) : body;
      const arrow = own.search(/=>|\bfunction\b/);
      const options = arrow < 0 ? own : own.slice(0, arrow);
      if (!OPTION.test(options) && !FIRST_STATEMENT.test(own)) continue;
    }
    out.push([withCommentsAbove(source, m.index), end]);
  }
  return out;
}

function jvmRanges(source: string, code: string): Range[] {
  const out: Range[] = [];
  for (const m of code.matchAll(/@(?:Disabled|Ignore)\b(?!\w)/g)) {
    // The declaration it is on: its other annotations, above and below, and its body.
    let from = lineStart(source, m.index);
    while (from > 0) {
      const prev = lineStart(source, from - 1);
      if (!/^\s*(@|\/\/|\/\*|\*)/.test(source.slice(prev, from))) break;
      from = prev;
    }
    let i = m.index;
    while (i < code.length && code[i] !== "{" && code[i] !== ";") {
      i = code[i] === "(" ? closing(code, i) : i + 1;
    }
    out.push([from, code[i] === "{" ? closing(code, i) : i]);
  }
  return out;
}

function pyRanges(source: string, code: string): Range[] {
  const exit = /^(?:sys\.exit|os\._exit|exit|quit)\s*\(/m.exec(code);
  const first = /^[ \t]*(?:async[ \t]+)?(?:def[ \t]+test|class[ \t]+Test)/m.exec(code);
  if (exit && first && exit.index < first.index) return [[exit.index, source.length]];
  const out: Range[] = [];
  for (const m of code.matchAll(
    /^([ \t]*)@(?:pytest\.mark\.|unittest\.)?skip(?:if|If|Unless)?\b/gm
  )) {
    const indent = m[1].length;
    const def = /^[ \t]*(?:async[ \t]+)?(?:def|class)\b/m.exec(code.slice(m.index));
    if (!def) continue;
    // Until the first line back at the declaration's own indentation.
    let end = code.indexOf("\n", m.index + def.index);
    while (end >= 0 && end < source.length) {
      const next = source.indexOf("\n", end + 1);
      const line = source.slice(end + 1, next < 0 ? source.length : next);
      if (line.trim() && line.search(/\S/) <= indent && !/^\s*\)/.test(line)) break;
      end = next;
    }
    out.push([withCommentsAbove(source, m.index), end < 0 ? source.length : end]);
  }
  return out;
}

/** The parts of a test file that never run. */
function skippedRanges(file: string, source: string): Range[] {
  // Most files hold none of these words: nothing to parse.
  if (
    !/skip|todo|fixme|\bx(?:it|test|describe|specify)\b|@Disabled|@Ignore|exit\s*\(|quit\s*\(/i.test(
      source
    )
  )
    return [];
  const { code } = codeAndText(file, source);
  if (JS.test(file)) return jsRanges(source, code);
  if (JVM.test(file)) return jvmRanges(source, code);
  if (PY.test(file)) return pyRanges(source, code);
  return [];
}

export function withoutSkippedTests(file: string, source: string): string {
  let out = source;
  for (const [from, to] of skippedRanges(file, source))
    out = out.slice(0, from) + out.slice(from, to).replace(/[^\r\n]/g, " ") + out.slice(to);
  return out;
}

/** The 1-based line of the first skipped test that names `id`, or 0. */
export function skippedTestNaming(file: string, source: string, id: string): number {
  const named = new RegExp(
    `(^|[^A-Za-z0-9])${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`
  );
  for (const [from, to] of skippedRanges(file, source)) {
    const m = named.exec(source.slice(from, to));
    if (m) return source.slice(0, from + m.index + m[1].length).split("\n").length;
  }
  return 0;
}
