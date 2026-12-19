/** 1.0 calculators: filter, category chips, favourites and recent pinned on top, stars, title status, share link. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { CALCULATORS } from "../src/index.js";

function setup(store: Map<string, string> = new Map()) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const copied: string[] = [];
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => {}, copy: async (t) => { copied.push(t); },
  });
  return { doc, app, copied, store, win: dom.window };
}
const ids = (doc: Document) => [...doc.querySelectorAll("#calcs-list [data-calc-link]")].map((a) => a.getAttribute("data-calc-link")!);

test("calcs list: one card per calculator, chips filter by system, All restores", async () => {
  const { doc, app } = setup();
  await app.render("#/calcs");
  assert.equal(ids(doc).length, CALCULATORS.length);
  const chip = doc.querySelector('[data-chip="renal"]') as HTMLButtonElement;
  chip.click();
  const renal = CALCULATORS.filter((c) => c.category === "renal").map((c) => c.id);
  assert.deepEqual(ids(doc).sort(), renal.sort());
  assert.equal(chip.getAttribute("aria-pressed"), "true");
  (doc.querySelector('[data-chip=""]') as HTMLButtonElement).click();
  assert.equal(ids(doc).length, CALCULATORS.length);
});

test("calcs list: filter box combines with the chip", async () => {
  const { doc, app, win } = setup();
  await app.render("#/calcs");
  (doc.querySelector('[data-chip="renal"]') as HTMLButtonElement).click();
  const box = doc.getElementById("search") as HTMLInputElement;
  box.value = "eGFR"; box.dispatchEvent(new win.Event("input"));
  const got = ids(doc);
  assert.ok(got.includes("ckd-epi-2021"));
  for (const id of got) assert.equal(CALCULATORS.find((c) => c.id === id)!.category, "renal");
});

test("calcs list: star pins a calculator under Favourites, first group, and unpressing removes it", async () => {
  const store = new Map<string, string>();
  const { doc, app } = setup(store);
  await app.render("#/calcs");
  const star = doc.querySelector('[data-star="qtc"]') as HTMLButtonElement;
  assert.equal(star.getAttribute("aria-pressed"), "false");
  star.click();
  assert.deepEqual(JSON.parse(store.get("cc.favourites")!), ["qtc"]);
  const first = doc.querySelector("#calcs-list h2")!;
  assert.equal(first.textContent, "Favourites");
  assert.equal(doc.querySelector('#calcs-list [data-group="favourites"] + ul [data-calc-link]')!.getAttribute("data-calc-link"), "qtc");
  assert.equal(doc.activeElement?.getAttribute("data-star"), "qtc");
  (doc.querySelector('#calcs-list [data-star="qtc"]') as HTMLButtonElement).click();
  assert.equal(doc.querySelector('[data-group="favourites"]'), null);
});

test("calcs list: recent comes after favourites and skips favourited ones", async () => {
  const store = new Map<string, string>();
  const s1 = setup(store);
  await s1.app.render("#/c/qtc");
  await s1.app.render("#/c/news2");
  (s1.doc.querySelector("button.fav") as HTMLButtonElement).click();
  await s1.app.render("#/calcs");
  const groups = [...s1.doc.querySelectorAll("#calcs-list h2")].map((h) => h.textContent);
  assert.deepEqual(groups.slice(0, 2), ["Favourites", "Recent"]);
  assert.deepEqual([...s1.doc.querySelectorAll('[data-group="recent"] + ul [data-calc-link]')].map((a) => a.getAttribute("data-calc-link")), ["qtc"]);
});

test("calculator page: review status sits beside the title in words, favourite and share link work", async () => {
  const { doc, app, copied } = setup();
  await app.render("#/c/qtc?qtMs=440&heartRate=90");
  const row = doc.querySelector(".title-row")!;
  assert.ok(row.querySelector("h1") && row.querySelector(".status-chip"));
  assert.match(row.querySelector(".status-chip")!.textContent!, /Not reviewed/);
  assert.ok(row.querySelector("button.fav"));
  (doc.querySelector('[data-action="copy-link"]') as HTMLButtonElement).click();
  await new Promise((r) => setTimeout(r, 0));
  assert.match(copied[0], /#\/c\/qtc\?/);
  assert.equal(doc.querySelector('[data-action="copy-link"]')!.textContent, "Copied", "the button says it copied");
});

test("fluids: tools still listed, each with a favourite star", async () => {
  const { doc, app } = setup();
  await app.render("#/fluids");
  for (const id of ["maintenance-fluids", "sodium-correction", "abg", "potassium-infusion"]) {
    assert.ok(doc.querySelector(`[data-calc-link="${id}"]`), id);
    assert.ok(doc.querySelector(`[data-star="${id}"]`), id);
  }
});
