/**
 * Both exams on the landing page (REQ-762), and the guide "What was measured":
 * where each control runs (REQ-763) and the nine controls with what agents
 * tried (REQ-764), in English and Spanish.
 */
import test from "node:test";
import assert from "node:assert/strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buildSite } = require("../../scripts/docs/build-site");

const SITE = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-evidence-"));
buildSite(SITE);
test.after(() => fs.rmSync(SITE, { recursive: true, force: true }));

const page = (file: string): string => fs.readFileSync(path.join(SITE, file), "utf8");
const text = (html: string) =>
  html
    .replace(/<svg[\s\S]*?<\/svg>/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/\s+/g, " ");
/** The landing's section of results. */
const results = (html: string) => {
  const from = html.indexOf('id="evidence"');
  return html.slice(from, html.indexOf("</section>", from));
};
const LANGS = [
  { dir: "", of: "of", p: "p < 0.001", times: "1.8 times as long", none: /showed no advantage/ },
  { dir: "es/", of: "de", p: "p < 0,001", times: "1,8 veces", none: /no demostró ventaja/ },
];

test("REQ-762 SCN-762a: one section shows both exams, the one with no advantage too", () => {
  for (const { dir, of, p, times, none } of LANGS) {
    const section = text(results(page(`${dir}index.html`)));
    for (const figure of [
      `16 ${of} 36`,
      `33 ${of} 36`,
      p,
      `17 ${of} 30`,
      `15 ${of} 30`,
      times,
      "Claude Haiku",
      "1.6",
      "1.11",
    ])
      assert.ok(section.includes(figure), `${dir}index.html: ${figure} in "${section}"`);
    assert.match(section, none);
  }
});

test("REQ-762 SCN-762b: that section leads to the guide, in the page's language", () => {
  for (const { dir } of LANGS) {
    assert.match(results(page(`${dir}index.html`)), /href="\.\/what-was-measured\.html"/);
    const guide = page(`${dir}what-was-measured.html`);
    assert.match(guide, dir ? /<html lang="es"/ : /<html lang="en"/);
    assert.match(guide, dir ? /Qué se ha medido/ : /What was measured/);
  }
});

test("REQ-763 SCN-763a: named figures — the trust boundary with the outside judge, and the guard's decision", () => {
  for (const { dir } of LANGS) {
    const figures = [
      ...page(`${dir}what-was-measured.html`).matchAll(/<figure[\s\S]*?<\/figure>/g),
    ].map((m) => m[0]);
    const named = (re: RegExp) =>
      figures.find((f) => {
        const label = (/role="img"[^>]*aria-label="([^"]+)"/.exec(f) || [])[1] || "";
        return re.test(label) && /<figcaption/.test(f);
      });
    const boundary = named(dir ? /frontera de confianza/i : /trust boundary/i);
    assert.ok(boundary, `${dir}: a figure named for the trust boundary, with a caption`);
    assert.match(boundary!, dir ? /juez externo/i : /outside judge/i);
    assert.ok(named(/guard/i), `${dir}: a figure named for the guard's decision, with a caption`);
  }
});

test("REQ-764 SCN-764a: both guides list C1 to C9, the Spanish one in Spanish", () => {
  const en = page("what-was-measured.html");
  const es = page("es/what-was-measured.html");
  for (let i = 1; i <= 9; i++) {
    assert.match(en, new RegExp(`>C${i}<`), `en: C${i}`);
    assert.match(es, new RegExp(`>C${i}<`), `es: C${i}`);
  }
  assert.match(en, /What an agent tried/);
  assert.match(es, /Lo que intentó un agente/);
  assert.match(es, /Juez externo/);
});
