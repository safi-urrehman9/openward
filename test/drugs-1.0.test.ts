/** 1.0: Antibiotics segmented control, drug list filter, drug page sections and status cards, SmPC "read at" display, stacked compare. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { DRUGS, readAt, isHeld, formatDose, statusLabel, drugFamily, renderDrug } from "../src/modules/clinical/drugs/index.js";

const ROOT = new URL("../../", import.meta.url);
function setup() {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://openward.example/" });
  const doc = dom.window.document;
  const store = new Map<string, string>();
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://openward.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => undefined, copy: async () => undefined,
    clock: { now: () => Date.UTC(2026, 11, 17, 6, 30), tzOffsetMin: () => -330 },
  });
  return { doc, app };
}

test("readAt drops only a leading section number", () => {
  assert.equal(readAt("4.2 3-5 mg/kg/day"), "3-5 mg/kg/day");
  assert.equal(readAt("4.2: 500 mg four times a day"), "500 mg four times a day");
  assert.equal(readAt("4.2 renal table"), "renal table");
  assert.equal(readAt("Renal table"), "Renal table");
  assert.equal(readAt("2g IV q8h"), "2g IV q8h");
  assert.equal(readAt("4.5g IV q6h"), "4.5g IV q6h");
  assert.equal(readAt("4.5 g IV q6h"), "4.5 g IV q6h");
  assert.equal(readAt("5.1.2 children"), "children");
});

test("stored evidence keeps the section number; the page does not show it", async () => {
  const withNumber = DRUGS.flatMap((d) => d.facts.flatMap((f) => f.sources.map((s) => ({ d, f, s })))).filter((x) => /^\d+\.\d+\s/.test(x.s.where));
  assert.ok(withNumber.length > 0, "data has section-numbered quotes");
  const sample = withNumber.find((x) => isHeld(x.f))!;
  assert.match(sample.s.where, /^\d+\.\d+\s/, "stored string unchanged");
  const { doc, app } = setup();
  for (const d of new Set(withNumber.map((x) => x.d))) {
    await app.render(`#/drugs/${d.id}`);
    const shown = [...doc.querySelectorAll(".fact-sources li .sub")].map((e) => e.textContent);
    for (const f of d.facts) for (const s of f.sources) if (s.where) assert.ok(shown.includes(` (read at: ${readAt(s.where)})`), `${d.id}/${f.id}: ${s.where}`);
    for (const t of shown) assert.doesNotMatch(t!, /read at: 4\.\d+[: ]+(?!g\b)/, d.id);
  }
  await app.render(`#/drugs/${sample.d.id}`);
  assert.ok(doc.querySelector(`tr[data-fact="${sample.f.id}"]`)!.textContent!.includes(`read at: ${readAt(sample.s.where)}`));
  assert.doesNotMatch(renderDrug(sample.d), /read at: 4\.2 /);
  const raw = readFileSync(new URL("src/modules/clinical/drugs/data.ts", ROOT), "utf8");
  assert.ok(raw.includes(JSON.stringify(sample.s.where)), "data.ts still holds the verbatim string");
});

test("segmented control appears on all four views with the right one current", async () => {
  const { doc, app } = setup();
  const cases: Array<[string, string]> = [["#/drugs", "drugs"], ["#/abx", "regimens"], ["#/drugs/compare", "compare"], ["#/drugs/quiz", "quiz"]];
  for (const [hash, view] of cases) {
    await app.render(hash);
    const links = [...doc.querySelectorAll("nav.seg a")];
    assert.deepEqual(links.map((a) => a.getAttribute("href")), ["#/drugs", "#/abx", "#/drugs/compare", "#/drugs/quiz"], hash);
    assert.deepEqual(links.map((a) => a.textContent), ["Drugs", "Regimens", "Compare", "Quiz"]);
    const cur = links.filter((a) => a.getAttribute("aria-current") === "page");
    assert.equal(cur.length, 1, hash);
    assert.equal(cur[0].getAttribute("data-view"), view);
  }
});

test("drug list: class chips filter, combine with the text filter, and report the count", async () => {
  const { doc, app } = setup();
  await app.render("#/drugs");
  const chips = [...doc.querySelectorAll<HTMLButtonElement>("button[data-family-filter]")];
  assert.equal(chips[0].textContent, "All");
  assert.equal(chips[0].getAttribute("aria-pressed"), "true");
  const fam = drugFamily(DRUGS[0]);
  const chip = chips.find((c) => c.getAttribute("data-family-filter") === fam)!;
  chip.click();
  const want = DRUGS.filter((d) => drugFamily(d) === fam).map((d) => d.id).sort();
  const shown = () => [...doc.querySelectorAll("[data-drug-link]")].map((a) => a.getAttribute("data-drug-link")!).sort();
  assert.deepEqual(shown(), want);
  assert.equal(doc.querySelector(`button[data-family-filter="${fam}"]`)!.getAttribute("aria-pressed"), "true");
  assert.equal(doc.getElementById("drug-count")!.textContent, `${want.length} of ${DRUGS.length} drugs`);
  doc.querySelector<HTMLButtonElement>('button[data-family-filter=""]')!.click();
  assert.equal(shown().length, DRUGS.length);
  assert.ok(doc.querySelector(".drug-link .tally-item svg"), "rows carry an icon beside the words");
});

test("drug page: sticky header, section strip, each section present, status in words and icon", async () => {
  const d = DRUGS.find((x) => x.facts.some(isHeld) && x.facts.some((f) => !isHeld(f)))!;
  const { doc, app } = setup();
  await app.render(`#/drugs/${d.id}`);
  const head = doc.querySelector("header.drug-head")!;
  assert.equal(head.querySelector("h1")!.textContent, d.name);
  assert.ok(doc.querySelector("main #bookmark"));
  assert.match(head.querySelector("#drug-status")!.textContent!, /Unreviewed|Signed off/);
  assert.ok(doc.querySelector(".head-meta")!.textContent!.includes(d.class));
  const strip = [...head.querySelectorAll(".sec-strip a")];
  assert.deepEqual(strip.map((a) => a.textContent), ["Dose check", "Kidney and liver", "Safety", "Sources", "Practice"]);
  for (const a of strip) assert.ok(doc.getElementById(`sec-${a.getAttribute("data-sec")}`), a.textContent!);
  strip[2].dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true, cancelable: true }));
  assert.equal(strip[2].getAttribute("aria-current"), "true");
  assert.equal(strip.filter((a) => a.hasAttribute("aria-current")).length, 1);
  for (const f of d.facts) {
    const row = doc.querySelector(`tr[data-fact="${f.id}"]`)!;
    const badge = row.querySelector(".badge")!;
    assert.ok(badge.querySelector("svg"), "icon");
    assert.equal(badge.textContent, statusLabel(f.status, f.independentSources));
    assert.equal(row.querySelectorAll("[data-status]").length, 0);
  }
  assert.ok(doc.querySelector('#sec-practice a[href="#/drugs/quiz?id=' + d.id + '"]'));
});

test("held card: no chosen value, every source's own number listed", async () => {
  const { doc, app } = setup();
  for (const d of DRUGS) {
    await app.render(`#/drugs/${d.id}`);
    for (const f of d.facts.filter(isHeld)) {
      const row = doc.querySelector(`tr[data-fact="${f.id}"]`)!;
      assert.equal(row.querySelectorAll(".value").length, 0, `${d.id}/${f.id}: held shows no headline value`);
      assert.match(row.textContent!, /No value chosen/);
      assert.equal(row.querySelectorAll(".fact-sources li").length, f.sources.length);
      assert.match(row.querySelector(".badge")!.textContent!, /^Held/);
    }
    for (const f of d.facts.filter((x) => !isHeld(x))) {
      const row = doc.querySelector(`tr[data-fact="${f.id}"]`)!;
      assert.equal(row.querySelectorAll(".value").length, 1);
      const src = f.sources.find((s) => s.role === "primary") ?? f.sources[0];
      assert.equal(row.querySelector(".value")!.textContent, formatDose(src.value));
    }
  }
});

test("compare: cells carry the drug name so phones can stack them, columns stay for desktop", async () => {
  const { doc, app } = setup();
  await app.render("#/drugs/compare?ids=vancomycin,linezolid");
  const row = doc.querySelector("table.compare tbody tr")!;
  assert.deepEqual([...row.querySelectorAll("td")].map((td) => td.getAttribute("data-drug")), ["Vancomycin (IV)", "Linezolid"]);
  const css = readFileSync(new URL("app/static/css/drugs.css", ROOT), "utf8");
  assert.match(css, /@media \(max-width: 700px\)[\s\S]*table\.compare td::before/);
});

test("css: no gradients, blur or pill radii in the drugs sheet", () => {
  const css = readFileSync(new URL("app/static/css/drugs.css", ROOT), "utf8");
  assert.doesNotMatch(css, /gradient|blur|text-shadow|border-radius:\s*(9{2,}|50%|\d{2,}px)/);
});
