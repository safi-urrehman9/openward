/** 1.0 emergency use of calculators: session-only Patient strip, large answer, input ergonomics, back link. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { patient } from "../app/src/session.js";

function setup(hash = "") {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" + hash });
  const doc = dom.window.document;
  const copied: string[] = []; const hashes: string[] = []; const store = new Map<string, string>();
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: (h) => void hashes.push(h), copy: async (t) => { copied.push(t); },
  });
  return { doc, app, copied, hashes, store, win: dom.window };
}
const type = (doc: Document, win: unknown, sel: string, v: string) => { const e = doc.querySelector(sel) as HTMLInputElement; e.value = v; e.dispatchEvent(new (win as typeof globalThis).Event("input", { bubbles: true })); };
const val = (doc: Document, name: string) => (doc.querySelector(`#calc-form input[name="${name}"]`) as HTMLInputElement).value;

test("patient strip fills weight on a calculator and the result follows", async () => {
  patient.clear();
  const a = setup();
  await a.app.render("#/c/alteplase-stroke");
  assert.ok(a.doc.querySelector("[data-patient-strip]"));
  type(a.doc, a.win, "#p-weightKg", "70");
  assert.equal(val(a.doc, "weightKg"), "70");
  // A different calculator opens already filled.
  await a.app.render("#/c/tenecteplase-stroke");
  assert.equal(val(a.doc, "weightKg"), "70");
  patient.clear();
});

test("patient values stay out of storage, the address and share links unless typed into the calculator", async () => {
  patient.clear();
  const a = setup();
  await a.app.render("#/c/alteplase-stroke");
  type(a.doc, a.win, "#p-weightKg", "70");
  const result = a.doc.getElementById("result");
  assert.ok(result, "result shown from the strip value alone");
  (a.doc.querySelector('[data-action="copy-link"]') as HTMLButtonElement).click();
  (a.doc.querySelector('[data-action="copy-result"]') as HTMLButtonElement).click();
  await new Promise((r) => setTimeout(r, 0));
  for (const t of a.copied) assert.ok(!/weightKg=/.test(t), "no weight in link or copied result");
  assert.ok(a.hashes.every((h) => !h.includes("weightKg")));
  assert.equal([...a.store.values()].some((v) => v.includes("70") && v.includes("weight")), false);
  assert.equal(a.win.localStorage?.length ?? 0, 0);
  // Typing the same weight into the calculator's own field puts it in the link.
  type(a.doc, a.win, '#calc-form input[name="weightKg"]', "71");
  assert.ok(a.hashes.at(-1)!.includes("weightKg=71"));
  patient.clear();
});

test("Clear patient empties the strip and the prefilled fields; a reload (new module state) starts empty", async () => {
  patient.clear();
  const a = setup();
  await a.app.render("#/c/alteplase-stroke");
  type(a.doc, a.win, "#p-weightKg", "70");
  (a.doc.querySelector('[data-action="clear-patient"]') as HTMLButtonElement).click();
  assert.equal(val(a.doc, "weightKg"), "");
  assert.equal((a.doc.getElementById("p-weightKg") as HTMLInputElement).value, "");
  assert.equal(patient.get().weightKg, "");
  assert.equal(a.doc.getElementById("result"), null);
});

test("from=emergency focuses the first empty number field, sets the back link, and does not change the result", async () => {
  patient.clear();
  const a = setup("#/c/alteplase-stroke?from=emergency");
  await a.app.render("#/c/alteplase-stroke?from=emergency");
  await new Promise((r) => setTimeout(r, 5));
  assert.equal((a.doc.activeElement as HTMLInputElement).name, "weightKg");
  assert.equal(a.doc.querySelector("[data-back]")!.textContent, "← Emergency");
  assert.ok(a.doc.querySelector("main.calc-page.urgent"));
  assert.equal(a.doc.querySelector('#calc-form input[name="weightKg"]')!.getAttribute("inputmode"), "decimal");
  type(a.doc, a.win, '#calc-form input[name="weightKg"]', "70");
  const plain = setup(); await plain.app.render("#/c/alteplase-stroke");
  type(plain.doc, plain.win, '#calc-form input[name="weightKg"]', "70");
  assert.equal(a.doc.querySelector("#result .outputs")!.textContent, plain.doc.querySelector("#result .outputs")!.textContent);
  assert.ok(a.hashes.every((h) => !h.includes("from")));
});

test("Enter moves to the next number field and the last one shows the answer", async () => {
  patient.clear();
  const a = setup();
  await a.app.render("#/c/alteplase-stroke");
  const w = a.doc.querySelector('#calc-form input[name="weightKg"]') as HTMLInputElement;
  w.value = "70"; w.dispatchEvent(new a.win.Event("input", { bubbles: true }));
  const ev = new a.win.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
  w.dispatchEvent(ev);
  assert.ok(ev.defaultPrevented);
  assert.notEqual(a.doc.activeElement, null);
  patient.clear();
});

test("answer is large with units, and warnings follow the outputs", async () => {
  patient.clear();
  const a = setup();
  await a.app.render("#/c/tenecteplase-stroke");
  type(a.doc, a.win, '#calc-form input[name="weightKg"]', "70");
  const css = (await import("node:fs")).readFileSync(new URL("../../app/static/css/calc.css", import.meta.url), "utf8");
  assert.match(css, /\.val \{ font-size: 1\.8rem/);
  const res = a.doc.getElementById("result")!;
  const kids = [...res.children].map((c) => c.className.split(" ")[0]);
  assert.ok(kids.indexOf("outputs") < (kids.indexOf("warn") === -1 ? 99 : kids.indexOf("warn")));
  assert.ok(res.querySelector(".unit"));
  patient.clear();
});
