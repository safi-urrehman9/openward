/** Button feel (owner's video, 19 Dec 2026): "Copied" in place, a disabled button that says why, slide to confirm.
 *  Code in app/src/feel.ts, styles in app/static/css/components.css section 7. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { flashDone, isOff, setOff, slideToConfirm } from "../app/src/feel.js";
import { ECG_CASES } from "../src/index.js";

const dom = () => new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
function setup() {
  const store = new Map<string, string>();
  const d = dom(); const doc = d.window.document;
  const copied: string[] = [];
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => undefined, copy: async (t) => void copied.push(t),
  });
  return { doc, app, copied, store, win: d.window };
}

test("feel: Copied shows a tick and the word, then the label comes back", async () => {
  const doc = dom().window.document;
  const b = doc.createElement("button"); b.textContent = "Copy address"; doc.body.append(b);
  flashDone(b, "Copied", 10);
  assert.equal(b.textContent, "Copied");
  assert.ok(b.querySelector("svg.feel-tick"), "a tick is drawn");
  assert.ok(b.classList.contains("feel-done"));
  flashDone(b, "Copied", 10); // a second press keeps the original label, not "Copied"
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(b.textContent, "Copy address");
  assert.ok(!b.classList.contains("feel-done"));
});

test("feel: copy buttons on the calculator, About and Study pages say Copied", async () => {
  const { doc, app, copied } = setup();
  await app.render("#/c/tenecteplase-stroke?weightKg=82");
  const btn = doc.querySelector<HTMLButtonElement>('[data-action="copy-result"]')!;
  btn.click(); await new Promise((r) => setTimeout(r, 0));
  assert.equal(copied.length, 1);
  assert.equal(btn.textContent, "Copied");
  await app.render("#/about");
  doc.querySelector<HTMLButtonElement>("#connector-copy")!.click(); await new Promise((r) => setTimeout(r, 0));
  assert.equal(doc.querySelector("#connector-copy")!.textContent, "Copied");
  await app.render("#/study");
  doc.querySelector<HTMLButtonElement>("#study-export")!.click(); await new Promise((r) => setTimeout(r, 0));
  assert.equal(doc.querySelector("#study-export")!.textContent, "Copied");
});

test("feel: a disabled button stays focusable, says why, and does nothing when pressed", async () => {
  const doc = dom().window.document;
  const wrap = doc.createElement("div"); const b = doc.createElement("button"); b.id = "z"; b.textContent = "Zoom in"; wrap.append(b); doc.body.append(wrap);
  let n = 0; b.addEventListener("click", () => { if (!isOff(b)) n++; });
  setOff(b, "Already at the largest size.");
  assert.equal(b.disabled, false, "still in the tab order");
  assert.equal(b.getAttribute("aria-disabled"), "true");
  const why = doc.getElementById(b.getAttribute("aria-describedby")!)!;
  assert.equal(why.textContent, "Already at the largest size.");
  b.click(); assert.equal(n, 0);
  setOff(b, null); setOff(b, null);
  assert.equal(b.getAttribute("aria-disabled"), null);
  assert.equal(doc.querySelectorAll(".feel-why").length, 1, "one reason line, reused");
  b.click(); assert.equal(n, 1);
});

test("feel: the ECG zoom buttons say why at either end", async () => {
  const { doc, app } = setup();
  await app.render(`#/ecg/${ECG_CASES[0].id}`);
  const out = doc.querySelector<HTMLButtonElement>('[data-zoom="out"]')!, inn = doc.querySelector<HTMLButtonElement>('[data-zoom="in"]')!;
  assert.equal(out.getAttribute("aria-disabled"), "true");
  assert.match(doc.getElementById(out.getAttribute("aria-describedby")!)!.textContent!, /smallest/);
  inn.click(); inn.click(); inn.click();
  assert.equal(inn.getAttribute("aria-disabled"), "true");
  assert.match(doc.getElementById(inn.getAttribute("aria-describedby")!)!.textContent!, /largest/);
  assert.equal(out.getAttribute("aria-disabled"), null);
  assert.ok(doc.querySelector("svg.ecg-paper")!.classList.contains("ecg-z3"));
});

test("feel: slide to confirm needs a deliberate act; the keyboard presses twice", async () => {
  const win = dom().window; const doc = win.document;
  let done = 0;
  const el = slideToConfirm(doc, { id: "s", label: "Slide to clear", name: "Clear", armed: "Press again to clear", done: "Cleared", onConfirm: () => done++ });
  doc.body.append(el);
  const handle = doc.getElementById("s") as HTMLButtonElement;
  assert.equal(handle.textContent, "Clear", "the handle's name says what it does");
  // a pointer tap without a drag only explains
  handle.dispatchEvent(new win.MouseEvent("click", { bubbles: true, detail: 1 }));
  assert.equal(done, 0);
  assert.match(el.querySelector(".slide-label")!.textContent!, /Drag the handle/);
  // keyboard: first press arms, second confirms
  handle.click();
  assert.equal(done, 0); assert.equal(handle.textContent, "Press again to clear");
  handle.click();
  assert.equal(done, 1); assert.ok(el.classList.contains("is-done"));
  handle.click();
  assert.equal(done, 1, "a press after it is done does nothing");
});

test("feel: dragging the handle most of the way confirms; less springs back", async () => {
  const win = dom().window; const doc = win.document;
  let done = 0;
  const el = slideToConfirm(doc, { id: "s", label: "Slide", name: "Clear", armed: "Again", done: "Cleared", onConfirm: () => done++ });
  doc.body.append(el);
  const handle = doc.getElementById("s") as HTMLButtonElement;
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 56, right: 300, bottom: 56, x: 0, y: 0, toJSON: () => ({}) });
  handle.getBoundingClientRect = () => ({ left: 4, top: 4, width: 48, height: 48, right: 52, bottom: 52, x: 4, y: 4, toJSON: () => ({}) });
  const ev = (type: string, x: number) => { const e = new win.MouseEvent(type, { bubbles: true, clientX: x }); Object.assign(e, { pointerId: 1 }); handle.dispatchEvent(e); };
  ev("pointerdown", 20); ev("pointermove", 120); ev("pointerup", 120);
  assert.equal(done, 0); assert.ok(el.classList.contains("is-sprung"));
  assert.equal(el.style.getPropertyValue("--x"), "0");
  ev("pointerdown", 20); ev("pointermove", 260); ev("pointerup", 260);
  assert.equal(done, 1);
});

test("feel: study data is cleared by the slider, not by one tap", async () => {
  const { doc, app } = setup();
  await app.render("#/study");
  const handle = doc.getElementById("study-reset")!;
  assert.ok(handle.closest(".slide-confirm"));
  assert.match(doc.querySelector(".slide-confirm .slide-label")!.textContent!, /Slide to clear study data/);
});

test("feel: styles for the three behaviours exist and a press never moves the target", () => {
  const css = readFileSync("app/static/css/components.css", "utf8");
  for (const s of [".feel-done", ".feel-why", ".slide-confirm", ".slide-handle", "--color-overlay-pressed"]) assert.ok(css.includes(s), s);
  const shell = readFileSync("app/static/css/shell.css", "utf8");
  assert.doesNotMatch(shell, /:active\s*\{[^}]*transform/, "a press paints; it never moves the button");
});

test("QA F4, F6, F7: notes field is 16 px or more, legal links are full targets, the progress table has a header", async () => {
  const topic = readFileSync("app/static/css/topic.css", "utf8");
  assert.match(topic, /\.topic-fold textarea \{[^}]*font-size: var\(--text-body-size\)/);
  const styles = readFileSync("app/static/styles.css", "utf8");
  assert.match(styles, /main\.legal \.legal-links a \{[^}]*min-height: var\(--size-target\)/);
  const { doc, app } = setup();
  await app.render("#/study");
  for (const th of doc.querySelectorAll("#study-progress thead th")) assert.ok(th.textContent!.trim(), "no empty header cell");
});

test("tour: never blocks a page; opening another page, tapping outside or the close button ends it", async () => {
  const tick = () => new Promise((r) => setTimeout(r, 20));
  const a = setup();
  await a.app.render("#/"); await tick();
  assert.ok(a.doc.getElementById("tour"), "first visit shows the tour");
  assert.notEqual(a.doc.activeElement?.closest?.("#tour") ?? null, a.doc.getElementById("tour"), "it does not take focus");
  await a.app.render("#/calcs");
  assert.equal(a.doc.getElementById("tour"), null, "another page ends it");
  assert.equal(a.store.get("ow.tour"), "done");

  const b = setup();
  await b.app.render("#/"); await tick();
  b.doc.body.dispatchEvent(new b.win.MouseEvent("pointerdown", { bubbles: true }));
  assert.equal(b.doc.getElementById("tour"), null, "a tap outside ends it");

  const c = setup();
  await c.app.render("#/"); await tick();
  c.doc.querySelector<HTMLButtonElement>(".tour-close")!.click();
  assert.equal(c.doc.getElementById("tour"), null, "the close button ends it");
});

test("calculator page: Show working appears once; CURB-65 names its criteria in words", async () => {
  const { doc, app } = setup();
  await app.render("#/c/curb65?confusion=true&urea=8&ureaUnit=mmol%2FL&respiratoryRate=32&systolicBp=85&diastolicBp=50&age=70");
  const all = [...doc.querySelectorAll("#main button, #main summary")].filter((e) => /^\s*Show working\s*$/.test(e.textContent!));
  assert.equal(all.length, 1);
  const text = doc.getElementById("result")?.textContent ?? "";
  assert.doesNotMatch(text, /respiratoryRate|bloodPressure/);
  assert.match(text, /Respiratory rate 30\/min or more/);
});
