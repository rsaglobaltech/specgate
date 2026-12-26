/**
 * The new site (change new-site): the first screen and its two ways to start
 * (REQ-1030), one site in both languages (REQ-1031), nothing the repository does
 * not say (REQ-1032), today's links (REQ-1033), and a page that can be read
 * without scripts, motion or a mouse (REQ-1034).
 */
import test from "node:test";
import assert from "node:assert/strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buildSite } = require("../../scripts/docs/build-site");
const { SURFACE } = require("../../scripts/lib/surface");

const ROOT = path.resolve(__dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, ""));
const SITE = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-new-site-"));
buildSite(SITE);
test.after(() => fs.rmSync(SITE, { recursive: true, force: true }));

const page = (file: string): string => fs.readFileSync(path.join(SITE, file), "utf8");
const LANDINGS = ["index.html", "es/index.html"];
const css = fs.readFileSync(path.join(ROOT, "docs/assets/home.css"), "utf8");
const js = fs.readFileSync(path.join(ROOT, "docs/assets/home.js"), "utf8");

/** What a reader sees, one space between words. */
const text = (html: string) =>
  html
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
const body = (html: string) => html.slice(html.indexOf("<body"), html.indexOf('id="palette"'));
const sections = (html: string) =>
  [...html.matchAll(/<section\b[^>]*>/g)].map((m) => (/ id="([^"]+)"/.exec(m[0]) || [])[1] || "");
/** The HTML from an id to the end of its block's section. */
const from = (html: string, id: string) => {
  const at = html.indexOf(`id="${id}"`);
  assert.ok(at > 0, `no #${id}`);
  return html.slice(at, html.indexOf("</section>", at));
};

// ── REQ-1030 ─────────────────────────────────────────────────────────────────

test("REQ-1030 SCN-1030a: from nothing — init, propose and apply, and the Start guide", () => {
  for (const file of LANDINGS) {
    const html = page(file);
    const first = html.slice(
      html.indexOf("</header>"),
      html.indexOf("<section", html.indexOf("</header>"))
    );
    const hero = first.includes("<h1") ? first : html.slice(0, html.indexOf("</h1>") + 4000);
    assert.match(hero, /href="#start"/, `${file}: no way to start from nothing`);
    const start = from(html, "start");
    const way = start.slice(0, start.indexOf('id="openspec"'));
    for (const command of ["specgate init", "specgate propose", "specgate apply"])
      assert.ok(text(way).includes(command), `${file}: ${command}`);
    assert.match(way, /href="\.\/start\.html"/);
  }
});

test("REQ-1030 SCN-1030b: on OpenSpec — verify and verify --since, and the OpenSpec guide", () => {
  for (const file of LANDINGS) {
    const html = page(file);
    assert.match(html.slice(0, html.indexOf("</h1>") + 4000), /href="#openspec"/);
    const way = from(html, "openspec");
    assert.match(text(way), /specgate verify /);
    assert.match(text(way), /specgate verify --since/);
    assert.match(way, /href="\.\/openspec\.html"/);
  }
});

// ── REQ-1031 ─────────────────────────────────────────────────────────────────

test("REQ-1031 SCN-1031a: both landings have the same sections, in the same order, and the same figures", () => {
  const [en, es] = LANDINGS.map((file) => body(page(file)));
  assert.ok(sections(en).length >= 10);
  assert.deepEqual(sections(es), sections(en));
  // 1.3M and 1,3 M, €48,250 and 48.250 €: the digits are the figure.
  const figures = (html: string) =>
    (text(html).match(/\d[\d.,]*/g) || []).map((n) => n.replace(/[.,]/g, "")).sort();
  assert.deepEqual(figures(es), figures(en));
});

test("REQ-1031 SCN-1031b: every page has the documentation, the search and itself in the other language", () => {
  for (const file of [
    ...LANDINGS,
    "openspec.html",
    "es/openspec.html",
    "docs.html",
    "es/docs.html",
  ]) {
    const html = page(file);
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    assert.match(header, /href="(?:\.\/)?docs\.html"/, `${file}: documentation`);
    assert.match(header, /<button[^>]*id="search"/, `${file}: search`);
    assert.match(html, /id="palette-input"/, `${file}: search box`);
    const spanish = file.startsWith("es/");
    const other = /<nav class="top__lang"[^>]*>.*?<a href="([^"]+)"/s.exec(header);
    assert.ok(other, `${file}: language`);
    const target = path.resolve(SITE, path.dirname(file), other![1]);
    const expected = path.join(SITE, spanish ? file.slice(3) : path.join("es", file));
    assert.equal(other![1].endsWith("/") ? path.join(target, "index.html") : target, expected);
    assert.ok(fs.existsSync(expected));
  }
});

