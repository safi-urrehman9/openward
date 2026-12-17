/**
 * 0.9.0: drug pages, the held-dose rule, compare, the drug quiz, streak/accuracy, the connector's drug tool,
 * and the two verification fixes (osmolal gap glucose constant, Greek mu accepted for the micro sign).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { JSDOM } from "jsdom";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { mount } from "../app/src/ui.js";
import { decodeRoute, parseForm } from "../app/src/model.js";
import { Study, sanitize, type Clock } from "../app/src/study.js";
import { quizFor } from "../app/src/pages/drugs.js";
import { CALCULATORS, run, K, DISCLAIMER } from "../src/calc.js";
import { DRUGS, getDrug, searchDrugs, formatDose, renderDrug, drugFamily, factCounts, isHeld, FAMILY_ORDER } from "../src/index.js";
import { buildServer } from "../src/mcp/server.js";

const ROOT = new URL("../../", import.meta.url); // dist/test -> repo root
const IST = -330;
function setup(store = new Map<string, string>(), now = Date.UTC(2026, 11, 17, 6, 30)) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://openward.example/" });
  const doc = dom.window.document;
  const hashes: string[] = [];
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://openward.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: (h) => void hashes.push(h), copy: async () => undefined,
    clock: { now: () => now, tzOffsetMin: () => IST },
  });
  return { dom, doc, app, store, hashes };
}
const fire = (el: Element, type: string) => el.dispatchEvent(new el.ownerDocument.defaultView!.Event(type, { bubbles: true }));

// ---------------- content ----------------
test("drugs: one page per content file, each with evidence, citations and the unreviewed label", () => {
  const files = readdirSync(new URL("content/drugs/", ROOT)).filter((f) => f.endsWith(".json"));
  assert.equal(DRUGS.length, files.length);
  for (const d of DRUGS) {
    assert.ok(d.facts.length > 0, `${d.id}: dose facts`);
    assert.ok(d.citations.length >= 2, `${d.id}: citations`);
    for (const c of d.citations) assert.match(c.url, /^https:\/\//);
    assert.match(d.sourceCheckedOn, /^\d{4}-\d{2}-\d{2}$/);
    if (d.review.status !== "signed") assert.match(d.disclaimer, /unreviewed/i, `${d.id}: unreviewed label`);
    else assert.ok(d.review.reviewer && d.review.date);
    for (const f of d.facts) {
      for (const s of f.sources) { assert.match(s.retrieved, /^\d{4}-\d{2}-\d{2}$/, `${d.id}/${f.id}`); assert.match(s.url, /^https:\/\//); }
      assert.ok(["agree", "disagree", "single-source", "partial"].includes(f.status));
      if (f.status === "agree") assert.ok(f.independentSources >= 2, `${d.id}/${f.id}: agree needs 2 sources`);
    }
  }
});

test("drugs: verdicts are recomputed at build time and match the gate's checker", async () => {
  const { checkFact } = await import(new URL("verification/scripts/cross-check-doses.mjs", ROOT).href) as { checkFact: (f: unknown) => { status: string } };
  for (const d of DRUGS) {
    const ev = JSON.parse(readFileSync(new URL(`verification/evidence/doses/${d.id}.json`, ROOT), "utf8"));
    for (const f of ev.facts) {
      assert.equal(d.facts.find((x) => x.id === f.id)!.status, checkFact(f).status, `${d.id}/${f.id}`);
    }
  }
});

test("drugs: no generated page claims review it does not have", () => {
  for (const d of DRUGS) {
    const text = JSON.stringify(d);
    if (d.review.status !== "signed") assert.doesNotMatch(text, /\b(clinically reviewed|doctor[- ]approved|signed off by)\b/i, d.id);
  }
});

test("drugs: dose formatting shows only what the source record holds", () => {
  assert.equal(formatDose({ amountLow: 15, amountHigh: 20, unit: "mg", per: "kg", intervalHours: 12 }), "15 to 20 mg/kg, every 12 h");
  assert.equal(formatDose({ amount: 1, unit: "g", per: "dose", route: "IV", intervalHours: 8 }), "1 g per dose, IV, every 8 h");
  assert.equal(formatDose({ maxDaily: 6, unit: "g" }), "maximum 6 g a day");
  assert.equal(formatDose({ amount: 9000000, unit: "IU" }), "9,000,000 IU");
  assert.equal(formatDose({ amountHigh: 5, unit: "mg", per: "kg" }), "up to 5 mg/kg");
  assert.equal(formatDose(null), "no number given");
  assert.equal(formatDose({}), "no number given");
});

test("drugs: search, families and lookups", () => {
  assert.equal(searchDrugs("vancomycin")[0].id, "vancomycin");
  assert.ok(searchDrugs("carbapenem").length >= 3 && searchDrugs("carbapenem").every((d) => drugFamily(d) === "Carbapenems and monobactams"));
  assert.deepEqual(searchDrugs("zzzz"), []);
  assert.equal(getDrug("nope"), undefined);
  for (const d of DRUGS) assert.ok(FAMILY_ORDER.includes(drugFamily(d)));
  assert.equal(drugFamily(getDrug("gentamicin")!), "Aminoglycosides");
});

// ---------------- the held rule ----------------
test("drugs: a held dose lists every source's number and never shows one as the value", async () => {
  const d = DRUGS.find((x) => x.facts.some((f) => f.status === "disagree"))!;
  const { doc, app } = setup();
  await app.render(`#/drugs/${d.id}`);
  const page = doc.querySelector("main.drug-page")!;
  assert.ok(page.querySelector("#held-note"));
  for (const f of d.facts) {
    const row = page.querySelector(`tr[data-fact="${f.id}"]`)!;
    assert.ok(row, `${d.id}/${f.id} row`);
    assert.equal(row.getAttribute("data-status"), f.status);
    if (isHeld(f)) {
      assert.ok(row.classList.contains("held"));
      assert.match(row.textContent!, /No value chosen/);
      const items = [...row.querySelectorAll(".fact-sources li")];
      assert.equal(items.length, f.sources.length, "one line per source");
      f.sources.forEach((s, i) => { assert.ok(items[i].textContent!.startsWith(`${s.publisher}: `)); assert.ok(items[i].textContent!.includes(formatDose(s.value))); });
    } else {
      assert.ok(row.classList.contains("agree"));
      assert.doesNotMatch(row.textContent!, /No value chosen/);
    }
  }
  const c = factCounts(d);
  assert.match(page.querySelector("#drug-counts")!.textContent!, new RegExp(`^${c.agree} agree, ${c.disagree + c["single-source"] + c.partial} held`));
  assert.match(page.querySelector("#drug-review")!.textContent!, /Unreviewed/);
  assert.ok(page.textContent!.includes(DISCLAIMER));
  assert.equal(doc.querySelector('.tabs a[aria-current="page"]')!.getAttribute("data-tab"), "abx");
});

test("drugs: every page renders, held rows are held, and the kidney section links the CrCl calculator", async () => {
  const { doc, app } = setup();
  for (const d of DRUGS) {
    await app.render(`#/drugs/${d.id}`);
    const rows = [...doc.querySelectorAll("#dose-table tbody tr")];
    assert.equal(rows.length, d.facts.length, d.id);
    assert.equal(rows.filter((r) => r.classList.contains("held")).length, d.facts.filter(isHeld).length, d.id);
    assert.ok(doc.querySelector('a[href="#/c/cockcroft-gault"]'));
    assert.equal(!!doc.querySelector("#boxed"), !!d.boxedWarning, `${d.id} boxed warning`);
    for (const a of doc.querySelectorAll("ul.sources a")) assert.match(a.getAttribute("href")!, /^https:\/\//);
  }
});

test("drugs: the connector text keeps held numbers per source", () => {
  for (const d of DRUGS) {
    const t = renderDrug(d);
    for (const f of d.facts.filter(isHeld)) {
      assert.ok(t.includes(`[${f.id}]: Held`), `${d.id}/${f.id}`);
      for (const s of f.sources) assert.ok(t.includes(`${s.publisher}: ${formatDose(s.value)}`), `${d.id}/${f.id}/${s.id}`);
    }
    assert.ok(t.includes(d.disclaimer));
  }
});

test("drugs: an agree needs every source to give the same fields; a partial match is held", () => {
  const g = getDrug("gentamicin")!.facts.find((f) => f.id === "adult-daily-mgkg")!;
  assert.equal(g.status, "partial", "US 3-5 mg/kg/day vs NTG 5 mg/kg once daily is not a full match");
  assert.ok(isHeld(g));
  for (const d of DRUGS) for (const f of d.facts.filter((x) => x.status === "agree")) {
    const keys = f.sources.filter((s) => s.value).map((s) => Object.keys(s.value!).filter((k) => k !== "route").sort().join(","));
    assert.equal(new Set(keys).size, 1, `${d.id}/${f.id}`);
  }
});

// ---------------- list, compare, quiz, routes ----------------
test("drugs: routes decode safely", () => {
  assert.deepEqual(decodeRoute("#/drugs"), { view: "drugs", mode: "list", q: "" });
  assert.deepEqual(decodeRoute("#/drugs?q=vanco"), { view: "drugs", mode: "list", q: "vanco" });
  assert.deepEqual(decodeRoute("#/drugs/meropenem"), { view: "drugs", mode: "page", id: "meropenem" });
  assert.deepEqual(decodeRoute("#/drugs/compare?ids=a,b<script>,c,d"), { view: "drugs", mode: "compare", ids: ["a", "bscript", "c"] });
  assert.deepEqual(decodeRoute("#/drugs/quiz"), { view: "drugs", mode: "quiz" });
  assert.deepEqual(decodeRoute("#/drugs/quiz?id=gentamicin"), { view: "drugs", mode: "quiz", id: "gentamicin" });
  assert.equal(decodeRoute("#/drugs/<x>").view, "home");
});

test("drugs: list groups every drug once; search filters and updates the address", async () => {
  const { doc, app, hashes } = setup();
  await app.render("#/drugs");
  const links = [...doc.querySelectorAll("[data-drug-link]")].map((a) => a.getAttribute("data-drug-link"));
  assert.deepEqual([...links].sort(), DRUGS.map((d) => d.id).sort());
  const box = doc.getElementById("drug-search") as HTMLInputElement;
  box.value = "vancomycin"; fire(box, "input");
  assert.equal(doc.querySelector("[data-drug-link]")!.getAttribute("data-drug-link"), "vancomycin");
  assert.equal(hashes.at(-1), "#/drugs?q=vancomycin");
  await app.render("#/drugs/not-a-drug");
  assert.ok(doc.getElementById("drug-list"), "unknown id shows the list");
});

test("drugs: compare shows up to three drugs side by side, no dose numbers", async () => {
  const { doc, app, hashes } = setup();
  await app.render("#/drugs/compare?ids=vancomycin,linezolid");
  const heads = [...doc.querySelectorAll("table.compare thead th a")].map((a) => a.textContent);
  assert.deepEqual(heads, [getDrug("vancomycin")!.name, getDrug("linezolid")!.name]);
  const third = doc.querySelector('select[data-slot="2"]') as HTMLSelectElement;
  third.value = "daptomycin"; fire(third, "change");
  assert.equal(doc.querySelectorAll("table.compare thead th a").length, 3);
  assert.equal(hashes.at(-1), "#/drugs/compare?ids=vancomycin,linezolid,daptomycin");
  assert.ok([...doc.querySelectorAll("table.compare th[scope=row]")].some((th) => th.textContent === "Dose check"));
});

test("drug quiz: five a day, same for the same day, answer always among options", () => {
  const a = quizFor(20000), b = quizFor(20000), c = quizFor(20001);
  assert.equal(a.length, Math.min(5, DRUGS.length));
  assert.deepEqual(a.map((q) => q.drug.id), b.map((q) => q.drug.id));
  assert.notDeepEqual(a.map((q) => q.drug.id), c.map((q) => q.drug.id));
  for (let day = 19000; day < 19400; day++) for (const q of quizFor(day)) {
    assert.ok(q.options.includes(q.answer));
    assert.equal(new Set(q.options).size, q.options.length);
    assert.ok(q.options.length >= 3);
    assert.equal(q.answer, drugFamily(q.drug));
  }
  assert.deepEqual(quizFor(1, "gentamicin").map((q) => q.drug.id), ["gentamicin"]);
});

test("drug quiz: answers go to Study, feed the streak and accuracy, and come back when missed", async () => {
  const store = new Map<string, string>();
  const { doc, app } = setup(store);
  await app.render("#/drugs/quiz");
  const qs = [...doc.querySelectorAll(".quiz-q")];
  const first = qs[0], second = qs[1];
  const right = first.querySelector(".quiz-opt[data-option]")!; // may be right or wrong; find the right one by data
  const answer = drugFamily(getDrug(first.getAttribute("data-quiz")!)!);
  (first.querySelector(`.quiz-opt[data-option="${answer}"]`) as HTMLButtonElement).click();
  const wrongOpt = [...second.querySelectorAll(".quiz-opt")].find((b) => b.getAttribute("data-option") !== drugFamily(getDrug(second.getAttribute("data-quiz")!)!)) as HTMLButtonElement;
  wrongOpt.click();
  assert.ok(right);
  assert.match(first.querySelector(".quiz-result")!.textContent!, /^Right/);
  assert.match(second.querySelector(".quiz-result")!.textContent!, /^Not quite/);
  assert.ok(first.querySelectorAll(".quiz-opt[disabled]").length > 0);
  const saved = JSON.parse(store.get("cc.study.v1")!);
  assert.ok(saved.cards[`drug:${first.getAttribute("data-quiz")}`]);
  await app.render("#/");
  assert.equal(doc.getElementById("stat-streak")!.textContent, "1");
  assert.equal(doc.getElementById("stat-answers")!.textContent, "2");
  assert.equal(doc.getElementById("stat-accuracy")!.textContent, "50%");
  // tomorrow the missed one is due and links back to the quiz for that drug
  const next = setup(store, Date.UTC(2026, 11, 18, 6, 30));
  await next.app.render("#/study");
  const due = [...next.doc.querySelectorAll("#study-due a")].map((a) => a.getAttribute("href"));
  assert.ok(due.includes(`#/drugs/quiz?id=${second.getAttribute("data-quiz")}`), due.join(" "));
});

test("study: streak counts days in a row ending today or yesterday; days are sanitised", () => {
  let t = Date.UTC(2026, 11, 10, 6, 30);
  const map = new Map<string, string>();
  const clock: Clock = { now: () => t, tzOffsetMin: () => IST };
  const s = new Study({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) }, clock);
  assert.deepEqual(s.stats(), { streak: 0, answers: 0, accuracy: null });
  for (let i = 0; i < 3; i++) { s.record("drug:gentamicin", i !== 1); t += 86_400_000; }
  assert.equal(s.stats().streak, 3, "yesterday still counts");
  t += 86_400_000;
  assert.equal(s.stats().streak, 0, "a missed day breaks it");
  assert.equal(s.stats().accuracy, 67);
  assert.deepEqual(sanitize({ v: 1, cards: {}, marks: [], days: [3, "x", 1.5, -1, 2, 3] }).days, [2, 3]);
  assert.equal(s.record("drug:<x>", true), null);
});

test("drugs: bookmarks and Antibiotics tiles", async () => {
  const store = new Map<string, string>();
  const { doc, app } = setup(store);
  await app.render("#/drugs/meropenem");
  (doc.getElementById("bookmark") as HTMLButtonElement).click();
  await app.render("#/study");
  assert.ok(doc.querySelector('[data-mark="drug:meropenem"]'));
  assert.ok(doc.querySelector('[data-progress="drugs"]'));
  await app.render("#/abx");
  const tiles = [...doc.querySelectorAll("#abx-tiles a")].map((a) => a.getAttribute("href"));
  assert.deepEqual(tiles, ["#/abx", "#/drugs", "#/drugs/quiz", "#/drugs/compare"]);
});

test("home search finds drugs", async () => {
  const { doc, app } = setup();
  await app.render("#/");
  const box = doc.getElementById("search") as HTMLInputElement;
  box.value = "meropenem"; fire(box, "input");
  assert.ok(doc.querySelector('#home-list a[href="#/drugs/meropenem"]'));
});

// ---------------- connector ----------------
async function client() {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const server = buildServer();
  await server.connect(a);
  const c = new Client({ name: "t", version: "0" });
  await c.connect(b);
  return c;
}
test("connector: drug_info lists pages and returns one page with held numbers per source", async () => {
  const c = await client();
  const list = await c.callTool({ name: "drug_info", arguments: {} });
  assert.equal((list.structuredContent as { drugs: unknown[] }).drugs.length, DRUGS.length);
  const one = await c.callTool({ name: "drug_info", arguments: { drug: "Piperacillin tazobactam" } });
  assert.equal((one.structuredContent as { drug: { id: string } }).drug.id, "piperacillin-tazobactam");
  const text = (one.content as Array<{ text: string }>)[0].text;
  assert.match(text, /Unreviewed/);
  assert.match(text, /No value chosen|agrees in/);
  const miss = await c.callTool({ name: "drug_info", arguments: { drug: "unobtainium" } });
  assert.equal(miss.isError, true);
});

// ---------------- verification fixes ----------------
test("fix: osmolal gap converts glucose with the cited 18.016, the same constant as every other glucose conversion", () => {
  const spec = CALCULATORS.find((x) => x.id === "osmolal-gap")!;
  const r = run(spec, { sodium: 140, glucose: 600, glucoseUnit: "mg/dL", urea: 5, ureaUnit: "mmol/L" });
  assert.equal(r.outputs.calculated.raw, 280 + 600 / K.units.glucoseMgdlPerMmol.value + 5);
  assert.equal(K.units.glucoseMgdlPerMmol.value, 18.016);
  assert.equal((K as unknown as { osmolality: Record<string, unknown> }).osmolality.glucoseDivisor, undefined);
});

test("fix: Greek mu is accepted for the micro sign in the core, the app form and the connector", async () => {
  const cg = CALCULATORS.find((x) => x.id === "cockcroft-gault")!;
  const greek = "\u03bcmol/L", micro = "\u00b5mol/L";
  const a = run(cg, { age: 60, weightKg: 70, sex: "male", creatinine: 100, creatinineUnit: greek });
  const b = run(cg, { age: 60, weightKg: 70, sex: "male", creatinine: 100, creatinineUnit: micro });
  assert.deepEqual(a.outputs, b.outputs);
  assert.equal(parseForm(cg, { age: "60", weightKg: "70", sex: "male", creatinine: "100", creatinineUnit: greek }).input.creatinineUnit, micro);
  const route = decodeRoute(`#/c/cockcroft-gault?creatinineUnit=${encodeURIComponent(greek)}`);
  assert.equal(route.view === "calc" && route.raw.creatinineUnit, micro);
  const c = await client();
  const res = await c.callTool({ name: "calc_cockcroft_gault", arguments: { age: 60, weightKg: 70, sex: "male", creatinine: 100, creatinineUnit: greek } });
  assert.notEqual(res.isError, true);
  assert.throws(() => run(cg, { age: 60, weightKg: 70, sex: "male", creatinine: 100, creatinineUnit: "mmol/L" }));
});
