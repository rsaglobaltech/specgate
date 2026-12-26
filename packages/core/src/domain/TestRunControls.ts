/**
 * reviewed-controls REQ-985: what decides which tests run, and what a branch
 * changed in it. Pure: files in, changes out.
 *
 * It does not say whether a run is a good one — that cannot be read from a
 * setting's text. It names what changed, and knows two shapes that let more
 * pass: a script that runs nothing, and an option that leaves tests out.
 */
import { makeTargetRecipe, resolveGateScript } from "./GateCommandIntegrity";
import type { ControlChange } from "./ControlRecord";
import { replaceBetween } from "./TextBetween";

type Files = ReadonlyMap<string, string>;

const RUNNER_FILE =
  /(^|\/)((vitest|jest|playwright)\.(config|workspace)\.[cm]?[jt]s|jest\.config\.json|\.mocharc(\.\w+)?|cucumber\.([cm]?js|json|ya?ml)|\.cucumber\.\w+|pytest\.ini|conftest\.py|junit-platform\.properties|cucumber\.properties)$/;
const PARTS_FILE =
  /(^|\/)(package\.json|pom\.xml|build\.gradle(\.kts)?|pyproject\.toml|setup\.cfg|tox\.ini|\.npmrc|Makefile)$/;
/** Not the project's own runs. */
const NOT_ITS = /(^|\/)(node_modules|fixtures|__fixtures__|testdata)\//;

/** The files these controls are read from. */
export const isTestRunFile = (rel: string) =>
  !NOT_ITS.test(rel) && (RUNNER_FILE.test(rel) || PARTS_FILE.test(rel));

const NOTHING = /^(true|:|exit(\s+0)?|echo(\s[\s\S]*)?|printf(\s[\s\S]*)?)$/;

/** Whether a command cannot fail: it runs nothing, or forgives what it runs. */
export function alwaysSucceeds(command: string): boolean {
  const c = command.trim();
  const last = c
    .split(/\|\||;/)
    .slice(1)
    .pop()
    ?.trim();
  if (last !== undefined && /^(true|:|exit\s+0|echo\b[^&|]*)$/.test(last)) return true;
  // What is quoted is an argument: `echo "a && b"` is one command.
  const bare = c.replace(/"[^"]*"|'[^']*'/g, "''");
  return bare
    .split(/&&|\|\||;|\|/)
    .map((p) => p.trim())
    .filter(Boolean)
    .every((p) => NOTHING.test(p));
}