// ── REQ-1032 ─────────────────────────────────────────────────────────────────

const OPTIONS = (() => {
  let all = "";
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, e.name);
      if (e.name === "docs") continue;
      if (e.isDirectory()) walk(file);
      else if (e.name.endsWith(".ts")) all += fs.readFileSync(file, "utf8");
    }
  };
  walk(path.join(ROOT, "scripts"));
  return all;
})();

/** The commands and options a page names that the CLI does not have. */
function invented(file: string, html: string): string[] {
  const known = new Set<string>();
  for (const c of SURFACE) {
    known.add(c.name);
    for (const sub of c.subcommands || []) known.add(`${c.name} ${sub.name}`);
  }
  const out: string[] = [];
  // One command per line, a line ending in a backslash going on in the next.
  const code = [...html.matchAll(/<(code|pre)\b[^>]*>([\s\S]*?)<\/\1>/g)]
    .flatMap((m) =>
      m[2]
        .replace(/<\/?(?:br|div)\b[^>]*>/g, "\n")
        .replace(/\\\s*\n/g, " ")
        .split("\n")
    )
    .map(text);
  for (const block of code)
    for (const m of block.matchAll(
      /(?<![/\w-])(?:@rsaglobaltech\/)?specgate ([a-z][a-z-]*)(?: ([a-z][a-z-]*))?([^#$]*)/g
    )) {
      const command = m[2] && known.has(`${m[1]} ${m[2]}`) ? `${m[1]} ${m[2]}` : m[1];
      if (!known.has(command)) out.push(`${file}: specgate ${command}`);
      const own = m[3].split(/(?:npx |npm |specgate )/)[0];
      for (const flag of own.match(/--[a-z][a-z-]+/g) || [])
        if (!OPTIONS.includes(flag)) out.push(`${file}: ${flag}`);
    }
  return out;
}

test("REQ-1032 SCN-1032a: the landing names only commands and options the CLI has", () => {
  for (const file of LANDINGS) {
    const html = page(file);
    assert.match(html, /specgate/);
    assert.deepEqual(invented(file, html), []);
  }
  assert.deepEqual(invented("index.html", "<code>specgate prove</code>"), [
    "index.html: specgate prove",
  ]);
  assert.deepEqual(
    invented("index.html", "<pre>npx @rsaglobaltech/specgate verify --sinse x</pre>"),
    ["index.html: --sinse"]
  );
});

/** The projects whose delivered requirements the page does not state as the projects page does. */
function wrongProjects(html: string): string[] {
  const seen = text(html);
  return fs
    .readFileSync(path.join(ROOT, "docs/projects/index.md"), "utf8")
    .split("\n")
    .filter((line: string) => /^\| \[/.test(line))
    .map((line: string) => {
      const cells = line.split("|").map((c) => c.trim());
      const [, name, slug] = /^\[([^\]]+)\]\(([^)]+)\.md\)/.exec(cells[1])!;
      const [, done, all] = /^(\d+) of (\d+)$/.exec(cells[4])!;
      return { name, slug, done, all };
    })
    .filter(({ slug, done, all }: Record<string, string>) => {
      const names: Record<string, string> = {
        bookings: "(?:Bookings|Reservas)",
        "credit-shop": "(?:Credit shop|Tienda a crédito)",
        "rebar-crew": "Rebar Crew",
        fincore: "FinCore",
        eventtech: "EventTech",
        healthtech: "HealthTech",
      };
      return !new RegExp(
        `${names[slug]}\\b(?:(?!\\d+ (?:of|de) \\d).)*?\\b${done} (?:of|de) ${all}\\b`
      ).test(seen);
    })
    .map(({ name }: Record<string, string>) => name);
}

test("REQ-1032 SCN-1032b: a project's figures are the projects page's", () => {
  for (const file of LANDINGS) {
    const html = body(page(file));
    assert.deepEqual(wrongProjects(html), [], file);
    const other = html
      .replace(/59( (?:of|de) )60/g, "60$160")
      .replace(/59(<[^>]*>)* (of|de) 60/g, "60 $2 60");
    assert.deepEqual(wrongProjects(other), ["FinCore"], file);
  }
});

test("REQ-1032 SCN-1032c: a result says which version it was measured on, and the page its own", () => {
  const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  for (const file of LANDINGS) {
    assert.ok(fs.readFileSync(path.join(ROOT, "docs", file), "utf8").includes(`v${version}`));
    const words = text(body(page(file)));
    const near = (figure: RegExp, measured: RegExp) => {
      const at = figure.exec(words);
      assert.ok(at, `${file}: ${figure}`);
      assert.match(words.slice(Math.max(0, at!.index - 200), at!.index + 500), measured, file);
    };
    near(/33 (?:of|de) 36/, /Specgate 1\.6/);
    near(/15 (?:of|de) 30/, /Specgate 1\.11/);
    near(/14 (?:of|de) 16/, /1\.12\.0/);
  }
});

// ── REQ-1033 ─────────────────────────────────────────────────────────────────

test("REQ-1033 SCN-1033a: every page of 1.12.0's site is still there, in both languages", () => {
  const pages = fs
    .readFileSync(path.join(ROOT, "tests/fixtures/site-1.12.0-pages.txt"), "utf8")
    .split(/\r?\n/)
    .filter(Boolean);
  assert.ok(pages.length > 1000 && pages.includes("es/openspec.html"));
  assert.deepEqual(
    pages.filter((p: string) => !fs.existsSync(path.join(SITE, p))),
    []
  );
});

test("REQ-1033 SCN-1033b: a section that moved leads to where it is now", () => {
  // The ids of the landing of 1.12.0.
  const old =
    "top studio pipeline boundary decide controls evidence second-exam watch projects harness compare";
  for (const file of LANDINGS) {
    const html = page(file);
    const moved = Object.fromEntries(
      [...html.matchAll(/^\s+([a-z-]+|"[a-z-]+"): "([^"]+)",$/gm)].map((m) => [
        m[1].replace(/"/g, ""),
        m[2],
      ])
    );
    for (const id of old.split(" ")) {
      if (!moved[id]) {
        assert.ok(html.includes(`id="${id}"`), `${file}#${id} goes nowhere`);
        continue;
      }
      const [target, hash] = moved[id].split("#");
      const there = target ? page(path.join(path.dirname(file), target)) : html;
      if (hash) assert.ok(there.includes(`id="${hash}"`), `${file}#${id} → ${moved[id]}`);
    }
    const [guide, hash] = moved.controls.split("#");
    const controls = page(path.join(path.dirname(file), guide));
    assert.match(controls.slice(controls.indexOf(`<h2 id="${hash}"`)), />C9</);
  }
});

