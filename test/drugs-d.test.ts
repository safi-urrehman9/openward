/** Calm Study 'D' pass on Antibiotics: phone-first list, drug header and strip, held cards, stacked compare, one-question quiz. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { DRUGS, isHeld } from "../src/modules/clinical/drugs/index.js";

async function setup(hash: string) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://openward.example/" });
  const doc = dom.window.document;
  const store = new Map<string, string>();
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://openward.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => undefined, copy: async () => undefined,
    clock: { now: () => Date.UTC(2026, 11, 17, 6, 30), tzOffsetMin: () => -330 },
  });
  await app.render(hash);
  return doc;
}
const heldDrug = DRUGS.find((d) => d.facts.some(isHeld))!;

test("list: filter has phone keyboard hints and the chips are buttons with pressed state", async () => {
  const doc = await setup("#/drugs");
  const box = doc.getElementById("drug-search")!;
  assert.equal(box.getAttribute("enterkeyhint"), "search");
  assert.equal(box.getAttribute("autocapitalize"), "off");
  const chips = [...doc.querySelectorAll("button[data-family-filter]")];
  assert.ok(chips.length > 3);
  assert.ok(chips.every((c) => c.hasAttribute("aria-pressed")));
  assert.ok(doc.querySelector(".filter-bar #drug-classes"), "chips live in the sticky filter bar");
  assert.equal(doc.querySelectorAll("#abx-seg a").length, 4);
});

test("drug page: compact header holds name and status, strip marks the first section", async () => {
  const doc = await setup(`#/drugs/${heldDrug.id}`);
  const head = doc.querySelector(".drug-head")!;
  assert.equal(head.querySelector("h1")!.textContent, heldDrug.name);
  assert.ok(head.querySelector("#drug-status")!.textContent!.length > 0);
  assert.ok(head.querySelector("a.back")!.getAttribute("aria-label"));
  const links = [...head.querySelectorAll(".sec-strip a")];
  assert.equal(links.length, 5);
  assert.equal(links.filter((a) => a.hasAttribute("aria-current")).length, 1);
  assert.equal(links[0].getAttribute("aria-current"), "true");
});

test("drug page: held cards say 'No value chosen' and never show a big chosen number", async () => {
  const doc = await setup(`#/drugs/${heldDrug.id}`);
  const held = [...doc.querySelectorAll("tr.held")];
  assert.ok(held.length > 0);
  for (const r of held) {
    assert.match(r.textContent!, /No value chosen/);
    assert.equal(r.querySelector(".value"), null);
    assert.ok(r.querySelector(".badge svg"), "status has an icon");
    assert.ok(r.querySelector(".badge")!.textContent!.trim().length > 0, "and words");
  }
});

test("compare: each slot has a visible label tied to its select", async () => {
  const doc = await setup("#/drugs/compare");
  for (const i of [0, 1, 2]) {
    const sel = doc.getElementById(`cmp-${i}`)!;
    assert.equal(sel.tagName, "SELECT");
    assert.ok(doc.querySelector(`label[for="cmp-${i}"]`));
  }
});

test("quiz: one question at a time, Next appears after answering, finishes with a score", async () => {
  const doc = await setup("#/drugs/quiz");
  const qs = [...doc.querySelectorAll<HTMLElement>(".quiz-q")];
  assert.equal(qs.length, 5);
  assert.equal(qs.filter((q) => !q.hidden).length, 1);
  assert.match(doc.getElementById("quiz-progress")!.textContent!, /Question 1 of 5/);
  const next = doc.getElementById("quiz-next") as HTMLButtonElement;
  assert.ok(next.hidden);
  for (let i = 0; i < 5; i++) {
    const cur = qs.find((q) => !q.hidden)!;
    (cur.querySelector(".quiz-opt") as HTMLButtonElement).click();
    assert.ok(!next.hidden, "Next shows after an answer");
    if (i < 4) { assert.match(next.textContent!, /Next question/); next.click(); assert.match(doc.getElementById("quiz-progress")!.textContent!, new RegExp(`Question ${i + 2} of 5`)); }
    else { assert.match(next.textContent!, /See score/); next.click(); }
  }
  assert.ok(qs.every((q) => q.hidden));
  assert.match(doc.getElementById("quiz-score")!.textContent!, /of 5 right/);
});

test("css: targets and text sizes for phones, no hardcoded colours in the new rules", () => {
  const css = readFileSync(new URL("app/static/css/drugs.css", new URL("../../", import.meta.url)), "utf8");
  assert.match(css, /nav\.seg a \{[^}]*min-height: 52px/);
  assert.match(css, /\.drug-link \{[^}]*min-height: 72px/);
  assert.match(css, /\.quiz-opt \{[^}]*min-height: 60px/);
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(css.slice(css.indexOf("Calm Study, phone first"))), false);
});
