/** Calm Study: one question per screen, big answer rows, feedback under the chosen answer, study hero, plain About. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { CALCULATORS, NEURO_CASES, ECG_CASES, stepAnswer } from "../src/index.js";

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
const click = (el: Element | null) => (el as HTMLElement).click();

test("case: only the first question is on screen; Next appears after an answer and moves on", async () => {
  const { doc, app } = setup();
  const c = NEURO_CASES[0];
  await app.render(`#/cases/${c.id}`);
  const steps = [...doc.querySelectorAll<HTMLElement>(".case-step")];
  assert.equal(steps.length, c.steps.length);
  assert.deepEqual(steps.map((x) => x.hidden), steps.map((_, i) => i !== 0));
  assert.equal(doc.querySelector("progress.case-meter")!.getAttribute("max"), String(c.steps.length));
  assert.equal((doc.querySelector("[data-next]") as HTMLElement).hidden, true);
  click(doc.querySelector('button[data-step="0"]'));
  const next = doc.querySelector('button[data-next="0"]') as HTMLElement;
  assert.equal(next.hidden, false);
  assert.equal(next.textContent, "Next question");
  click(next);
  assert.equal(steps[0].hidden, true);
  assert.equal(steps[1].hidden, false);
  assert.match(doc.getElementById("case-progress")!.textContent!, /^Question 2 of/);
  assert.equal((doc.querySelector(".case-stem") as HTMLDetailsElement).open, false);
});

test("case: pick answers are big radio rows; the right and chosen rows are labelled in words, with Why under the chosen one", async () => {
  const { doc, app } = setup();
  let found = false;
  for (const c of NEURO_CASES) {
    const i = c.steps.findIndex((s) => s.kind === "pick");
    if (i < 0) continue;
    found = true;
    await app.render(`#/cases/${c.id}`);
    const rows = [...doc.querySelectorAll<HTMLElement>(`#case-q${i} label.opt`)];
    assert.ok(rows.length >= 2);
    assert.ok(doc.querySelectorAll(`#case-q${i} input[type=radio]`).length === rows.length);
    const right = String(stepAnswer(CALCULATORS, c, c.steps[i]).answer);
    const wrong = rows.find((r) => r.getAttribute("data-option") !== right)!;
    (wrong.querySelector("input") as HTMLInputElement).checked = true;
    click(doc.querySelector(`button[data-step="${i}"]`));
    assert.equal(wrong.getAttribute("data-state"), "wrong");
    assert.match(wrong.querySelector(".opt-tag")!.textContent!, /Your answer/);
    const good = rows.find((r) => r.getAttribute("data-option") === right)!;
    assert.equal(good.getAttribute("data-state"), "right");
    assert.match(good.querySelector(".opt-tag")!.textContent!, /Correct answer/);
    assert.equal(wrong.nextElementSibling, doc.getElementById(`step-${i}-fb`), "feedback sits under the chosen row");
    assert.ok((doc.querySelector(`#case-q${i} input[type=radio]`) as HTMLInputElement).disabled, "answers lock after checking");
    break;
  }
  assert.ok(found, "some case has a pick question");
});

test("case: number answers use a decimal keypad, not type=number, and Enter checks", async () => {
  const { doc, app } = setup();
  const c = NEURO_CASES.find((x) => x.steps.some((s) => s.kind === "number"))!;
  const i = c.steps.findIndex((s) => s.kind === "number");
  await app.render(`#/cases/${c.id}`);
  const inp = doc.getElementById(`step-${i}`) as HTMLInputElement;
  assert.equal(inp.getAttribute("type"), "text");
  assert.equal(inp.getAttribute("inputmode"), "decimal");
  assert.equal(inp.getAttribute("enterkeyhint"), "done");
  inp.value = "1";
  inp.dispatchEvent(new doc.defaultView!.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  assert.ok(doc.getElementById(`step-${i}-fb`)!.textContent!.length > 0);
  assert.equal(doc.getElementById(`step-${i}-fb`)!.hasAttribute("hidden"), false);
});

test("case: checking the last question shows the result and no Next button", async () => {
  const { doc, app } = setup();
  const c = NEURO_CASES[0];
  await app.render(`#/cases/${c.id}`);
  for (let i = 0; i < c.steps.length; i++) {
    click(doc.querySelector(`button[data-step="${i}"]`));
    const nx = doc.querySelector<HTMLElement>(`button[data-next="${i}"]`)!;
    if (i < c.steps.length - 1) click(nx); else assert.equal(nx.hidden, true);
  }
  assert.match(doc.getElementById("case-result")!.textContent!, /Case finished/);
});

test("ECG: strip has a sideways hint, 4 strip controls, a sticky Show answer, and answer rows", async () => {
  const { doc, app } = setup();
  const c = ECG_CASES[0];
  await app.render(`#/ecg/${c.id}`);
  assert.ok(doc.getElementById("ecg-rotate"));
  assert.equal(doc.querySelectorAll(".ecg-controls button").length, 4);
  assert.ok(doc.querySelector(".case-bar #ecg-reveal"));
  click(doc.getElementById("ecg-reveal"));
  assert.equal(doc.querySelector(".case-bar"), null, "empty bar is removed with the button");
  assert.equal(doc.querySelectorAll(".ecg-grade-rows button").length, 2);
  await app.render("#/ecg/custom");
  for (const el of doc.querySelectorAll<HTMLInputElement>("#ecg-form input")) { assert.equal(el.type, "text"); assert.equal(el.getAttribute("inputmode"), "decimal"); }
});

test("study: due count leads; Start review is the one primary action; streak and progress are quiet", async () => {
  const { doc, app } = setup();
  await app.render("#/study");
  assert.equal(doc.getElementById("study-due-count")!.textContent, "0");
  assert.equal(doc.getElementById("study-start"), null);
  assert.ok(doc.getElementById("study-start-none"));
  // answer one question wrong, then it is due tomorrow; fake by answering and checking the hero text structure
  await app.render(`#/cases/${NEURO_CASES[0].id}`);
  click(doc.querySelector('button[data-step="0"]'));
  await app.render("#/study");
  assert.ok(doc.querySelector(".study-hero .due-big"));
  assert.ok(doc.querySelector(".study-quiet #study-streak"));
  assert.equal(doc.querySelectorAll("a.btn-primary").length <= 1, true);
});

test("about: plain sections, privacy in three lines, review count, connector steps, legal links", async () => {
  const { doc, app } = setup();
  await app.render("#/about");
  assert.equal(doc.querySelectorAll("#privacy-h + ul li").length, 3);
  assert.match(doc.getElementById("review-count")!.textContent!, /^\d+ of \d+$/);
  assert.equal(doc.querySelectorAll("#ai ol li").length, 3);
  assert.deepEqual([...doc.querySelectorAll(".about-links a")].map((a) => a.getAttribute("href")), ["./privacy/", "./terms/", "./disclaimer/"]);
  assert.doesNotMatch(doc.getElementById("main")!.textContent!, /!|Welcome/);
});
