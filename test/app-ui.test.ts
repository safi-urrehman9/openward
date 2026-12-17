/**
 * Release check from the spec: every cited vector goes through the real app screens (the same ui.ts the
 * browser runs, under jsdom) and the number on screen must equal the expected value. Each vector is run
 * twice: by typing into the form, and by opening its share link.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { encodeShare } from "../app/src/model.js";
import { CALCULATORS, ANTIBIOTIC_GUIDE, ECG_CASES, NEURO_CASES, stepAnswer } from "../src/index.js";
import { VECTORS, type Vector } from "./vectors.js";

function setup(store: Map<string, string> = new Map()) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const copied: string[] = [];
  let hash = "";
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: (h) => { hash = h; },
    copy: async (t) => { copied.push(t); },
  });
  return { dom, doc, app, copied, hash: () => hash, store };
}

function fill(doc: Document, v: Vector) {
  const spec = CALCULATORS.find((c) => c.id === v.calc)!;
  for (const f of spec.inputs) {
    const val = v.input[f.name];
    if (f.type === "boolean") (doc.querySelector(`input[name="${f.name}"]`) as HTMLInputElement).checked = val === true;
    else if (f.type === "enum") {
      const radio = doc.querySelector(`input[name="${f.name}"][value="${val === undefined ? "" : String(val)}"]`) as HTMLInputElement | null;
      assert.ok(radio, `${v.calc}: no radio ${f.name}=${val}`);
      radio.checked = true;
    } else (doc.querySelector(`input[name="${f.name}"]`) as HTMLInputElement).value = val === undefined ? "" : String(val);
  }
  const form = doc.getElementById("calc-form") as HTMLFormElement;
  form.dispatchEvent(new doc.defaultView!.Event("submit", { cancelable: true, bubbles: true }));
}

function checkScreen(doc: Document, v: Vector) {
  assert.equal(doc.getElementById("form-errors"), null, `form errors: ${doc.getElementById("form-errors")?.textContent}`);
  const out = (k: string) => doc.querySelector(`[data-output="${k}"]`);
  for (const [k, want] of Object.entries(v.expect ?? {})) {
    const el = out(k);
    assert.ok(el, `output ${k} not on screen`);
    assert.equal(el.querySelector("[data-value]")!.textContent, want === null ? "—" : String(want), `${k} on screen`);
  }
  for (const k of v.absent ?? []) assert.equal(out(k), null, `${k} should not be on screen`);
  for (const k of v.capped ?? []) assert.ok(out(k)?.querySelector("[data-capped]"), `${k} should show the capped badge`);
  for (const k of v.notCapped ?? []) assert.equal(out(k)?.querySelector("[data-capped]") ?? null, null, `${k} should not show capped`);
  const shown = [...doc.querySelectorAll("[data-warning]")].map((e) => e.getAttribute("data-warning"));
  for (const c of v.warnings ?? []) assert.ok(shown.includes(c), `warning ${c} not shown (${shown})`);
  for (const c of v.noWarnings ?? []) assert.ok(!shown.includes(c), `warning ${c} shown`);
  const text = doc.querySelector(".interp")?.textContent ?? "";
  for (const s of v.interpretationIncludes ?? []) assert.ok(text.includes(s), `interpretation lacks "${s}"`);
}

for (const v of VECTORS) {
  test(`UI form [${v.calc}] ${v.name}`, async () => {
    const { doc, app } = setup();
    await app.render(`#/c/${v.calc}`);
    fill(doc, v);
    checkScreen(doc, v);
  });
  test(`UI share link [${v.calc}] ${v.name}`, async () => {
    const { doc, app } = setup();
    await app.render(encodeShare(v.calc, v.input));
    checkScreen(doc, v);
  });
}

test("UI: a calculation writes its share link into the address, and the link reproduces it", async () => {
  const { doc, app, hash } = setup();
  const v = VECTORS.find((x) => x.calc === "tenecteplase-stroke" && x.input.weightKg === 82)!;
  await app.render("#/c/tenecteplase-stroke");
  fill(doc, v);
  assert.equal(hash(), "#/c/tenecteplase-stroke?weightKg=82");
  const again = setup(); await again.app.render(hash());
  assert.equal(again.doc.querySelector('[data-output="doseMg"] [data-value]')!.textContent, "22.5");
});

test("UI: danger warnings sit directly under the numbers, are announced, and cannot be collapsed", async () => {
  const { doc, app } = setup();
  await app.render("#/c/tenecteplase-stroke?weightKg=70");
  const result = doc.getElementById("result")!;
  const danger = result.querySelector(".warn.danger")!;
  assert.equal(danger.getAttribute("role"), "alert");
  assert.ok(result.querySelector(".outputs")!.compareDocumentPosition(danger) & doc.defaultView!.Node.DOCUMENT_POSITION_FOLLOWING);
  assert.equal(result.querySelector(".outputs")!.nextElementSibling, danger, "nothing sits between the answer and its first warning");
  assert.equal(danger.closest("details"), null);
  assert.match(danger.textContent!, /^Danger: /, "severity is in words, not colour only");
});

test("UI: a capped dose shows the cap and the weight-based dose side by side", async () => {
  const { doc, app } = setup();
  await app.render("#/c/alteplase-stroke?weightKg=120");
  const out = doc.querySelector('[data-output="totalMg"]')!;
  assert.equal(out.querySelector("[data-value]")!.textContent, "90");
  assert.ok(out.querySelector("[data-capped]"));
  assert.equal(out.querySelector(".uncapped")!.textContent, "weight-based 108 mg");
});

test("UI: bad input names the field and shows no result", async () => {
  const { doc, app } = setup();
  await app.render("#/c/tenecteplase-stroke");
  (doc.querySelector('input[name="weightKg"]') as HTMLInputElement).value = "eighty";
  fill; // keep helper referenced for readability
  doc.getElementById("calc-form")!.dispatchEvent(new doc.defaultView!.Event("submit", { cancelable: true }));
  assert.match(doc.getElementById("form-errors")!.textContent!, /Weight must be a number/);
  assert.equal(doc.querySelector('input[name="weightKg"]')!.getAttribute("aria-invalid"), "true");
  assert.equal(doc.getElementById("result"), null);
  (doc.querySelector('input[name="weightKg"]') as HTMLInputElement).value = "20";
  doc.getElementById("calc-form")!.dispatchEvent(new doc.defaultView!.Event("submit", { cancelable: true }));
  assert.match(doc.getElementById("form-errors")!.textContent!, /Weight must be ≥ 30 kg/, "range errors come from the core validator");
});

test("UI: comma decimals are accepted (82,5 kg)", async () => {
  const { doc, app } = setup();
  await app.render("#/c/alteplase-stroke");
  (doc.querySelector('input[name="weightKg"]') as HTMLInputElement).value = "82,5";
  doc.getElementById("calc-form")!.dispatchEvent(new doc.defaultView!.Event("submit", { cancelable: true }));
  assert.equal(doc.querySelector('[data-output="totalMg"] [data-value]')!.textContent, "74.3");
});

test("UI: Indian units are the default for urea and creatinine", async () => {
  const { doc, app } = setup();
  await app.render("#/c/curb65");
  assert.equal((doc.querySelector('input[name="ureaUnit"]:checked') as HTMLInputElement).value, "mg/dL urea");
  await app.render("#/c/ckd-epi-2021");
  assert.equal((doc.querySelector('input[name="creatinineUnit"]:checked') as HTMLInputElement).value, "mg/dL");
});

test("UI: text from a shared link is never parsed as markup", async () => {
  const { doc, app } = setup();
  const evil = encodeURIComponent('<img src=x onerror="alert(1)">');
  await app.render(`#/c/tenecteplase-stroke?weightKg=${evil}&extra=${evil}`);
  assert.equal(doc.querySelector("img"), null);
  assert.equal((doc.querySelector('input[name="weightKg"]') as HTMLInputElement).value, '<img src=x onerror="alert(1)">');
  assert.equal(doc.getElementById("result"), null, "invalid shared input does not compute");
});

test("UI: search finds calculators by everyday words", async () => {
  const { doc, app } = setup();
  await app.render("#/");
  const box = doc.getElementById("search") as HTMLInputElement;
  const names = (q: string) => { box.value = q; box.dispatchEvent(new doc.defaultView!.Event("input")); return [...doc.querySelectorAll("[data-calc-link]")].map((a) => a.getAttribute("data-calc-link")); };
  assert.deepEqual(names("phenytoin"), ["status-epilepticus"]);
  assert.ok(names("eGFR").includes("ckd-epi-2021"));
  assert.deepEqual(names("snake"), ["snakebite-asv"]);
  assert.equal(names("tnk")[0], "tenecteplase-stroke");
  assert.ok(names("tnk").includes("thrombolysis-checklist"));
  assert.ok(names("guillain barre").includes("egris") && names("guillain barre").includes("megos"));
  assert.equal(names("zzzz").length, 0);
  assert.match(doc.getElementById("home-list")!.textContent!, /No matches/);
});

test("UI: favourites and recent keep calculator ids only, never patient values", async () => {
  const store = new Map<string, string>();
  const { doc, app } = setup(store);
  await app.render("#/c/qtc?qtMs=440&heartRate=90");
  (doc.querySelector("button.fav") as HTMLButtonElement).click();
  await app.render("#/");
  const text = doc.getElementById("home-list")!.textContent!;
  assert.match(text, /Favourites/);
  assert.deepEqual(JSON.parse(store.get("cc.favourites")!), ["qtc"]);
  assert.deepEqual(JSON.parse(store.get("cc.recent")!), ["qtc"]);
  for (const v of store.values()) assert.ok(!/440|90/.test(v), `stored a value: ${v}`);
});

test("UI: copy result includes the sources and the share link", async () => {
  const { doc, app, copied } = setup();
  await app.render("#/c/tenecteplase-stroke?weightKg=82");
  (doc.querySelector('[data-action="copy-result"]') as HTMLButtonElement).click();
  await new Promise((r) => setTimeout(r, 0));
  assert.match(copied[0], /Dose \(label Table 1 weight band\): 22\.5 mg/);
  assert.match(copied[0], /TNKase/);
  assert.match(copied[0], /https:\/\/calc\.example\/#\/c\/tenecteplase-stroke\?weightKg=82/);
});

test("UI: show working lists every constant the calculator uses, each with its source line", async () => {
  const { doc, app } = setup();
  await app.render("#/c/tenecteplase-stroke");
  const rows = doc.querySelectorAll(".working tbody tr");
  assert.ok(rows.length >= 9, `only ${rows.length} rows`);
  for (const r of rows) assert.ok(r.querySelector("a[href^='https://']"), "each row links its source");
  assert.equal(doc.querySelectorAll(".examples li").length, VECTORS.filter((v) => v.calc === "tenecteplase-stroke").length);
});

test("UI: every calculator page renders, marks review status and shows the disclaimer", async () => {
  for (const c of CALCULATORS) {
    const { doc, app } = setup();
    await app.render(`#/c/${c.id}`);
    assert.equal(doc.querySelector("h1")!.textContent, c.name);
    assert.match(doc.querySelector(".review")!.textContent!, /Not yet reviewed by a clinician/);
    assert.match(doc.querySelector(".disclaimer")!.textContent!, /Not a medical device/);
    for (const f of c.inputs) assert.ok(doc.querySelector(`[name="${f.name}"]`), `${c.id}: no field ${f.name}`);
    for (const lab of doc.querySelectorAll("input:not([type=radio])")) {
      const id = lab.getAttribute("id");
      assert.ok(id && (doc.querySelector(`label[for="${id}"]`) || lab.getAttribute("aria-label")), `${c.id}: input without a label`);
    }
  }
});

test("UI: Ask your AI copies a prompt with the numbers, sources and a do-not-recompute instruction", async () => {
  const { doc, app, copied } = setup();
  await app.render("#/c/status-epilepticus?weightKg=120&ageYears=70");
  (doc.querySelector('[data-action="ask-ai"]') as HTMLButtonElement).click();
  await new Promise((r) => setTimeout(r, 0));
  const p = copied[0];
  assert.match(p, /Do not recalculate or change any number/);
  assert.match(p, /- Weight: 120 kg/);
  assert.match(p, /Levetiracetam IV: 4500 mg \(capped at the published maximum; weight-based 7200\)/);
  assert.match(p, /Phenobarbital IV if no benzodiazepine available \(single dose\): 1800 mg/);
  assert.match(p, /Sources:\n- /);
  assert.match(p, /not a medical device/);
});

test("UI: antibiotic guide lists every row, searches, keeps the query in the link, and shows the print-check note", async () => {
  const { doc, app, hash } = setup();
  await app.render("#/abx");
  assert.equal(doc.title.startsWith("Antibiotic guide"), true);
  const rows = () => [...doc.querySelectorAll("[data-abx]")].map((e) => e.getAttribute("data-abx"));
  assert.equal(rows().length, ANTIBIOTIC_GUIDE.length);
  assert.match(doc.getElementById("main")!.textContent!, /read against the printed guideline/);
  assert.match(doc.getElementById("main")!.textContent!, /not a clinical review/);
  const box = doc.getElementById("abx-search") as HTMLInputElement;
  box.value = "nitrofurantoin"; box.dispatchEvent(new doc.defaultView!.Event("input"));
  assert.deepEqual(rows(), ["cystitis"]);
  assert.equal(hash(), "#/abx?q=nitrofurantoin");
  assert.match(doc.querySelector('[data-abx="cystitis"]')!.textContent!, /Nitrofurantoin 100 mg q12h for 5 days/);
  await app.render("#/abx?q=meningitis");
  assert.ok(rows().includes("meningitis"));
  await app.render("#/abx?q=%3Cimg%20src%3Dx%3E");
  assert.equal(doc.querySelector("img"), null);
  assert.ok(doc.querySelector('nav a[href="#/abx"]'));
});

test("UI: ECG simulator lists the strips, draws a case as SVG, hides the answer until asked, and keeps routes safe", async () => {
  const { doc, app } = setup();
  await app.render("#/ecg");
  assert.ok(doc.querySelector('nav a[href="#/ecg"]'));
  assert.equal(doc.title.startsWith("ECG simulator"), true);
  assert.equal(doc.querySelectorAll("[data-ecg-case]").length, ECG_CASES.length);
  // Case list names no rhythm, so the list does not give the answers away.
  const listText = doc.getElementById("main")!.textContent!;
  for (const c of ECG_CASES) assert.ok(!listText.includes(c.title), `list reveals ${c.title}`);
  for (const c of ECG_CASES) {
    await app.render(`#/ecg/${c.id}`);
    const svg = doc.querySelector("svg.ecg-paper")!;
    assert.ok(svg, c.id);
    assert.equal(svg.namespaceURI, "http://www.w3.org/2000/svg");
    assert.equal(svg.querySelectorAll("path.ecg-trace").length, 8, `${c.id}: 7 traces + calibration`);
    for (const p of svg.querySelectorAll("path")) assert.match(p.getAttribute("d")!, /^[MLHV0-9.,\-]+$/);
    assert.equal(doc.getElementById("ecg-answer"), null, `${c.id} answer shown before asked`);
    assert.ok(!doc.getElementById("main")!.textContent!.includes(c.title), `${c.id} title shown before asked`);
    (doc.getElementById("ecg-reveal") as HTMLButtonElement).click();
    const ans = doc.getElementById("ecg-answer")!;
    assert.match(ans.textContent!, new RegExp(c.title.replace(/[()]/g, ".")));
    assert.match(ans.textContent!, /Teaching points/);
    assert.equal(doc.getElementById("ecg-reveal"), null);
  }
  await app.render("#/ecg/not-a-case");
  assert.equal(doc.querySelectorAll("[data-ecg-case]").length, ECG_CASES.length);
});

test("UI: ECG custom strip draws from the form, keeps the settings in the link, and explains impossible settings", async () => {
  const { doc, app, hash } = setup();
  await app.render("#/ecg/custom?rhythm=flutter&rate=75&atrialRate=300&conduction=4&qtMs=360&evil=%3Cimg%3E");
  assert.equal(doc.querySelector("img"), null);
  assert.match(doc.getElementById("ecg-answer")!.textContent!, /Atrial flutter/);
  assert.match(doc.getElementById("ecg-answer")!.textContent!, /4:1 conduction/);
  const form = doc.getElementById("ecg-form") as HTMLFormElement;
  (form.elements.namedItem("rhythm") as HTMLSelectElement).value = "vt";
  (form.elements.namedItem("rate") as HTMLInputElement).value = "170";
  (form.elements.namedItem("atrialRate") as HTMLInputElement).value = "";
  (form.elements.namedItem("conduction") as HTMLInputElement).value = "";
  (form.elements.namedItem("qrsMs") as HTMLInputElement).value = "90";
  (form.elements.namedItem("qtMs") as HTMLInputElement).value = "280";
  form.dispatchEvent(new doc.defaultView!.Event("submit", { cancelable: true }));
  assert.match(hash(), /^#\/ecg\/custom\?rhythm=vt&rate=170/);
  const alert = doc.querySelector('[role="alert"]')!;
  assert.match(alert.textContent!, /Cannot draw this strip/);
  (form.elements.namedItem("qrsMs") as HTMLInputElement).value = "160";
  form.dispatchEvent(new doc.defaultView!.Event("submit", { cancelable: true }));
  assert.match(doc.getElementById("ecg-answer")!.textContent!, /Ventricular tachycardia/);
});

test("app: neuro cases list, mark answers on screen and open each calculator with the case's values", async () => {
  const { doc, app, dom } = setup();
  await app.render("#/cases");
  assert.ok(doc.querySelector('nav a[href="#/cases"]'));
  assert.equal(doc.querySelectorAll("[data-case]").length, NEURO_CASES.length);
  for (const c of NEURO_CASES) {
    await app.render(`#/cases/${c.id}`);
    assert.equal(doc.querySelector("h1")!.textContent, c.title);
    assert.equal(doc.querySelectorAll(".case-step").length, c.steps.length);
    c.steps.forEach((s, i) => {
      const expected = stepAnswer(CALCULATORS, c, s).answer;
      if (s.kind === "pick") (doc.querySelector(`input[name="step-${i}"][value="${String(expected).replace(/"/g, '\\"')}"]`) as HTMLInputElement).checked = true;
      else if (s.kind === "number") (doc.getElementById(`step-${i}`) as HTMLInputElement).value = String(expected);
      (doc.querySelector(`button[data-step="${i}"]`) as HTMLButtonElement).click();
      const fb = doc.getElementById(`step-${i}-fb`)!.textContent!;
      if (s.kind === "reveal") assert.match(fb, new RegExp(String(expected).slice(0, 10).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      else assert.match(fb, /^Correct/, `${c.id} step ${i}: ${fb}`);
    });
    // Every "open calculator" link lands on a result equal to the case's own working.
    const links = [...doc.querySelectorAll("#case-teach a")].map((a) => a.getAttribute("href")!);
    assert.equal(links.length, Object.keys(c.inputs).length);
    (doc.getElementById("case-show") as HTMLButtonElement).click();
    assert.equal((doc.getElementById("case-teach") as HTMLElement).hidden, false);
    const calcs = Object.keys(c.inputs);
    for (const [j, href] of links.entries()) {
      await app.render(href);
      for (const s of c.steps.filter((x) => x.calc === calcs[j] && x.kind === "number")) {
        const out = doc.querySelector(`[data-output="${(s as { output: string }).output}"]`);
        assert.ok(out, `${c.id}: ${href} shows ${(s as { output: string }).output}`);
        assert.match(out!.textContent!, new RegExp(`(^|[^0-9.])${String(stepAnswer(CALCULATORS, c, s).result.outputs[(s as { output: string }).output].value).replace(".", "\\.")}($|[^0-9.])`), `${c.id}: ${href}`);
      }
    }
  }
  // A wrong number is marked wrong and shows the answer.
  await app.render("#/cases/stroke-tnk");
  const total = NEURO_CASES[0].steps.findIndex((s) => s.kind === "number");
  (doc.getElementById(`step-${total}`) as HTMLInputElement).value = "13";
  (doc.querySelector(`button[data-step="${total}"]`) as HTMLButtonElement).click();
  assert.match(doc.getElementById(`step-${total}-fb`)!.textContent!, /Not quite. The answer is 11/);
  await app.render("#/cases/not-a-case");
  assert.equal(doc.querySelectorAll("[data-case]").length, NEURO_CASES.length);
  void dom;
});

test("app: carries the owner's name OpenWard, the connector address and the educational label", async () => {
  const { doc, app } = setup();
  await app.render("#/about");
  assert.equal(doc.title, "About · OpenWard");
  assert.equal(doc.querySelector(".brand")?.textContent, "OpenWard");
  const text = doc.getElementById("main")!.textContent ?? "";
  assert.ok(text.includes("https://clinicalcalc-mcp.clinicalcalc.workers.dev/mcp"), "connector address on About");
  assert.ok(doc.querySelector(".disclaimer"), "disclaimer on About");
  const { readFileSync } = await import("node:fs");
  const manifest = JSON.parse(readFileSync(new URL("../../app/static/manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(manifest.name, "OpenWard");
  assert.equal(manifest.short_name, "OpenWard");
  assert.match(readFileSync(new URL("../../app/static/index.html", import.meta.url), "utf8"), /<title>OpenWard<\/title>/);
});