// ── REQ-1034 ─────────────────────────────────────────────────────────────────

test("REQ-1034 SCN-1034a: with reduced motion or without 3D the page asks before moving anything", () => {
  assert.match(js, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  // The figure is behind the text: without WebGL it goes, and the text stays.
  assert.match(js, /getContext\("webgl2"/);
  for (const file of LANDINGS)
    assert.doesNotMatch(
      page(file).replace(/<svg[\s\S]*?<\/svg>/g, ""),
      /<animate|autoplay|<marquee/
    );
});

test("REQ-1034 SCN-1034b: without scripts every section, every tab and the commands are on the page", () => {
  for (const file of LANDINGS) {
    const html = body(page(file));
    // Closed parts are marked, not hidden: only a script can close them.
    const hidden = [...html.matchAll(/<[a-z]+\b[^>]*\shidden(?:[\s>=])[^>]*>/g)].map((m) => m[0]);
    assert.deepEqual(hidden, [], file);
    for (const m of html.matchAll(/aria-controls="([^"]+)"/g)) {
      if (m[1] === "results") continue;
      const at = html.indexOf(`id="${m[1]}"`);
      assert.ok(at > 0, `${file}: no panel #${m[1]}`);
      assert.ok(text(html.slice(at, at + 3000)).length > 60, `${file}: #${m[1]} is empty`);
    }
    assert.ok(text(html).includes("specgate init"));
  }
  assert.match(css, /\.js \[data-later\]\s*\{\s*display: none;/);
});

test("REQ-1034 SCN-1034c: the page is as wide as the phone, and the menu says whether it is open", () => {
  for (const file of [...LANDINGS, "what-was-measured.html", "es/what-was-measured.html"]) {
    const html = page(file);
    assert.match(html, /name="viewport" content="width=device-width/);
    assert.match(
      html.slice(0, html.indexOf("</header>")),
      /<button[^>]*aria-expanded="false"/,
      file
    );
  }
  assert.match(js, /setAttribute\(\s*"aria-expanded"/);
});

test("REQ-1034 SCN-1034d: the keyboard reaches everything a mouse does, and the focus is seen", () => {
  for (const file of LANDINGS) {
    const html = body(page(file));
    // Something to click that is neither a link nor a button cannot be reached.
    assert.doesNotMatch(html, /onclick=|tabindex="[1-9]/);
    assert.match(html, /<a[^>]*href="#[a-z]+"[^>]*>(?:Skip to|Saltar al|Ir al)/);
    for (const m of html.matchAll(/<[a-z]+\b[^>]*role="tab"[^>]*>/g))
      assert.match(m[0], /^<button\b/, m[0]);
  }
  assert.match(js, /ArrowRight/);
  assert.match(css, /:focus-visible/);
});
