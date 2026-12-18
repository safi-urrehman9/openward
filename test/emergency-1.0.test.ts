import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { decodeRoute } from "../app/src/model.js";
import { emergencyTiles, MODE_KEY } from "../app/src/pages/emergency.js";
import { emptyHits } from "../app/src/palette.js";
import { CALCULATORS } from "../src/calc.js";
import { allCss } from "./css-all.js";
import { SITUATIONS } from "../app/src/pages/ward.js";

function setup(store = new Map<string, string>()) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => {}, copy: async () => {},
  });
  return { doc, app, store, dom };
}

test("route #/emergency decodes and other routes are unchanged", () => {
  assert.deepEqual(decodeRoute("#/emergency"), { view: "emergency" });
  assert.deepEqual(decodeRoute("#/"), { view: "home" });
  assert.equal(decodeRoute("#/study").view, "study");
});

test("every emergency tile points at a real calculator or a fixed guide route", () => {
  const tiles = emergencyTiles();
  assert.ok(tiles.length >= 14);
  for (const t of tiles) {
    if (t.href.startsWith("#/c/")) assert.ok(CALCULATORS.some((c) => `#/c/${c.id}` === t.href), t.href);
    else assert.ok(["#/abx", "#/ecg"].includes(t.href), t.href);
  }
  for (const id of ["gcs", "nihss", "thrombolysis-checklist", "status-epilepticus", "snakebite-asv", "potassium-infusion"]) assert.ok(tiles.some((t) => t.href === `#/c/${id}`), id);
});

test("emergency page: search is focused on open, tiles are links, nothing is stored", async () => {
  const { doc, app, store } = setup();
  await app.render("#/emergency");
  const box = doc.getElementById("em-search") as HTMLInputElement;
  assert.equal(doc.activeElement, box);
  assert.equal(doc.title, "On the ward · Wardo");
  assert.ok(doc.querySelectorAll("a.em-tile").length >= 14);
  box.value = "glasgow"; box.dispatchEvent(new doc.defaultView!.Event("input", { bubbles: true }));
  assert.ok(doc.querySelector('#em-results a[href="#/c/gcs"]'));
  assert.equal([...store.keys()].some((k) => k.includes("glasgow")), false);
  assert.equal([...store.values()].some((v) => v.includes("glasgow")), false);
});

test("home switch: Study when unset, On the ward remembered, tour and study cards hidden on the ward", async () => {
  const { doc, app, store } = setup();
  await app.render("#/");
  assert.equal(doc.querySelector('[data-mode="study"]')!.getAttribute("aria-pressed"), "true");
  assert.ok(doc.getElementById("practice"));
  (doc.querySelector('[data-mode="ward"]') as HTMLElement).click();
  assert.equal(store.get(MODE_KEY), "ward");
  assert.equal(doc.querySelector(".today"), null);
  assert.ok(doc.querySelector("#ward-rail a.sit"));
  assert.ok(doc.getElementById("search"));
  await app.render("#/");
  assert.equal(doc.querySelector('[data-mode="ward"]')!.getAttribute("aria-pressed"), "true");
  assert.equal(doc.getElementById("tour"), null);
  (doc.getElementById("em-to-study") as HTMLElement).click();
  assert.equal(store.get(MODE_KEY), "study");
  assert.ok(doc.querySelector(".today"));
});

test("tap budget: Emergency is one link from any screen, any tile is one link to its tool", async () => {
  const { doc, app } = setup();
  for (const hash of ["#/", "#/cases", "#/ecg", "#/abx", "#/fluids", "#/calcs", "#/c/gcs", "#/about", "#/study", "#/emergency"]) {
    await app.render(hash);
    const top = doc.querySelector('a.top-emerg[href="#/emergency"]');
    const rail = doc.querySelector('a.rail-emerg[href="#/emergency"]');
    assert.ok(top && rail, `emergency link on ${hash}`);
  }
  assert.equal(doc.querySelectorAll(".tabs a.tab").length, 6);
  assert.equal(doc.querySelector(".tabs a.tab")!.textContent, "Home");
  assert.equal(doc.querySelector(".menu nav a")!.getAttribute("href"), "#/emergency");
  assert.equal(doc.querySelector(".rail > a:nth-child(2)")!.getAttribute("href"), "#/emergency");
  // Home on the ward: every emergency tile is a plain link to its calculator or guide.
  doc.defaultView!.localStorage?.clear?.();
  await app.render("#/");
  (doc.querySelector('[data-mode="ward"]') as HTMLElement).click();
  const hrefs = [...doc.querySelectorAll("#ward-rail a.sit")].map((a) => a.getAttribute("href"));
  assert.deepEqual(hrefs, SITUATIONS.map((s) => `#/c/${s.id}`));
  for (const a of doc.querySelectorAll("#ward-rail a.sit")) {
    const href = a.getAttribute("href")!;
    await app.render(href);
    if (href.startsWith("#/c/")) assert.ok(doc.querySelector("main.calc-page"), href);
  }
});

test("palette suggestions list Emergency first", () => {
  assert.equal(emptyHits([])[0].href, "#/emergency");
});

test("CSS: tiles are at least 64 px tall, two to a row on phones; the top button shows on phones only", () => {
  const css = allCss();
  assert.match(css, /\.em-tile \{[^}]*min-height: 64px/);
  assert.match(css, /ul\.em-tiles \{[^}]*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.top, \.tabs \{ display: none; \}/);
  assert.doesNotMatch(css, /em-tile[^{]*\{[^}]*(gradient|blur|box-shadow)/);
});
