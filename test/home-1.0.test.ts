import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { Study, STUDY_KEY, LAST_KEY, weekStrip, lastPath } from "../app/src/study.js";

const DAY = 86_400_000;
function setup(store = new Map<string, string>(), now = Date.UTC(2026, 11, 17, 6)) { // Thursday
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => {}, copy: async () => {},
    clock: { now: () => now, tzOffsetMin: () => 0 },
  });
  return { doc, app, store, now };
}

test("old saved study data (no days key) still loads", () => {
  const old = { v: 1, cards: { "case:abc:1": { box: 2, due: 5, right: 1, wrong: 0, last: 2 }, "ecg:x": { box: 1, due: 3, right: 0, wrong: 1, last: 2 } }, marks: ["case:abc"] };
  const store = new Map([[STUDY_KEY, JSON.stringify(old)]]);
  const d = new Study({ getItem: (k) => store.get(k) ?? null, setItem: () => {} }).load();
  assert.equal(Object.keys(d.cards).length, 2);
  assert.deepEqual(d.marks, ["case:abc"]);
  assert.equal(d.days, undefined);
});

test("week strip runs Monday to Sunday and marks active days", () => {
  const today = Math.floor(Date.UTC(2026, 11, 17) / DAY); // Thursday
  const w = weekStrip([today - 3, today - 1, today - 20], today);
  assert.deepEqual(w.map((d) => d.label), ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  assert.deepEqual(w.map((d) => d.active), [true, false, true, false, false, false, false]);
  assert.equal(w.findIndex((d) => d.today), 3);
});

test("last route keeps the path only, never calculator inputs", async () => {
  assert.equal(lastPath("#/c/gcs?eye=4&verbal=5"), "#/c/gcs");
  assert.equal(lastPath("#/"), null);
  assert.equal(lastPath("#/abx?q=sepsis"), "#/abx");
  const { app, store } = setup();
  await app.render("#/c/cockcroft-gault?age=70&weight=60&creatinine=1.2");
  assert.equal(store.get(LAST_KEY), "#/c/cockcroft-gault");
  assert.ok(![...store.values()].some((v) => v.includes("70") && v.includes("weight")));
});

test("home shows Continue, progress rows, week strip and tour targets", async () => {
  const { app, doc, store } = setup();
  await app.render("");
  assert.equal(doc.getElementById("continue-card"), null, "no Continue on a first visit");
  for (const t of ["search", "today", "practice"]) assert.ok(doc.querySelector(`[data-tour="${t}"]`), t);
  assert.equal(doc.querySelectorAll("[data-progress]").length, 3);
  assert.equal(doc.querySelectorAll("ol.week-strip li").length, 7);
  store.set(LAST_KEY, "#/c/gcs");
  await app.render("");
  assert.equal(doc.getElementById("continue-card")!.getAttribute("href"), "#/c/gcs");
});

test("progress rows and week strip read the Study store", async () => {
  const { app, doc, store, now } = setup();
  const study = new Study({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }, { now: () => now, tzOffsetMin: () => 0 });
  study.record("drug:levetiracetam", true);
  study.record("ecg:nsr", false);
  await app.render("");
  const row = (k: string) => doc.querySelector(`[data-progress="${k}"] .count`)!.textContent;
  assert.match(row("drugs")!, /^\d+ of \d+$/);
  assert.ok(doc.querySelectorAll("ol.week-strip li.on").length === 1);
  assert.ok(doc.querySelector('ol.week-strip li[aria-current="date"]'));
});

test("study page: empty state, then due count and Start review", async () => {
  const { app, doc, store, now } = setup();
  await app.render("#/study");
  assert.equal(doc.getElementById("study-due-count")!.textContent, "0");
  assert.equal(doc.getElementById("study-start"), null);
  assert.ok(doc.getElementById("study-start-none"));
  const study = new Study({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }, { now: () => now - 5 * DAY, tzOffsetMin: () => 0 });
  const id = [...Object.keys({})].length ? "" : "drug:" + (await import("../src/modules/clinical/drugs/data.js")).DRUGS[0].id;
  study.record(id, false);
  await app.render("#/study");
  assert.equal(doc.getElementById("study-due-count")!.textContent, "1");
  assert.ok(doc.getElementById("study-start")!.getAttribute("href")!.startsWith("#/drugs/quiz"));
  assert.equal(doc.querySelectorAll("#study-progress tbody tr td.tried progress").length, 3, "one progress display: bars sit in the table");
  assert.equal(doc.getElementById("study-areas"), null);
});
