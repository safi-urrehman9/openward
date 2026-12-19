/**
 * 0.8.0 app shell: the six bottom tabs, the side menu, Home's dashboard and search, the Fluids tab, and the
 * calculator page that answers as you tap (tap rows with point badges and a result bar).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allCss } from "./css-all.js";
import { JSDOM } from "jsdom";
import { mount, optionPoints } from "../app/src/ui.js";
import { decodeRoute } from "../app/src/model.js";
import { CALCULATORS, DISCLAIMER } from "../src/calc.js";
import { NEURO_CASES } from "../src/modules/clinical/cases/neuro.js";

function setup(store = new Map<string, string>()) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://openward.example/" });
  const doc = dom.window.document;
  const hashes: string[] = [];
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://openward.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: (h) => void hashes.push(h),
    copy: async () => undefined,
    clock: { now: () => Date.UTC(2026, 11, 15, 6, 30), tzOffsetMin: () => -330 },
  });
  return { dom, doc, app, store, hashes };
}
const fire = (el: Element, type: string) => el.dispatchEvent(new el.ownerDocument.defaultView!.Event(type, { bubbles: true }));

test("shell: routes for the six tabs; a fresh visit opens Home", () => {
  assert.deepEqual(decodeRoute(""), { view: "home" });
  assert.deepEqual(decodeRoute("#/"), { view: "home" });
  assert.deepEqual(decodeRoute("#/calcs"), { view: "calcs" });
  assert.deepEqual(decodeRoute("#/c/%E0%A4"), { view: "home" }); // broken % escape: Home, no URIError
  assert.deepEqual(decodeRoute("#/fluids"), { view: "fluids" });
  assert.deepEqual(decodeRoute("#/world"), { view: "world" });
});

test("shell: every screen has the top bar and the same three tabs (Ward, Search, Study), with the current one marked", async () => {
  const { doc, app } = setup();
  for (const [hash, active] of [["#/", "study"], ["#/calcs", "study"], ["#/c/gcs", "study"], ["#/fluids", "study"], ["#/abx", "study"], ["#/ecg", "study"], ["#/cases", "study"], ["#/about", "study"], ["#/study", "study"], ["#/emergency", "ward"]] as const) {
    await app.render(hash);
    const tabs = doc.querySelector("nav.tabs")!;
    assert.ok(tabs, `tab bar on ${hash}`);
    assert.deepEqual([...tabs.querySelectorAll(".tab")].map((a) => a.getAttribute("data-tab")), ["ward", "search", "study"]);
    assert.deepEqual([...tabs.querySelectorAll("a")].map((a) => a.getAttribute("href")), ["#/", "#/"]);
    const current = [...tabs.querySelectorAll('[aria-current="page"]')].map((a) => a.getAttribute("data-tab"));
    assert.deepEqual(current, [active], `current tab on ${hash}`);
    assert.equal(doc.querySelector(".top .brand")!.textContent, "Wardo");
    assert.ok(doc.querySelector(".top .tagline"));
  }
});

test("shell: the Ward and Study tabs switch Home between the two modes; Search opens the palette", async () => {
  const { doc, app } = setup();
  await app.render("#/");
  assert.equal(doc.querySelector(".top .tagline")!.textContent, "Daily practice");
  (doc.querySelector('.tabs [data-tab="ward"]') as HTMLElement).click();
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(doc.getElementById("ward-rail"));
  assert.equal(doc.querySelector(".top .tagline")!.textContent, "Ward round");
  assert.equal(doc.querySelector('.tabs [data-tab="ward"]')!.getAttribute("aria-current"), "page");
  (doc.querySelector('.tabs [data-tab="study"]') as HTMLElement).click();
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(doc.getElementById("study-hero"));
  (doc.querySelector('.tabs [data-tab="search"]') as HTMLElement).click();
  await new Promise((r) => setTimeout(r, 50));
  assert.ok(doc.getElementById("palette"));
});


test("shell: the menu opens and closes, holds Study, the tour and About, and keeps the light-screens choice on this device", async () => {
  const { doc, app, store } = setup();
  await app.render("#/");
  const btn = doc.querySelector(".menu-btn") as HTMLButtonElement;
  const menu = doc.getElementById("menu")!;
  assert.equal(menu.hidden, true);
  btn.click();
  assert.equal(menu.hidden, false);
  assert.equal(btn.getAttribute("aria-expanded"), "true");
  for (const href of ["#/study", "#/world", "#/about"]) assert.ok(menu.querySelector(`a[href="${href}"]`), href);
  (menu.querySelector('a[href="#/study"]') as HTMLAnchorElement).click();
  assert.equal(menu.hidden, true, "following a link closes the menu");

  const opt = (look: string) => doc.querySelector<HTMLButtonElement>(`#menu .theme-opt[data-look="${look}"]`)!;
  assert.equal(doc.documentElement.getAttribute("data-theme"), null, "Auto (device setting) by default");
  assert.equal(opt("auto").getAttribute("aria-pressed"), "true");
  opt("day").click();
  assert.equal(doc.documentElement.getAttribute("data-theme"), "day");
  assert.equal(store.get("ow.theme"), "day");
  assert.equal(opt("day").getAttribute("aria-pressed"), "true");
  assert.equal(opt("auto").getAttribute("aria-pressed"), "false");
  opt("night").click();
  assert.equal(doc.documentElement.getAttribute("data-theme"), "night");
  assert.equal(store.get("ow.theme"), "night");
  opt("auto").click();
  assert.equal(doc.documentElement.getAttribute("data-theme"), null);
  assert.equal(store.get("ow.theme"), "auto");
});

test("home: greeting card, today's practice, quick calculators and the disclaimer", async () => {
  const { doc, app } = setup();
  await app.render("");
  assert.equal(doc.title, "Wardo");
  const main = doc.querySelector("main.home")!;
  assert.ok(main.querySelector(".today .trace"));
  assert.match(main.querySelector(".today .greet")!.textContent!, /^Good (morning|afternoon|evening)$/);
  assert.match(main.querySelector(".today .stats")!.textContent!, /day streak0answered0accuracy–due today0/);
  const cards = [...main.querySelectorAll(".practice-card")];
  assert.deepEqual(cards.map((c) => c.getAttribute("data-area")), ["cases", "ecg", "abx", "abx", "abx", "review"]);
  assert.match(cards[0].getAttribute("href")!, /^#\/cases\/[a-z0-9-]+$/);
  assert.ok(NEURO_CASES.some((c) => cards[0].getAttribute("href") === `#/cases/${c.id}`));
  assert.match(cards[1].textContent!, /Strip \d+/, "the rhythm card does not name the rhythm");
  for (const a of main.querySelectorAll(".chips a")) {
    const href = a.getAttribute("href")!;
    assert.ok(href === "#/calcs" || CALCULATORS.some((c) => href === `#/c/${c.id}`), href);
  }
  assert.ok(main.textContent!.includes(DISCLAIMER));
});

test("home: the same day gives the same practice cards; the next day changes them", async () => {
  const at = (ms: number) => {
    const dom = new JSDOM(`<!doctype html><div id="app"></div>`, { url: "https://openward.example/" });
    const app = mount(dom.window.document.getElementById("app")!, { doc: dom.window.document, baseUrl: "", storage: null, replaceHash: () => undefined, copy: async () => undefined, clock: { now: () => ms, tzOffsetMin: () => -330 } });
    return app.render("#/").then(() => [...dom.window.document.querySelectorAll(".practice-card")].map((a) => a.getAttribute("href")).join(" "));
  };
  const day = Date.UTC(2026, 11, 15, 3);
  assert.equal(await at(day), await at(day + 6 * 3600e3));
  assert.notEqual(await at(day), await at(day + 24 * 3600e3));
});

test("home: search covers calculators, the antibiotic guide and cases", async () => {
  const { doc, app } = setup();
  await app.render("#/");
  const box = doc.getElementById("search") as HTMLInputElement;
  box.value = "meningitis"; fire(box, "input");
  const list = doc.getElementById("home-list")!;
  assert.match(list.textContent!, /antibiotic regimen/);
  assert.ok([...list.querySelectorAll('a[href^="#/abx?q="]')].length > 0);
  box.value = ""; fire(box, "input");
  assert.ok(list.querySelector(".practice-card"), "clearing the box brings the dashboard back");
});

test("fluids: the tab lists the fluid tools and the sodium content table from the sodium correction calculator", async () => {
  const { doc, app } = setup();
  await app.render("#/fluids");
  const main = doc.querySelector("main.fluids-page")!;
  const ids = [...main.querySelectorAll("[data-calc-link]")].map((a) => a.getAttribute("data-calc-link"));
  for (const id of ["maintenance-fluids", "burns-fluids", "sodium-correction", "free-water-deficit", "potassium-infusion"]) assert.ok(ids.includes(id), id);
  const opts = CALCULATORS.find((c) => c.id === "sodium-correction")!.inputs.find((f) => f.name === "infusate")!.options!;
  assert.equal(main.querySelectorAll(".fluid-table tbody tr").length, opts.length);
  assert.ok(main.querySelector(".review"), "unreviewed label");
  assert.ok(main.textContent!.includes(DISCLAIMER));
});

test("calc page: score options become tap rows with a points badge; age ranges are left alone", () => {
  assert.deepEqual(optionPoints("4 Spontaneous"), { points: "4", text: "Spontaneous" });
  assert.deepEqual(optionPoints("NT Not testable"), { points: "NT", text: "Not testable" });
  assert.deepEqual(optionPoints("-1 Over 44 years"), { points: "-1", text: "Over 44 years" });
  assert.equal(optionPoints("1 to 4 years"), null);
  assert.equal(optionPoints("0.9% sodium chloride (154)"), null);
  assert.equal(optionPoints("mg/dL urea"), null);
});

test("calc page: no Calculate button; the result bar counts what is left, then shows the result as you tap", async () => {
  const { doc, app, hashes } = setup();
  await app.render("#/c/gcs");
  assert.equal(doc.querySelector('#calc-form button[type="submit"]'), null);
  const bar = doc.getElementById("calc-bar")!;
  const rows = doc.querySelectorAll('input[name="eye"]');
  assert.equal(rows.length, 5);
  assert.equal(doc.querySelector('input[name="eye"][value="4 Spontaneous"]')!.closest("label")!.querySelector(".pts")!.textContent, "4");
  assert.equal(bar.querySelector(".bar-text")!.textContent, "Answer 3 more items", "eye, verbal and motor; pupils are optional");
  const tap = (name: string, value: string) => { const r = doc.querySelector(`input[name="${name}"][value="${value}"]`) as HTMLInputElement; r.checked = true; fire(r, "input"); fire(r, "change"); };
  tap("eye", "3 To sound");
  assert.equal(bar.querySelector(".bar-text")!.textContent, "Answer 2 more items");
  assert.equal(doc.getElementById("form-errors"), null, "unanswered items are counted, not flagged");
  assert.equal(doc.getElementById("result"), null);
  tap("verbal", "4 Confused"); tap("motor", "5 Localising");
  assert.ok(doc.getElementById("result"), "result appears without pressing anything");
  assert.ok(bar.classList.contains("ready"));
  assert.equal((bar.querySelector(".bar-btn") as HTMLButtonElement).hidden, false);
  assert.match(hashes.at(-1)!, /^#\/c\/gcs\?/);
});

test("calc page: a number being typed is flagged only once the field is left", async () => {
  const { doc, app } = setup();
  await app.render("#/c/tenecteplase-stroke");
  const w = doc.querySelector('input[name="weightKg"]') as HTMLInputElement;
  w.value = "8x"; fire(w, "input");
  assert.equal(doc.getElementById("form-errors"), null);
  fire(w, "change");
  assert.ok(doc.getElementById("form-errors"));
  assert.equal(w.getAttribute("aria-invalid"), "true");
  w.value = "82"; fire(w, "input");
  assert.ok(doc.getElementById("result"));
  assert.match(doc.getElementById("calc-bar")!.textContent!, /22\.5 mg/);
});

test("design: 1.1 Lavender (style A) tokens are in the stylesheet, with a Night alternative that follows the device", () => {
  const css = allCss();
  assert.match(css, /--bg: #F1EDFA/);
  assert.match(css, /--accent: #0B0E14/);
  assert.match(css, /--page: linear-gradient\(165deg, #DCD3FF 0%, #E9F4DC 48%, #FFE3D0 100%\)/);
  assert.match(css, /\[data-theme="night"\]/);
  assert.match(css, /prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme\]\)/, "Night follows the device when the user has not chosen");
  assert.match(css, /--font-head: system-ui/);
  assert.match(css, /\.tabs/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
});

test("design: every text/background pair in Day and Night meets WCAG AA", () => {
  const css = allCss();
  const lum = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const block = (start: string) => { const i = css.indexOf(start); const j = css.indexOf("}", i); return css.slice(i, j); };
  for (const [name, start] of [["day", ":root {"], ["night", ':root[data-theme="night"] {']] as const) {
    const t = block(start);
    const v = (k: string) => new RegExp(`--${k}: (#[0-9A-Fa-f]{6})`).exec(t)![1];
    for (const [fg, bg, min] of [["fg", "bg", 4.5], ["fg", "surface", 4.5], ["muted", "bg", 4.5], ["muted", "surface", 4.5], ["muted", "chip", 4.5], ["accent", "bg", 4.5], ["accent", "surface", 4.5], ["accent", "accent-soft", 4.5],
      ["accent-fg", "accent", 4.5], ["danger-line", "danger-bg", 4.5], ["caution-line", "caution-bg", 4.5], ["info-line", "info-bg", 4.5], ["emerg-fg", "emerg-bg", 4.5], ["stat", "surface", 4.5], ["c-abx", "surface", 4.5], ["c-fluids", "surface", 4.5], ["c-calcs", "surface", 4.5], ["c-review", "surface", 4.5],
      ["ctl", "bg", 3], ["ctl", "surface", 3]] as const)
      assert.ok(ratio(v(fg), v(bg)) >= min, `${name}: --${fg} on --${bg} is ${ratio(v(fg), v(bg)).toFixed(2)}`);
  }
});

test("regimen card title drops the bracketed qualifier", async () => {
  const { shortCondition } = await import("../app/src/pages/home.js");
  assert.equal(shortCondition("Primary lung abscess* (In patients with previously healthy lungs)"), "Primary lung abscess");
  assert.equal(shortCondition("Cellulitis"), "Cellulitis");
});

test("design: index.html links styles.css then every css/ file, and each one exists", async () => {
  const { linkedCss } = await import("./css-all.js");
  const { readdirSync } = await import("node:fs");
  const links = linkedCss();
  assert.equal(links[0], "styles.css");
  const files = readdirSync(new URL("../../app/static/css/", import.meta.url)).filter((f) => f.endsWith(".css")).map((f) => `css/${f}`).sort();
  assert.deepEqual([...links.slice(1)].sort(), files);
});

test("design: text and the accent stay readable on every stop of the page gradient, Day and Night", () => {
  const css = allCss();
  const lum = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const block = (start: string) => { const i = css.indexOf(start); return css.slice(i, css.indexOf("}", i)); };
  for (const [name, start] of [["day", ":root {"], ["night", ':root[data-theme="night"] {']] as const) {
    const t = block(start);
    const v = (k: string) => new RegExp(`--${k}: (#[0-9A-Fa-f]{6})`).exec(t)![1];
    const stops = [...(/--page: linear-gradient\(([^)]*)\)/.exec(t)![1].matchAll(/#[0-9A-Fa-f]{6}/g))].map((m) => m[0]);
    assert.equal(stops.length, 3, name);
    for (const stop of stops) for (const k of ["fg", "muted", "accent"]) assert.ok(ratio(v(k), stop) >= 4.5, `${name}: --${k} on gradient stop ${stop} is ${ratio(v(k), stop).toFixed(2)}`);
  }
});
