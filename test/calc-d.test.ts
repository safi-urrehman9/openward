/** Design D: one-handed calculator flow. Layout is checked in the browser; here the structure and behaviour. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { CALCULATORS } from "../src/index.js";

function setup() {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const copied: string[] = [];
  const store = new Map<string, string>();
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => {}, copy: async (t) => { copied.push(t); },
  });
  return { doc, app, copied };
}
const open = (s: ReturnType<typeof setup>, hash: string) => s.app.render(hash);

test("list: unreviewed calculators carry a text badge; the filter is a search input", async () => {
  const s = setup(); await open(s, "#/calcs");
  const unreviewed = CALCULATORS.filter((c) => c.review.status !== "reviewed");
  const badges = s.doc.querySelectorAll(".calc-link .nr");
  assert.equal(badges.length, unreviewed.length);
  for (const b of badges) assert.match(b.textContent ?? "", /Not reviewed/);
  assert.equal((s.doc.getElementById("search") as HTMLInputElement).type, "search");
  assert.ok(s.doc.querySelector(".cat-chips"));
});

test("calculator: numeric inputs use decimal keypad and the last one says done", async () => {
  const s = setup(); await open(s, "#/c/cockcroft-gault");
  const form = s.doc.getElementById("calc-form")!;
  const texts = [...form.querySelectorAll<HTMLInputElement>('input[type="text"]')];
  assert.ok(texts.length > 1);
  for (const t of texts) assert.equal(t.getAttribute("inputmode"), "decimal");
  assert.equal(texts[0].getAttribute("enterkeyhint"), "next");
  assert.equal(texts[texts.length - 1].getAttribute("enterkeyhint"), "done");
});

test("calculator: answer bar shows the answer with its warning text and a Details button", async () => {
  const s = setup(); await open(s, "#/c/cockcroft-gault");
  const bar = s.doc.getElementById("calc-bar")!;
  assert.ok(bar.querySelector(".bar-warn"));
  assert.equal(bar.querySelector(".bar-btn")?.textContent, "View result");
});

test("result actions: Copy result is first, Show working opens the working", async () => {
  const s = setup(); await open(s, "#/c/cockcroft-gault");
  const form = s.doc.getElementById("calc-form") as HTMLFormElement;
  const set = (n: string, v: string) => { (form.querySelector(`input[name="${n}"]`) as HTMLInputElement).value = v; };
  set("age", "70"); set("weightKg", "60"); set("creatinine", "1.2");
  (form.querySelector('input[name="sex"][value="female"]') as HTMLInputElement).checked = true;
  (form.querySelector('input[name="creatinineUnit"][value="mg/dL"]') as HTMLInputElement).checked = true;
  form.dispatchEvent(new s.doc.defaultView!.Event("submit", { cancelable: true, bubbles: true }));
  const btns = [...s.doc.querySelectorAll<HTMLButtonElement>("#result .actions button")];
  if (!btns.length) return assert.fail("no result actions");
  assert.equal(btns[0].dataset.action, "copy-result");
  assert.ok(btns.some((b) => b.dataset.action === "show-working"));
  s.doc.querySelector<HTMLButtonElement>('[data-action="show-working"]')!.click();
  assert.equal(s.doc.querySelector<HTMLDetailsElement>("details.working")?.open, true);
});

test("patient strip folds to one chip after entry and opens on tap", async () => {
  const s = setup(); await open(s, "#/c/cockcroft-gault");
  const strip = s.doc.querySelector("[data-patient-strip]")!;
  const chip = strip.querySelector<HTMLButtonElement>(".p-chip")!;
  assert.equal(chip.hidden, true);
  const w = strip.querySelector<HTMLInputElement>('input[name="patient-weightKg"]')!;
  w.value = "70"; w.dispatchEvent(new s.doc.defaultView!.Event("input", { bubbles: true }));
  w.dispatchEvent(new s.doc.defaultView!.FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
  assert.equal(chip.hidden, false);
  assert.match(chip.textContent ?? "", /Weight 70 kg/);
  chip.click();
  assert.equal(chip.hidden, true);
});