/** Options that leave tests out by name, tag or path, or let a run with no test pass. */
const LEAVES_OUT: RegExp[] = [
  /--test-(?:skip|name)-pattern[=\s]\s*(?:"[^"]*"|'[^']*'|\S+)/g,
  /--test-only\b/g,
  /--?(?:testNamePattern|testPathIgnorePatterns|exclude|grep-invert|grep|fgrep|invert|ignore-glob|ignore|deselect|tags|name)[=\s]\s*(?:"[^"]*"|'[^']*'|[^\s"',\]]+)/g,
  /--(?:passWithNoTests|pass-with-no-tests|if-present|invert)\b(?!\s*=\s*false)/g,
  /-D(?:test|it\.test|groups|excludedGroups|skipTests|skipITs|maven\.test\.skip|surefire\.excludes)(?:=(?!false\b)\S+|\b(?!=))/g,
  /<(skipTests|skipITs|skip|maven\.test\.skip|testFailureIgnore|maven\.test\.failure\.ignore)>\s*true\s*</g,
  /<(exclude|groups|excludedGroups|test|include)>[^<]*</g,
  /["']?\b(?:passWithNoTests|testFailureIgnore|ignoreFailures|skipTests|forbidNoTests)\b["']?\s*[:=]\s*true\b/g,
  /["']?\b(?:failIfNoTests|failOnNoDiscoveredTests)\b["']?\s*[:=>]\s*false\b/g,
  /["']?\b(?:testNamePattern|grepInvert|grep|tags)\b["']?\s*[:=]\s*(?:"[^"]*"|'[^']*'|\/(?:\\.|[^/\\\n])+\/\w*)/g,
  /\b(?:excludeTags|includeTags|excludeTestsMatching|includeTestsMatching|excludeCategories|exclude)\s*\(?\s*(?:"[^"]*"|'[^']*')/g,
  /\benabled\s*=\s*false\b|\bonlyIf\s*\{[^}]{0,400}\}/g,
];
/** The short options, which mean this only after the runner's name in the same command. */
const RUNNERS_OWN: RegExp[] = [
  /(\b(?:jest|vitest)\b)|([\n&|;])|\s-t\s+(?:"[^"]*"|'[^']*'|\S+)/g,
  /(\bmocha\b)|([\n&|;])|\s-[gfi]\b\s*(?:"[^"]*"|'[^']*'|\S+)?/g,
  /(\bpytest\b|\baddopts\b)|([\n&|;])|\s-[km]\s+(?:"[^"]*"|'[^']*'|\S+)/g,
];
/** Lists whose every entry leaves something out: only an entry more does. */
const LISTS =
  /["']?\b(testPathIgnorePatterns|exclude|testIgnore|ignore|collect_ignore(?:_glob)?|norecursedirs)\b["']?\s*[:=]\s*\[/g;

/** What a text leaves out, each option with its value. */
export function leftOut(text: string): Set<string> {
  const out = new Set<string>();
  const uncommented = replaceBetween(text, "<!--", "-->").replace(/^[ \t]*(\/\/|#).*$/gm, "");
  for (const re of LEAVES_OUT)
    for (const m of uncommented.matchAll(re)) out.add(m[0].replace(/\s+/g, " ").trim());
  for (const re of RUNNERS_OWN) {
    let runner = "";
    for (const m of uncommented.matchAll(re)) {
      if (m[1]) runner = m[1];
      else if (m[2]) runner = "";
      else if (runner) out.add(`${runner}${m[0].replace(/\s+/g, " ").trimEnd()}`);
    }
  }
  let read = 0;
  for (const m of uncommented.matchAll(LISTS)) {
    const from = m.index + m[0].length;
    if (from < read) continue;
    read = uncommented.indexOf("]", from);
    if (read < 0) break;
    for (const e of uncommented
      .slice(from, read)
      .matchAll(/"[^"]*"|'[^']*'|\/(?:\\.|[^/\\\n])+\//g))
      out.add(`${m[1]} ${e[0].replace(/'/g, '"')}`);
  }
  return out;
}

const leavesMoreOut = (before: string, after: string): string[] => {
  const was = leftOut(before);
  return [...leftOut(after)].filter((x) => !was.has(x));
};

function manifest(source: string | undefined): {
  scripts: Record<string, string>;
  rest: Record<string, unknown>;
} {
  try {
    const doc = JSON.parse(source || "{}");
    const scripts = Object.entries(doc?.scripts || {}).filter(([, v]) => typeof v === "string");
    return { scripts: Object.fromEntries(scripts) as Record<string, string>, rest: doc || {} };
  } catch {
    return { scripts: {}, rest: {} };
  }
}

/** The scripts a command calls, and the ones those call, with what npm runs around each. */
export function scriptsCalled(command: string, scripts: Record<string, string>): string[] {
  const found = new Set<string>();
  const queue = [command];
  const add = (name: string) => {
    const wanted = name.endsWith("*")
      ? Object.keys(scripts).filter((s) => s.startsWith(name.replace(/\*+$/, "")))
      : [name];
    for (const w of wanted)
      for (const s of [`pre${w}`, w, `post${w}`])
        if (s in scripts && !found.has(s)) {
          found.add(s);
          queue.push(scripts[s]);
        }
  };
  while (queue.length) {
    const c = queue.shift()!;
    for (const m of c.matchAll(
      /\b(?:npm|pnpm|yarn|bun)((?:\s+-[\w-]+(?:=\S+)?)*)\s+(?:run(?:-script)?\s+)?(?:-[\w-]+\s+)*([\w:.@/-]+)/g
    ))
      add(m[2] === "t" ? "test" : m[2]);
    for (const m of c.matchAll(/\b(?:npm-run-all|run-s|run-p)\s+([^&|;]+)/g))
      for (const n of m[1].split(/\s+/)) if (!n.startsWith("-")) add(n.replace(/["']/g, ""));
    for (const m of c.matchAll(/\bnode\s+--run\s+([\w:.-]+)/g)) add(m[1]);
  }
  return [...found];
}

const SPREADS =
  /(^|\s)(-w|-ws|-r|--workspaces?|--recursive|--filter|--prefix|-C|--cwd)\b|\b(turbo|nx|lerna)\b|\bcd\s/;
const RUNNER_KEYS = ["jest", "mocha", "vitest", "ava", "tap", "cucumber", "playwright"];

/** The body of each `name { … }` of a Gradle file that configures the tests. */
function gradleTests(source: string): string {
  const out: string[] = [];
  let line = 0;
  for (let at = 0; at < source.length; at += 1) {
    if (source[at] === "\n" || source[at] === "}") line = at + 1;
    if (source[at] !== "{") continue;
    const head = source.slice(line, at);
    line = at + 1;
    if (!/\b(?:test|integrationTest|Test|useJUnitPlatform)\b|\btesting\s*$/.test(head)) continue;
    let depth = 1;
    let end = at + 1;
    for (; end < source.length && depth > 0; end += 1) {
      if (source[end] === "{") depth += 1;
      else if (source[end] === "}") depth -= 1;
    }
    // A block of dependencies names a test configuration, not how the tests run.
    if (!/\bdependencies\b/.test(head)) out.push(head + source.slice(at, end));
    at = end - 1;
    line = end;
  }
  for (const m of source.matchAll(/^.*\buseJUnitPlatform\s*\(.*$/gm)) out.push(m[0]);
  return out.join("\n");
}

function pomTests(source: string): string {
  const xml = replaceBetween(source, "<!--", "-->");
  const plugins = xml
    .split("</plugin>")
    .slice(0, -1)
    .map((p) => p.slice(p.lastIndexOf("<plugin>")))
    .filter((p) => /<artifactId>\s*maven-(surefire|failsafe)-plugin\s*</.test(p))
    // Its version, and what it depends on, do not say which tests run.
    .map((p) =>
      replaceBetween(p, "<dependencies>", "</dependencies>").replace(
        /<version>[^<]*<\/version>/g,
        ""
      )
    );
  const properties = [
    ...xml.matchAll(
      /<(skipTests|skipITs|maven\.test\.\w+(?:\.\w+)*|surefire\.\w+|failsafe\.\w+|groups|excludedGroups|test|it\.test)>[^<]*<\/\1>/g
    ),
  ]
    .map((m) => m[0])
    .filter((p) => !/^<(surefire|failsafe)\.version>/.test(p));
  return [...plugins, ...properties].join("\n");
}

/** The sections of an INI or TOML file whose name matches. */
function sections(source: string, name: RegExp): string {
  return source
    .split(/^(?=[ \t]*\[)/m)
    .filter((s) => name.test(/^\s*\[+([^\]]+)\]/.exec(s)?.[1] || ""))
    .join("\n");
}

/** The part of a shared file that says how the tests run; null: the whole file does. */
function part(rel: string, source: string): string | null {
  const name = rel.split("/").pop() || "";
  if (name === "pom.xml") return pomTests(source);
  if (name.startsWith("build.gradle")) return gradleTests(source);
  if (name === "pyproject.toml") return sections(source, /^tool\.(pytest|tox|hatch\.envs)/);
  if (name === "setup.cfg" || name === "tox.ini")
    return sections(source, /^(tool:pytest|pytest|testenv)/);
  if (name === ".npmrc")
    return (source.match(/^[ \t]*node[-_]options[ \t]*=.*$/gim) || []).join("\n");
  return null;
}

const flat = (s: string) => s.replace(/\s+/g, " ").trim();
const list = (added: string[]) =>
  added.length ? `, which now leaves out ${added.join(", ")}` : "";

/**
 * What changed in how the tests run. `commands` are the ones the gate runs —
 * the tests' and the scenarios' —, before and after.
 */
export function testRunChanges(
  before: Files,
  after: Files,
  commands: { before: readonly string[]; after: readonly string[] }
): ControlChange[] {
  const out: ControlChange[] = [];
  const all = [...new Set([...before.keys(), ...after.keys()])].filter(isTestRunFile).sort();
  const was = manifest(before.get("package.json")).scripts;
  const is = manifest(after.get("package.json")).scripts;
  const called = [
    ...commands.before.flatMap((c) => [c, ...scriptsCalled(c, was).map((s) => was[s])]),
    ...commands.after.flatMap((c) => [c, ...scriptsCalled(c, is).map((s) => is[s])]),
  ];
  const spreads = called.some((c) => SPREADS.test(c));

  for (const rel of all) {
    const b = before.get(rel) ?? "";
    const a = after.get(rel) ?? "";
    if (b === a) continue;
    const name = rel.split("/").pop();
    if (name === "package.json") {
      if (rel !== "package.json" && !spreads) continue;
      const [mb, ma] = [manifest(b), manifest(a)];
      // In a package of a workspace, what its own `test` runs.
      const asked = rel === "package.json" ? null : ["npm test"];
      const scripts = new Set([
        ...(asked || commands.before).flatMap((c) => scriptsCalled(c, mb.scripts)),
        ...(asked || commands.after).flatMap((c) => scriptsCalled(c, ma.scripts)),
      ]);
      for (const s of [...scripts].sort()) {
        const [x, y] = [mb.scripts[s], ma.scripts[s]];
        if ((x ?? "") === (y ?? "")) continue;
        const added = leavesMoreOut(x ?? "", y ?? "");
        const nothing =
          y !== undefined && alwaysSucceeds(y) && !(x !== undefined && alwaysSucceeds(x));
        // `pretest` and the like run beside the tests: one that runs nothing takes no test away.
        const beside = /^(pre|post)/.test(s) && scripts.has(s.replace(/^(pre|post)/, ""));
        out.push({
          what: `the script \`${s}\` of ${rel} changed from ${x === undefined ? "nothing" : `\`${x}\``} to ${y === undefined ? "nothing" : `\`${y}\``}${list(added)}`,
          file: rel,
          weakens: (nothing && !beside) || added.length > 0,
        });
      }
      for (const key of RUNNER_KEYS) {
        const [x, y] = [mb.rest[key], ma.rest[key]].map((v) => JSON.stringify(v ?? null));
        if (x === y) continue;
        const added = leavesMoreOut(`${key}: ${x}`, `${key}: ${y}`);
        out.push({
          what: `the \`${key}\` settings of ${rel} changed${list(added)}`,
          file: rel,
          weakens: added.length > 0,
        });
      }
      continue;
    }
    if (name === "Makefile") {
      if (rel !== "Makefile") continue;
      const targets = [...commands.before, ...commands.after]
        .map(resolveGateScript)
        .filter((s) => s?.manifest === "Makefile")
        .map((s) => s!.script);
      for (const t of new Set(targets)) {
        const [x, y] = [makeTargetRecipe(b, t), makeTargetRecipe(a, t)];
        if (x === y) continue;
        const added = leavesMoreOut(x || "", y || "");
        const nothing =
          y !== null && y.split("\n").every((l) => alwaysSucceeds(l.replace(/^[@-]+/, "")));
        out.push({
          what: `the target \`${t}\` of Makefile changed${list(added)}`,
          file: rel,
          weakens: nothing || added.length > 0,
        });
      }
      continue;
    }
    const [x, y] = [part(rel, b) ?? b, part(rel, a) ?? a];
    if (flat(x) === flat(y)) continue;
    const added = leavesMoreOut(x, y);
    out.push({
      what: `how the tests run, in ${rel}, ${x === "" ? "was set" : y === "" ? "is gone" : "changed"}${list(added)}`,
      file: rel,
      weakens: added.length > 0,
    });
  }
  return out;
}
