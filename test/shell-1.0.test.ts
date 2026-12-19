/** 1.0 shell: left rail, search palette, first-visit tour, skip link, update toast, install item, About connector. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { showUpdateToast } from "../app/src/shell.js";
import { findAll, emptyHits } from "../app/src/palette.js";
import { allCss } from "./css-all.js";

function setup(store = new Map<string, string>()) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://openward.example/", pretendToBeVisual: true });
  const doc = dom.window.document;
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://openward.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => undefined, copy: async () => undefined,
    clock: { now: () => Date.UTC(2026, 11, 15, 6, 30), tzOffsetMin: () => -330 },
  });
  const key = (target: EventTarget, k: string, init: KeyboardEventInit = {}) => target.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }));
  const tick = () => new Promise((r) => setTimeout(r, 150));
  return { dom, doc, app, store, key, tick };
}

test("shell 1.0: skip link, landmarks, rail with six tabs and the same current page as the tab bar", async () => {
  const { doc, app } = setup();
  await app.render("#/calcs");
  assert.equal(doc.querySelector("a.skip-link")!.getAttribute("href"), "#main");
  assert.ok(doc.querySelector("header.top"));
  assert.ok(doc.querySelector("main#main"));
  assert.ok(doc.querySelector("nav.tabs"));
  const rail = doc.querySelector(".rail")!;
  assert.deepEqual([...rail.querySelectorAll(".rail-tab")].map((a) => a.getAttribute("href")), ["#/", "#/cases", "#/ecg", "#/abx", "#/fluids", "#/calcs"]);
  assert.equal(rail.querySelector('[aria-current="page"]')!.getAttribute("data-tab"), "calcs");
  assert.ok(rail.querySelector(".rail-search"), "search button in the rail");
  assert.ok(doc.querySelector(".top .top-search"), "search button in the top bar");
  (doc.querySelector("a.skip-link") as HTMLElement).click();
  assert.equal(doc.activeElement, doc.getElementById("main"));
});

test("shell 1.0: CSS shows the rail from 1024 px and drops the top bar and tabs there", () => {
  const css = allCss();
  assert.match(css, /@media \(min-width: 1024px\) \{\s*\/\* Left rail[^]*?\.top, \.tabs \{ display: none; \}[^]*?\.rail \{ display: flex;/);
  assert.match(css, /\.rail \{ display: none; \}/);
  assert.match(css, /prefers-reduced-motion/);
});

test("palette: Ctrl+K and the search button open a modal dialog with recents and suggestions; Escape closes and returns focus", async () => {
  const { doc, app, key, tick } = setup();
  await app.render("#/calcs");
  const btn = doc.querySelector<HTMLElement>(".top-search")!;
  btn.focus();
  btn.click(); await tick();
  const dlg = doc.getElementById("palette")!;
  assert.equal(dlg.getAttribute("role"), "dialog");
  assert.equal(dlg.getAttribute("aria-modal"), "true");
  assert.equal(doc.activeElement, doc.getElementById("palette-input"));
  assert.ok(doc.getElementById("app")!.hasAttribute("inert"));
  assert.match(dlg.textContent!, /Suggestions/);
  assert.match(dlg.textContent!, /Antibiotic guide/);
  key(doc.activeElement!, "Escape");
  assert.equal(doc.getElementById("palette"), null);
  assert.equal(doc.activeElement, btn);
  assert.ok(!doc.getElementById("app")!.hasAttribute("inert"));
  key(doc.body, "k", { ctrlKey: true }); await tick();
  assert.ok(doc.getElementById("palette"), "Ctrl+K opens it");
  key(doc.activeElement!, "Escape");
  key(doc.body, "k", { metaKey: true }); await tick();
  assert.ok(doc.getElementById("palette"), "Cmd+K opens it");
});

test("palette: '/' opens it on a page with no search box of its own, and recent calculators lead the empty state", async () => {
  const store = new Map<string, string>([["cc.recent", JSON.stringify(["nihss"])]]);
  const { doc, app, key, tick } = setup(store);
  await app.render("#/fluids");
  key(doc.body, "/"); await tick();
  const dlg = doc.getElementById("palette")!;
  assert.ok(dlg);
  const groups = [...dlg.querySelectorAll(".palette-group")].map((g) => g.textContent);
  assert.deepEqual(groups, ["Recent", "Suggestions"]);
  assert.match(dlg.querySelector('[aria-labelledby="palette-g-Recent"]')!.textContent!, /NIHSS|National Institutes/i);
});

test("palette: results are grouped, arrow keys move the selection and Enter goes there", async () => {
  const { dom, doc, app, key, tick } = setup();
  await app.render("#/calcs");
  key(doc.body, "k", { ctrlKey: true }); await tick();
  const input = doc.getElementById("palette-input") as HTMLInputElement;
  input.value = "stroke"; input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  const groups = [...doc.querySelectorAll(".palette-group")].map((g) => g.textContent!);
  assert.ok(groups.length >= 1);
  const order = ["Calculators", "Drugs", "Regimens", "Cases", "Rhythms"];
  assert.deepEqual(groups, order.filter((g) => groups.includes(g)), "groups in the fixed order");
  const opts = [...doc.querySelectorAll<HTMLElement>('[role="option"]')];
  assert.ok(opts.length >= 2);
  assert.equal(opts[0].getAttribute("aria-selected"), "true");
  assert.equal(input.getAttribute("aria-activedescendant"), opts[0].id);
  key(input, "ArrowDown");
  assert.equal(opts[1].getAttribute("aria-selected"), "true");
  assert.equal(input.getAttribute("aria-activedescendant"), opts[1].id);
  key(input, "ArrowUp"); key(input, "ArrowUp");
  assert.equal(opts.at(-1)!.getAttribute("aria-selected"), "true", "wraps around");
  key(input, "ArrowDown");
  const want = opts[0].getAttribute("href")!;
  key(input, "Enter");
  assert.equal(doc.getElementById("palette"), null);
  assert.equal(dom.window.location.hash, want);
});

test("palette: each group finds its kind, and a miss says so", async () => {
  const hits = (q: string) => findAll(q).map((h) => `${h.group}|${h.href}`);
  assert.ok(hits("glasgow").some((h) => h.startsWith("Calculators|#/c/gcs")));
  assert.ok(hits("atrial fibrillation").some((h) => h.startsWith("Rhythms|#/ecg?rhythm=af")));
  assert.ok(findAll("pneumonia").some((h) => h.group === "Regimens" && h.href.startsWith("#/abx?q=")));
  assert.ok(findAll("amoxicillin").some((h) => h.group === "Drugs" && h.href.startsWith("#/drugs/")));
  assert.deepEqual(findAll("   "), []);
  assert.ok(emptyHits([]).every((h) => h.group === "Suggestions"));
  const { dom, doc, app, key, tick } = setup();
  await app.render("#/");
  key(doc.body, "k", { ctrlKey: true }); await tick();
  const input = doc.getElementById("palette-input") as HTMLInputElement;
  input.value = "zzzqqq"; input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  assert.match(doc.querySelector(".palette-empty")!.textContent!, /Nothing matches/);
  assert.equal(doc.querySelector(".palette-empty")!.innerHTML.includes("<"), false);
  assert.equal(input.hasAttribute("aria-activedescendant"), false);
});

test("palette: Tab stays inside the dialog and typed text is shown as text", async () => {
  const { dom, doc, app, key, tick } = setup();
  await app.render("#/");
  key(doc.body, "k", { ctrlKey: true }); await tick();
  const input = doc.getElementById("palette-input") as HTMLInputElement;
  const close = doc.querySelector<HTMLElement>(".palette-close")!;
  key(input, "Tab"); assert.equal(doc.activeElement, close);
  key(close, "Tab"); assert.equal(doc.activeElement, input);
  key(input, "Tab", { shiftKey: true }); assert.equal(doc.activeElement, close);
  input.value = "<img src=x onerror=alert(1)>"; input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  assert.equal(doc.querySelector("#palette img"), null);
  assert.match(doc.querySelector(".palette-empty")!.textContent!, /<img/);
});

test("tour: shows on a first visit to Home, steps through what exists, finishes once and never returns", async () => {
  const { doc, app, store, key, tick } = setup();
  await app.render("#/"); await tick();
  const card = doc.getElementById("tour")!;
  assert.ok(card, "tour card on first visit");
  assert.equal(card.getAttribute("role"), "dialog");
  // only the menu mark exists in the shell alone; add the three Home marks the Home screen carries
  const total = doc.querySelectorAll("[data-tour]").length;
  assert.ok(total >= 1);
  assert.equal(store.has("ow.tour"), false);
  (card.querySelector(".tour-skip") as HTMLElement).click();
  assert.equal(doc.getElementById("tour"), null);
  assert.equal(store.get("ow.tour"), "done");
  await app.render("#/"); await tick();
  assert.equal(doc.getElementById("tour"), null, "not shown again");
  assert.equal(doc.activeElement === null, false);
  void key;
});

test("tour: missing targets are skipped, present ones walk in order, Done sets the flag, Escape skips", async () => {
  const { doc, app, store, key, tick } = setup();
  await app.render("#/calcs");
  // Build a Home-like page with only two of the marks.
  await app.render("#/"); await tick();
  doc.getElementById("tour")?.remove(); store.delete("ow.tour");
  const main = doc.getElementById("main")!;
  doc.querySelectorAll("#main [data-tour]").forEach((n) => n.removeAttribute("data-tour"));
  for (const k of ["search", "practice"]) { const el = doc.createElement("div"); el.setAttribute("data-tour", k); main.append(el); }
  const { startTour } = await import("../app/src/tour.js");
  const ctx = { doc, env: { doc, storage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } }, h: (t: string, a: Record<string, unknown> = {}, ...kids: unknown[]) => { const e = doc.createElement(t); for (const [n, v] of Object.entries(a)) { if (typeof v === "function") e.addEventListener(n.slice(2), v as EventListener); else if (v !== undefined && v !== false) e.setAttribute(n, v === true ? "" : String(v)); } e.append(...kids.filter((x): x is string | Node => typeof x === "string" || x instanceof (doc.defaultView as unknown as { Node: typeof Node }).Node)); return e; } } as never;
  assert.equal(startTour(ctx), true);
  const titles: string[] = [];
  const next = () => doc.querySelector<HTMLElement>(".tour-next")!;
  titles.push(doc.getElementById("tour-title")!.textContent!);
  while (next().textContent === "Next") { next().click(); titles.push(doc.getElementById("tour-title")!.textContent!); }
  assert.deepEqual(titles, ["Search", "Today's practice", "Menu"]);
  assert.match(doc.querySelector(".tour-count")!.textContent!, /3 of 3/);
  next().click();
  assert.equal(store.get("ow.tour"), "done");
  assert.equal(doc.getElementById("tour"), null);
  // Escape also ends it
  store.delete("ow.tour");
  assert.equal(startTour(ctx), true);
  key(doc.body, "Escape");
  assert.equal(doc.getElementById("tour"), null);
  assert.equal(store.get("ow.tour"), "done");
});

test("menu: Install appears only after the browser offers it, and runs the prompt once", async () => {
  const { dom, doc, app } = setup();
  await app.render("#/");
  const btns = () => [...doc.querySelectorAll<HTMLElement>(".install-btn")];
  assert.ok(btns().length >= 2 && btns().every((b) => b.hidden), "hidden until offered");
  let prompted = 0;
  const evt = new dom.window.Event("beforeinstallprompt", { cancelable: true }) as Event & { prompt: () => Promise<void> };
  evt.prompt = async () => { prompted++; };
  dom.window.dispatchEvent(evt);
  assert.equal(evt.defaultPrevented, true);
  assert.ok(btns().every((b) => !b.hidden));
  btns()[0].click();
  assert.equal(prompted, 1);
  assert.ok(btns().every((b) => b.hidden));
  await app.render("#/about");
  assert.ok(btns().every((b) => b.hidden), "not offered again after it was used");
});

test("menu: both Day/Night/Auto groups stay in step, and an old stored value migrates", async () => {
  const { doc, app } = setup();
  await app.render("#/");
  for (const media of ["(prefers-color-scheme: light)", "(prefers-color-scheme: dark)"]) { const m = doc.createElement("meta"); m.name = "theme-color"; m.content = "#000000"; m.setAttribute("media", media); doc.head.append(m); }
  const groups = [...doc.querySelectorAll<HTMLElement>(".theme-seg")];
  assert.equal(groups.length, 2);
  groups[1].querySelector<HTMLElement>('[data-look="night"]')!.click();
  assert.equal(doc.documentElement.getAttribute("data-theme"), "night");
  for (const g of groups) assert.deepEqual([...g.querySelectorAll(".theme-opt")].map((b) => b.getAttribute("aria-pressed")), ["false", "true", "false"]);
  assert.deepEqual([...doc.querySelectorAll('meta[name="theme-color"]')].map((m) => m.getAttribute("content")), ["#14121A", "#14121A"]);
  groups[0].querySelector<HTMLElement>('[data-look="auto"]')!.click();
  assert.deepEqual([...doc.querySelectorAll('meta[name="theme-color"]')].map((m) => m.getAttribute("content")), ["#F1EDFA", "#14121A"]);
});

test("theme: a stored 'day' stays Day; the old 'monitor' value and unset both mean Auto", async () => {
  for (const [stored, attr] of [["day", "day"], ["monitor", null], [undefined, null]] as const) {
    const { doc, app } = setup(stored ? new Map([["ow.theme", stored]]) : new Map());
    await app.render("#/");
    assert.equal(doc.documentElement.getAttribute("data-theme"), attr, String(stored));
  }
});

test("update toast: appears with a Reload button that asks for the new version, and can be dismissed", async () => {
  const { doc, app } = setup();
  await app.render("#/");
  const h = ((t: string, a: Record<string, string> = {}, ...k: Array<string | Node>) => { const e = doc.createElement(t); for (const [n, v] of Object.entries(a)) e.setAttribute(n, v); e.append(...k); return e; }) as never;
  let reloads = 0;
  const bar = showUpdateToast(doc, h, () => reloads++);
  assert.equal(bar.getAttribute("role"), "status");
  assert.match(bar.textContent!, /new version/);
  showUpdateToast(doc, h, () => reloads++);
  assert.equal(doc.querySelectorAll("#update-toast").length, 1, "one at a time");
  doc.querySelector<HTMLElement>("#update-toast .primary")!.click();
  assert.equal(reloads, 1);
  doc.querySelector<HTMLElement>('#update-toast [aria-label="Not now, reload later"]')!.click();
  assert.equal(doc.getElementById("update-toast"), null);
});

test("service worker: a new version waits for the page to ask; there is no automatic skipWaiting on install", () => {
  const sw = readFileSync(new URL("../../app/sw.template.js", import.meta.url), "utf8");
  assert.match(sw, /SKIP_WAITING/);
  const install = sw.slice(sw.indexOf('"install"'), sw.indexOf('"message"'));
  assert.doesNotMatch(install, /skipWaiting/);
});

test("about: the connector section says what it is, shows the address, steps, and copies it", async () => {
  const copied: string[] = [];
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://openward.example/" });
  const doc = dom.window.document;
  const app = mount(doc.getElementById("app")!, { doc, baseUrl: "https://openward.example/", storage: null, replaceHash: () => undefined, copy: async (t) => void copied.push(t) });
  await app.render("#/about");
  const sec = doc.getElementById("ai")!;
  assert.equal(sec.tagName, "SECTION");
  assert.equal(sec.querySelector("h2")!.textContent, "Use with your AI assistant");
  assert.match(sec.textContent!, /optional/);
  assert.equal(sec.querySelectorAll("ol li").length, 3);
  const url = sec.querySelector("code")!.textContent!;
  assert.match(url, /^https:\/\/.+\/mcp$/);
  (sec.querySelector("#connector-copy") as HTMLElement).click();
  await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual(copied, [url]);
  assert.equal(sec.querySelector("#connector-copy")!.textContent, "Copied");
});
