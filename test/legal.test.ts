/** Legal pages: routes, in-app screens, static pages, and the facts the privacy policy states about the code. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { decodeRoute } from "../app/src/model.js";
import { LEGAL_DOCS, LEGAL_SLUGS, PRIVACY } from "../app/src/pages/legal-text.js";

const root = new URL("../../", import.meta.url);
function setup() {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://openward.example/" });
  const store = new Map<string, string>();
  const app = mount(dom.window.document.getElementById("app")!, {
    doc: dom.window.document, baseUrl: "https://openward.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => undefined, copy: async () => undefined,
  });
  return { doc: dom.window.document, app, store };
}
const flat = (slug: (typeof LEGAL_SLUGS)[number]) => LEGAL_DOCS[slug].sections.flatMap((s) => [s.h, ...s.body.flat()]).join("\n");

test("legal: routes decode and every page renders with its title and sections", async () => {
  for (const slug of LEGAL_SLUGS) {
    assert.deepEqual(decodeRoute(`#/${slug}`), { view: "legal", doc: slug });
    const { doc, app } = setup();
    await app.render(`#/${slug}`);
    assert.equal(doc.querySelector("h1")?.textContent, LEGAL_DOCS[slug].title);
    assert.equal(doc.querySelectorAll("main h2").length, LEGAL_DOCS[slug].sections.length);
    assert.match(doc.title, new RegExp(`${LEGAL_DOCS[slug].title} · OpenWard`));
  }
});

const appFilesAll = (dir = "app/src/"): string[] => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? appFilesAll(`${dir}${e.name}/`) : e.name.endsWith(".ts") ? [`${dir}${e.name}`] : []);

test("legal: About links to all three pages", async () => {
  const { doc, app } = setup();
  await app.render("#/about");
  for (const slug of LEGAL_SLUGS) assert.ok(doc.querySelector(`main a[href="./${slug}/"]`), slug);
});

test("legal: the disclaimer says unreviewed, not a medical device, and the terms point to it", () => {
  assert.match(flat("disclaimer"), /unreviewed until a named doctor/i);
  assert.match(flat("disclaimer"), /not a medical device/i);
  assert.match(flat("terms"), /medical disclaimer/i);
});

test("legal: the privacy policy matches the code (storage keys, no network calls, no logging)", () => {
  // Every localStorage key the app uses is covered by what the policy lists: favourites/recent, study, theme, motion.
  const src = appFilesAll().map((f) => readFileSync(new URL(f, root), "utf8")).join("\n");
  const keys = [...src.matchAll(/["'](cc\.[a-z.0-9]+|ow\.[a-z]+)["']/g)].map((m) => m[1]).sort();
  assert.deepEqual([...new Set(keys)], ["cc.favourites", "cc.recent", "cc.study.v1", "ow.install", "ow.last", "ow.mode", "ow.motion", "ow.theme", "ow.tour"], "a new storage key needs a line in the privacy policy");
  // The app makes no requests of its own beyond its service worker and lazy imports.
  const appFiles = (dir: string): string[] => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? appFiles(`${dir}${e.name}/`) : e.name.endsWith(".ts") ? [`${dir}${e.name}`] : []);
  for (const f of appFiles("app/src/")) assert.doesNotMatch(readFileSync(new URL(f, root), "utf8"), /\bfetch\(|XMLHttpRequest|sendBeacon|document\.cookie/, `${f} talks to the network or sets cookies`);
  // Both Workers have request logging off, as the policy says.
  for (const f of ["wrangler.jsonc", "wrangler.app.jsonc"]) assert.match(readFileSync(new URL(f, root), "utf8"), /"observability":\s*\{\s*"enabled":\s*false/);
  assert.match(flat("privacy"), /Cloudflare/);
  assert.match(PRIVACY.lede, /no accounts, no analytics and no cookies/);
});

test("legal: the build wrote a static page for each, and the offline cache lists it", () => {
  for (const slug of LEGAL_SLUGS) {
    const p = new URL(`app/build/${slug}/index.html`, root);
    assert.ok(existsSync(p), `${slug}/index.html`);
    const html = readFileSync(p, "utf8");
    assert.match(html, new RegExp(`<h1>${LEGAL_DOCS[slug].title}</h1>`));
    assert.doesNotMatch(html, /<script/i);
    assert.equal((html.match(/<h2>/g) ?? []).length, LEGAL_DOCS[slug].sections.length);
  }
  const sw = readFileSync(new URL("app/build/sw.js", root), "utf8");
  for (const slug of LEGAL_SLUGS) assert.ok(sw.includes(`./${slug}/index.html`));
});
