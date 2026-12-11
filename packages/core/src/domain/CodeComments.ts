/**
 * A source file with its comments blanked (REQ-800): under `link: strict` a
 * test file names a requirement in its code, its tests' names or its strings —
 * a comment that mentions the id is not a test written for it.
 *
 * Comment syntax is a handful of shapes, where the ways each stack names a
 * test are many: `//` and `/* *\/` for the C family, `#` for Python, Ruby,
 * shell and Elixir, all three for PHP. Strings are stepped over, so
 * `"http://x"` keeps its `//`, and a Python docstring is a string. Each
 * comment character becomes a space and every line break stays, so positions
 * and line numbers are what they were. A file of any other kind is returned
 * as read.
 */

const SLASH =
  /\.(js|jsx|mjs|cjs|ts|tsx|mts|cts|go|java|kt|kts|scala|groovy|cs|fs|swift|rs|c|cc|cpp|h|hpp|php)$/i;
const HASH = /\.(py|rb|sh|ex|exs|php)$/i;
const TRIPLE = /\.py$/i;

export function withoutCodeComments(file: string, source: string): string {
  if (!SLASH.test(file) && !HASH.test(file)) return source;
  return codeAndText(file, source).text;
}

/**
 * The same pass, two views (usage-signal REQ-887): `text` with its comments
 * blanked, as above; `code` with its strings blanked too, quotes kept, so a
 * call written inside a string or a comment is not code. A file of another
 * kind keeps its comments in both, and its `"…"` and `'…'` strings are
 * blanked in `code`.
 */
export function codeAndText(file: string, source: string): { text: string; code: string } {
  const slash = SLASH.test(file);
  const hash = HASH.test(file);
  const triple = TRIPLE.test(file);
  const text = source.split("");
  const code = source.split("");
  const n = source.length;
  const blank = (out: string[], from: number, to: number) => {
    for (let k = from; k < to; k += 1) if (out[k] !== "\n" && out[k] !== "\r") out[k] = " ";
  };
  let i = 0;
  while (i < n) {
    const c = source[i];
    if (triple && (source.startsWith('"""', i) || source.startsWith("'''", i))) {
      const end = source.indexOf(source.slice(i, i + 3), i + 3);
      const to = end < 0 ? n : end;
      blank(code, i + 3, to);
      i = end < 0 ? n : end + 3;
    } else if (c === '"' || c === "'" || (c === "`" && slash)) {
      // A quote left open — a Rust lifetime, a stray apostrophe — ends at the
      // line's end, so it cannot hide the rest of the file.
      let j = i + 1;
      while (j < n && source[j] !== c && (c === "`" || source[j] !== "\n")) {
        j += source[j] === "\\" ? 2 : 1;
      }
      blank(code, i + 1, Math.min(j, n));
      i = j + 1;
    } else if ((slash && c === "/" && source[i + 1] === "/") || (hash && c === "#")) {
      const end = source.indexOf("\n", i);
      const to = end < 0 ? n : end;
      blank(text, i, to);
      blank(code, i, to);
      i = to;
    } else if (slash && c === "/" && source[i + 1] === "*") {
      const end = source.indexOf("*/", i + 2);
      const to = end < 0 ? n : end + 2;
      blank(text, i, to);
      blank(code, i, to);
      i = to;
    } else {
      i += 1;
    }
  }
  return { text: text.join(""), code: code.join("") };
}
