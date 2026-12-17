import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { ECG_CASES, NEURO_CASES } from "../src/index.js";

function setup() {
  const store = new Map<string, string>();
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => undefined, copy: async () => undefined,
  });
  return { doc, app };
}
const click = (el: Element) => (el as HTMLElement).click();

test("cases: level filter narrows the list and says how many are shown", async () => {
  const { doc, app } = setup();
  await app.render("#/cases");
  assert.equal(doc.querySelectorAll("[data-case]").length, NEURO_CASES.length);
  click(doc.querySelector('[data-level="basic"]')!);
  const basic = NEURO_CASES.filter((c) => c.level === "basic").length;
  assert.equal(doc.querySelectorAll("[data-case]").length, basic);
  assert.equal(doc.querySelector('[data-level="basic"]')!.getAttribute("aria-pressed"), "true");
  assert.match(doc.getElementById("case-count")!.textContent!, new RegExp(`^${basic} of ${NEURO_CASES.length}`));
});

test("cases: answering every question shows a result and marks the case done in the list", async () => {
  const { doc, app } = setup();
  const c = NEURO_CASES[0];
  await app.render(`#/cases/${c.id}`);
  assert.match(doc.getElementById("case-progress")!.textContent!, /Question 1 of/);
  const btns = [...doc.querySelectorAll("[data-step]")];
  click(btns[0]);
  assert.match(doc.getElementById("case-progress")!.textContent!, /Answered 1/);
  assert.equal(doc.getElementById("case-result")!.hasAttribute("hidden"), true);
  for (const b of btns.slice(1)) click(b);
  assert.equal(doc.getElementById("case-result")!.hasAttribute("hidden"), false);
  assert.match(doc.getElementById("case-result")!.textContent!, /Case finished/);
  await app.render("#/cases");
  assert.ok(doc.querySelector(`[data-done="${c.id}"]`));
});

test("cases: leaving a half-finished case asks first; a finished or untouched one does not", async () => {
  const { doc, app } = setup();
  await app.render(`#/cases/${NEURO_CASES[0].id}`);
  const back = doc.getElementById("cases-back")!;
  const plain = new doc.defaultView!.MouseEvent("click", { bubbles: true, cancelable: true });
  back.dispatchEvent(plain);
  assert.equal(plain.defaultPrevented, false);
  click(doc.querySelector("[data-step]")!);
  const ev = new doc.defaultView!.MouseEvent("click", { bubbles: true, cancelable: true });
  back.dispatchEvent(ev);
  assert.equal(ev.defaultPrevented, true);
  assert.equal(doc.getElementById("leave-confirm")!.hasAttribute("hidden"), false);
  assert.ok(doc.getElementById("leave-go"));
});

test("cases: an unknown id shows the list with a notice", async () => {
  const { doc, app } = setup();
  await app.render("#/cases/nope");
  assert.ok(doc.getElementById("case-missing"));
  assert.equal(doc.querySelectorAll("[data-case]").length, NEURO_CASES.length);
});

test("ECG: level filter, strip controls and feedback after naming", async () => {
  const { doc, app } = setup();
  await app.render("#/ecg");
  click(doc.querySelector('[data-level="advanced"]')!);
  assert.equal(doc.querySelectorAll("[data-ecg-case]").length, ECG_CASES.filter((c) => c.level === "advanced").length);
  await app.render(`#/ecg/${ECG_CASES[0].id}`);
  const scroll = doc.getElementById("ecg-scroll")!;
  assert.equal(scroll.getAttribute("tabindex"), "0");
  const svg = doc.querySelector("svg.ecg-paper")!;
  click(doc.querySelector('[data-zoom="in"]')!);
  assert.ok(svg.classList.contains("ecg-z2"));
  scroll.dispatchEvent(new doc.defaultView!.KeyboardEvent("keydown", { key: "-", bubbles: true }));
  assert.ok(svg.classList.contains("ecg-z1"));
  assert.match(doc.getElementById("ecg-zoom-state")!.textContent!, /Fit/);
  click(doc.getElementById("ecg-reveal")!);
  click(doc.querySelector('[data-grade="missed"]')!);
  assert.match(doc.getElementById("ecg-grade-status")!.textContent!, /as missed/);
  assert.ok(doc.getElementById("ecg-after-next"));
});

test("tour: the page says why 3D is off when it is", async () => {
  const { doc, app } = setup();
  await app.render("#/world");
  assert.ok(doc.querySelector("main.world.is-flat"));
  assert.match(doc.getElementById("w-mode")?.textContent ?? "", /3D is off/);
});
