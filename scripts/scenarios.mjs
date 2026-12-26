#!/usr/bin/env node
/**
 * specgate's own `bdd_cmd` (executable scenarios, REQ-661): a requirement's
 * scenarios run — the tests whose titles name the tags given (`@REQ-664`,
 * `@SCN-664a`), as every test here names the scenario it proves — from what
 * `npx tsc` compiled into dist/tests.
 *
 *   node scripts/scenarios.mjs @REQ-664
 *
 * Exits 1 when no test names a tag, when one is not compiled yet, when one fails,
 * or when the tests found run none: a file that names the tag only in a comment proves nothing.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";

const ids = process.argv
  .slice(2)
  .join(" ")
  .split(/[\s,|]+/)
  .map((t) => t.replace(/^@/, ""))
  .filter((t) => /^(REQ|SCN)-[\w-]+$/.test(t));
if (ids.length === 0) {
  console.error("Give the scenarios' tags: node scripts/scenarios.mjs @REQ-664");
  process.exit(2);
}

const named = new RegExp(`\\b(${ids.join("|")})\\b`);
const files = [];
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const full = join(d, e.name).split("\\").join("/");
    if (e.isDirectory()) walk(full);
    else if (/\.test\.ts$/.test(e.name) && named.test(readFileSync(full, "utf8"))) files.push(full);
  }
};
walk("tests");
// The packages keep their own tests (packages/core/test/unit), compiled beside them.
if (existsSync("packages"))
  for (const p of readdirSync("packages")) if (existsSync(`packages/${p}/test`)) walk(`packages/${p}/test`);
if (files.length === 0) {
  console.error(`No test names ${ids.join(", ")}: its scenarios have no test yet.`);
  process.exit(1);
}

let failed = 0;
let ran = 0;
const tapDir = mkdtempSync(join(tmpdir(), "specgate-scenarios-"));

/** One test file in its own process: its output is kept and printed whole, so files never mix. */
const runFile = (js, i) =>
  new Promise((done) => {
    const tapFile = join(tapDir, `tap-${i}`);
    const child = spawn(
      process.execPath,
      [
        "--test",
        "--test-reporter=spec",
        "--test-reporter-destination=stdout",
        "--test-reporter=tap",
        `--test-reporter-destination=${tapFile}`,
        `--test-name-pattern=\\b(${ids.join("|")})\\b`,
        js,
      ],
      // As in run-tests.cjs (REQ-691): the suite's agents are scripts that answer
      // no prompt, so only the tests of that check ask them first.
      {
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 600_000,
        env: { ...process.env, SPECGATE_SKIP_DOCTOR: process.env.SPECGATE_SKIP_DOCTOR ?? "1",
          // REQ-748: the suite approves as the person at the terminal would; a test of the refusal unsets it.
          SPECGATE_ASSUME_TTY: process.env.SPECGATE_ASSUME_TTY ?? "1" },
      },
    );
    const out = [];
    child.stdout.on("data", (d) => out.push(d));
    child.stderr.on("data", (d) => out.push(d));
    let ended = false;
    const end = (status) => {
      if (ended) return;
      ended = true;
      process.stdout.write(`▶ ${js}\n${Buffer.concat(out).toString("utf8")}`);
      if (status !== 0) failed++;
      const tap = existsSync(tapFile) ? readFileSync(tapFile, "utf8") : "";
      // The tests that ran. When the name pattern keeps none, node reports the file itself as one passing test.
      ran += (tap.match(/^\s*(?:ok|not ok) \d+ - .*$/gm) || []).filter((l) => !/\.test\.js$/.test(l.trim())).length;
      done();
    };
    child.on("error", (e) => { out.push(Buffer.from(`${e.message}\n`)); end(1); });
    child.on("close", (status) => end(status));
  });

const queue = [];
for (const file of files.sort()) {
  const js = `dist/${file.replace(/\.ts$/, ".js")}`;
  if (existsSync(js)) queue.push(js);
  else {
    console.error(`${file} is not compiled: npx tsc first.`);
    failed++;
  }
}
// Half the processors: each file starts processes of its own.
const workers = Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2)));
let next = 0;
await Promise.all(
  Array.from({ length: workers }, async () => {
    while (next < queue.length) {
      const i = next++;
      await runFile(queue[i], i);
    }
  }),
);
rmSync(tapDir, { recursive: true, force: true });
if (!failed && ran === 0) {
  console.error(`No test ran for ${ids.join(", ")}: the files that name it have no test whose title does.`);
  failed++;
}
process.exitCode = failed ? 1 : 0;
