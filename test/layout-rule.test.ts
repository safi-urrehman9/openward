/**
 * The page layout rule (docs/LAYOUT.md): one container and one spacing scale for every page, owned by
 * app/static/css/layout.css. The browser check (e2e/probe-layout.mjs) measures the pages; these tests stop the
 * old habit of giving a page its own width or a hard-coded bleed in the first place.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const dir = "app/static/css/";
const files = readdirSync(dir).filter((f) => f.endsWith(".css")).map((f) => [f, readFileSync(dir + f, "utf8")] as const);
const layout = readFileSync(dir + "layout.css", "utf8");
const rules = (css: string) => [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}@][^{}]*)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));

test("layout: the spacing scale, the container and the gutter are tokens in layout.css", () => {
  for (const t of ["--space-xs: 8px", "--space-sm: 12px", "--space-md: 16px", "--space-lg: 24px", "--space-xl: 40px", "--container: 72rem", "--measure: 46rem", "--text-page"]) assert.ok(layout.includes(t), t);
  assert.match(layout, /\bmain \{ max-width: calc\(var\(--container\) \+ 2 \* var\(--gutter\)\); margin-inline: auto;/);
});

test("layout: layout.css loads after every page stylesheet and before print", () => {
  const html = readFileSync("app/static/index.html", "utf8");
  const order = [...html.matchAll(/href="(css\/[^"]+)"/g)].map((m) => m[1]);
  assert.equal(order[order.length - 1], "css/print.css");
  assert.equal(order[order.length - 2], "css/layout.css");
});

test("layout: no other stylesheet gives a page its own width", () => {
  const isPage = (sel: string) => /^(#app\[[^\]]+\]\s+)?main(\.[\w-]+)*$/.test(sel.trim());
  for (const [f, css] of files) {
    if (["layout.css", "world.css", "print.css"].includes(f)) continue;
    for (const r of rules(css)) if (r.sel.split(",").some(isPage) && /max-width\s*:/.test(r.body)) assert.fail(`${f}: "${r.sel}" sets a width on a page; change --container in layout.css instead`);
  }
});

test("layout: full-width bars take their bleed from the gutter token, not a fixed 1rem", () => {
  for (const bar of [".calc-filter", ".filter-bar", ".drug-head", ".case-bar", ".cat-chips", ".ward-rail"]) {
    assert.match(layout, new RegExp(`${bar.replace(".", "\\.")}[^{]*\\{[^}]*margin-inline: calc\\(var\\(--gutter\\) \\* -1\\)`), bar);
  }
});

test("layout: the rhythm uses three distances only (12, 24, 40)", () => {
  const rhythm = layout.slice(layout.indexOf("3. Vertical rhythm"), layout.indexOf("4. Titles"));
  const used = new Set([...rhythm.matchAll(/margin-top: var\(--space-(\w+)\)/g)].map((m) => m[1]));
  assert.deepEqual([...used].sort(), ["lg", "sm", "xl"]);
});
