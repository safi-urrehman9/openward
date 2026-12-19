import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { decodeRoute } from "../app/src/model.js";
import { patient } from "../app/src/session.js";
import { SITUATIONS, strokePreview } from "../app/src/pages/ward.js";
import { QUIZ, TOPICS, curbResult } from "../app/src/pages/topic.js";
import { CALCULATORS, calculate } from "../src/calc.js";
import { allCss } from "./css-all.js";

function setup(mode = "ward") {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const store = new Map<string, string>([["ow.mode", mode]]);
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => {}, copy: async () => {},
  });
  return { doc, app, store, win: dom.window };
}
/** Waits until a lazy-loaded piece is in the page (a dynamic import takes longer on a slow disk), up to 5 s. */
const until = async (ok: () => unknown) => { for (let i = 0; i < 250 && !ok(); i++) await new Promise((r) => setTimeout(r, 20)); };
const click = (el: Element | null) => (el as HTMLElement).click();

test("ward situations: every card opens a calculator that exists", () => {
  for (const s of SITUATIONS) assert.ok(CALCULATORS.some((c) => c.id === s.id), s.id);
  assert.equal(SITUATIONS.length, 6);
});

test("stroke preview: the same dose the calculator gives, and null outside 30 to 300 kg", () => {
  const r = calculate("tenecteplase-stroke", { weightKg: 70 });
  assert.deepEqual(strokePreview("70"), { mg: Number(r.outputs.doseMg.value), ml: Number(r.outputs.volumeMl.value) });
  assert.equal(strokePreview(""), null);
  assert.equal(strokePreview("29"), null);
  assert.equal(strokePreview("301"), null);
  assert.equal(strokePreview("abc"), null);
});

test("ward home: weight sheet sets the weight, rejects out-of-range, closes on Escape and returns focus", async () => {
  patient.set("weightKg", "");
  const { doc, app, win } = setup();
  await app.render("#/");
  const btn = doc.getElementById("ward-weight") as HTMLElement;
  assert.match(btn.textContent!, /Not set/);
  assert.match(doc.querySelector('[data-situation="tenecteplase-stroke"] .sit-preview')!.textContent!, /Set the weight/);
  click(btn); await until(() => doc.getElementById("ward-w-in"));
  const input = doc.getElementById("ward-w-in") as HTMLInputElement;
  assert.ok(input && doc.querySelector('.ward-sheet[role="dialog"][aria-modal="true"]'));
  input.value = "500"; input.dispatchEvent(new win.Event("change", { bubbles: true }));
  assert.match(doc.querySelector(".ward-msg")!.textContent!, /outside 1 to 300/);
  assert.equal(patient.get().weightKg, "");
  input.value = "70"; input.dispatchEvent(new win.Event("change", { bubbles: true }));
  assert.equal(patient.get().weightKg, "70");
  assert.match(btn.textContent!, /70 kg/);
  const p = strokePreview("70")!;
  assert.match(doc.querySelector('[data-situation="tenecteplase-stroke"] .sit-preview')!.textContent!, new RegExp(`${p.mg} mg`));
  doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(doc.querySelector(".ward-sheet"), null);
  assert.equal(doc.activeElement, btn);
  patient.set("weightKg", "");
});

test("ward home: Done closes the sheet when the weight is valid and the stepper moves one kilogram", async () => {
  patient.set("weightKg", "60");
  const { doc, app } = setup();
  await app.render("#/");
  click(doc.getElementById("ward-weight")); await until(() => doc.getElementById("ward-w-done"));
  click(doc.querySelector('.ward-step[aria-label="One kilogram more"]'));
  assert.equal(patient.get().weightKg, "61");
  click(doc.getElementById("ward-w-done"));
  assert.equal(doc.querySelector(".ward-sheet"), null);
  patient.set("weightKg", "");
});

test("topic route: decodes known scores, unknown ids fall back to Study", () => {
  assert.deepEqual(decodeRoute("#/learn/curb65"), { view: "topic", id: "curb65" });
  assert.deepEqual(decodeRoute("#/learn/not-a-score"), { view: "study" });
  for (const id of TOPICS) assert.ok(CALCULATORS.some((c) => c.id === id), id);
});

test("CURB-65 helper: score, band and published mortality come from the calculator", () => {
  assert.equal(curbResult(0).score, 0);
  assert.equal(curbResult(0b11111).score, 5);
  assert.equal(curbResult(0b10101).score, 3);
  assert.deepEqual([0, 1, 3, 7, 15, 31].map((m) => curbResult(m).mortality), [0.7, 3.2, 3, 17, 41.5, 57]);
  assert.equal(curbResult(0b00011).band, "moderate");
});

