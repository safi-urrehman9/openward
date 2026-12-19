/** "Ask your AI" on calculators, drug pages and antibiotic regimens: the prompt carries the numbers and sources,
 *  held doses stay held, and after copying the app names AI apps by their plain home pages. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { AI_APPS } from "../app/src/ai-apps.js";

function setup() {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const copied: string[] = [];
  const store = new Map<string, string>();
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => {},
    copy: async (t) => { copied.push(t); },
  });
  return { doc, app, copied };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
const appLinks = (el: Element | null) => [...(el?.querySelectorAll("a[data-ai-app]") ?? [])].map((a) => a.getAttribute("href"));

test("AI app links are plain https home pages with no query, so no values leave the device unless pasted", () => {
  for (const [, url] of AI_APPS) { const u = new URL(url); assert.equal(u.protocol, "https:"); assert.equal(u.search, ""); assert.equal(u.hash, ""); }
});

test("calculator: after copying, the status names the AI apps", async () => {
  const { doc, app, copied } = setup();
  await app.render("#/c/tenecteplase-stroke?weightKg=82");
  (doc.querySelector('[data-action="ask-ai"]') as HTMLButtonElement).click();
  await tick(); await tick();
  assert.match(copied[0], /22\.5/);
  assert.deepEqual(appLinks(doc.querySelector("#result .copy-status")), AI_APPS.map(([, u]) => u));
});

test("drug page: the prompt carries the page with held doses per source and tells the AI not to choose", async () => {
  const { doc, app, copied } = setup();
  await app.render("#/drugs/meropenem");
  const btn = doc.querySelector('.drug-page [data-action="ask-ai"]') as HTMLButtonElement;
  assert.ok(btn, "Ask your AI on the drug page");
  btn.click(); await tick();
  const p = copied[0];
  assert.match(p, /Meropenem/);
  assert.match(p, /marked Held[^\n]*do not choose one/);
  assert.match(p, /Held/);
  assert.match(p, /Civica: 1 g per dose, every 8 h/);
  assert.match(p, /Do not change, recalculate or add any number/);
  assert.match(p, /https:\/\/calc\.example\/#\/drugs\/meropenem/);
  assert.equal(appLinks(btn.closest(".ask-ai")).length, AI_APPS.length);
});

test("antibiotic guide: each regimen row has Ask your AI with the printed regimen", async () => {
  const { doc, app, copied } = setup();
  await app.render("#/abx?q=meningitis");
  const row = doc.querySelector('[data-abx="meningitis"]')!;
  (row.querySelector('[data-action="ask-ai"]') as HTMLButtonElement).click(); await tick();
  assert.match(copied[0], /Acute Meningitis/);
  assert.match(copied[0], /National Treatment Guidelines/);
  assert.match(copied[0], /Do not give a treatment decision or a prescription/);
});

test("clipboard blocked: the prompt is shown to select by hand instead", async () => {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const app = mount(doc.getElementById("app")!, { doc, baseUrl: "https://calc.example/", storage: { getItem: () => null, setItem: () => {} }, replaceHash: () => {}, copy: async () => { throw new Error("denied"); } });
  await app.render("#/drugs/meropenem");
  (doc.querySelector('.drug-page [data-action="ask-ai"]') as HTMLButtonElement).click(); await tick();
  assert.match(doc.querySelector(".drug-page .ask-ai textarea")?.textContent ?? "", /Meropenem/);
});