test("topic page: Learn, Try and Quiz for CURB-65; Try runs the calculator; Quiz gives feedback with the source", async () => {
  const { doc, app } = setup("study");
  await app.render("#/learn/curb65");
  assert.match(doc.querySelector("h1")!.textContent!, /^CURB-65/);
  assert.equal(doc.querySelectorAll(".topic-tab").length, 3);
  assert.ok(doc.getElementById("topic-sources"));
  assert.equal(doc.querySelectorAll(".topic-mort li").length, 6);
  // Try
  click(doc.querySelector('[data-tab="try"]'));
  assert.equal(doc.querySelectorAll(".topic-sw").length, 5);
  const score = () => doc.querySelector("#topic-result .topic-score")!.textContent;
  assert.equal(score(), "3");
  click(doc.querySelector('[data-criterion="age"]'));
  assert.equal(score(), "2");
  assert.equal(doc.querySelector('[data-criterion="age"]')!.getAttribute("aria-checked"), "false");
  // Quiz: pick the right answer for question 1
  click(doc.querySelector('[data-tab="quiz"]'));
  const right = String(curbResult(QUIZ[0].mask).score);
  click(doc.querySelector(`[data-option="${right}"]`));
  assert.match(doc.getElementById("topic-feedback")!.textContent!, /Right\./);
  assert.match(doc.getElementById("topic-feedback")!.textContent!, /Lim 2003/);
  for (let i = 0; i < QUIZ.length; i++) {
    if (i > 0) { const q = QUIZ[i]; const r = curbResult(q.mask); click(doc.querySelector(`[data-option="${q.ask === "score" ? r.score : r.band}"]`)); }
    click(doc.getElementById("topic-next"));
  }
  assert.equal(doc.querySelector("#topic-quiz-done .topic-score")!.textContent, `${QUIZ.length}/${QUIZ.length}`);
});

test("topic page: scores without a quiz get Learn and a link to the calculator; the page keeps no notes and no storage", async () => {
  const { doc, app, store } = setup("study");
  await app.render("#/learn/qsofa");
  assert.equal(doc.querySelectorAll(".topic-tab").length, 0);
  assert.equal(doc.getElementById("topic-open-calc")!.getAttribute("href"), "#/c/qsofa");
  const ta = doc.getElementById("topic-notes") as HTMLTextAreaElement;
  ta.value = "private note"; ta.dispatchEvent(new (doc.defaultView as any).Event("input", { bubbles: true }));
  assert.equal([...store.values()].some((v) => v.includes("private note")), false);
});

test("study page lists the scores to learn, each one link to its topic", async () => {
  const { doc, app } = setup("study");
  await app.render("#/study");
  const hrefs = [...doc.querySelectorAll("#study-topics a")].map((a) => a.getAttribute("href"));
  assert.deepEqual(hrefs, TOPICS.map((id) => `#/learn/${id}`));
});

test("CSS: ward and topic controls are at least 44 px; no gradient, blur or shadow on situation cards", () => {
  const css = allCss();
  assert.match(css, /\.topic-tab \{[^}]*min-height: 44px/);
  const card = css.match(/\.sit \{[^}]*\}/)![0];
  assert.doesNotMatch(card, /gradient|blur/);
  assert.match(css, /\.ward-rail \{[^}]*scroll-padding-inline: 1rem/);
  assert.match(css, /\.sit \{[^}]*flex: 0 0 200px;[^}]*height: 236px/);
});

test("study home: hero card opens CURB-65, two tiles, Explore reaches every area, Settings opens About with the Day/Night control", async () => {
  const { doc, app } = setup("study");
  await app.render("#/");
  assert.equal(doc.getElementById("study-hero")!.getAttribute("href"), "#/learn/curb65");
  assert.equal(doc.querySelectorAll(".duo .duo-tile").length, 2);
  const hrefs = [...doc.querySelectorAll(".explore-list a")].map((a) => a.getAttribute("href"));
  assert.deepEqual(hrefs, ["#/cases", "#/ecg", "#/abx", "#/drugs", "#/fluids", "#/calcs", "#/about"]);
  await app.render("#/about");
  assert.ok(doc.querySelector("#settings-h"));
  assert.equal(doc.querySelectorAll("main.about .theme-opt").length, 3);
});
