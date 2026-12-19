/**
 * The Wardo landing world: the 3D scene's geometry, when it is shown, and that every chapter works
 * without it (jsdom has no WebGL2, so the page renders its flat form here, as on a low-end phone).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { decodeRoute, CONNECTOR_URL } from "../app/src/model.js";
import { use3D, FIGURES, FEATURED, FLUIDS, CHIP_RHYTHMS, MOTION_KEY, HERO_EXAMPLE, type Device } from "../app/src/pages/world.js";
import { calculate } from "../src/calc.js";
import { readFileSync } from "node:fs";
import { allCss } from "./css-all.js";
import { STATIONS, STRIDE, ECG_POINTS, COLORS, buildWorld, cameraAt, heartParts, progressAt, resampleTrace, rng } from "../app/src/world/scene.js";
import { CALCULATORS, ANTIBIOTIC_GUIDE, ECG_CASES, NEURO_CASES, RHYTHMS, DISCLAIMER } from "../src/index.js";

function setup(store: Map<string, string> = new Map()) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://openward.example/" });
  const doc = dom.window.document;
  const copied: string[] = [];
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://openward.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => undefined,
    copy: async (t) => { copied.push(t); },
  });
  return { dom, doc, app, copied, store };
}

const good: Device = { reducedMotion: false, saveData: false, webgl2: true, cores: 8, memoryGb: 8, userOff: false };

test("world: 3D only where it will run smoothly and is wanted", () => {
  assert.equal(use3D(good), true);
  assert.equal(use3D({ ...good, reducedMotion: true }), false, "reduced motion");
  assert.equal(use3D({ ...good, saveData: true }), false, "data saver");
  assert.equal(use3D({ ...good, webgl2: false }), false, "no WebGL2");
  assert.equal(use3D({ ...good, cores: 2 }), false, "two cores");
  assert.equal(use3D({ ...good, memoryGb: 1 }), false, "1 GB memory");
  assert.equal(use3D({ ...good, userOff: true }), false, "user turned it off");
  assert.equal(use3D({ ...good, cores: 0, memoryGb: 0 }), true, "unknown hardware gets the world");
});

test("world: the figures on the page match the data", () => {
  assert.equal(FIGURES.calculators, CALCULATORS.length);
  assert.equal(FIGURES.rhythms, RHYTHMS.length);
  assert.equal(FIGURES.ecgStrips, ECG_CASES.length);
  assert.equal(FIGURES.neuroCases, NEURO_CASES.length);
  assert.equal(FIGURES.antibioticRows, ANTIBIOTIC_GUIDE.length);
  for (const id of [...FEATURED, ...FLUIDS]) assert.ok(CALCULATORS.some((c) => c.id === id), `${id} exists`);
  for (const r of CHIP_RHYTHMS) assert.ok(ECG_CASES.some((c) => c.params.rhythm === r), `a strip exists for ${r}`);
});

test("world: routes — a fresh visit opens the world, #/ stays the tools list", () => {
  assert.deepEqual(decodeRoute(""), { view: "home" }, "0.8.0: a fresh visit opens Home");
  assert.deepEqual(decodeRoute("#/world"), { view: "world" });
  assert.deepEqual(decodeRoute("#/"), { view: "home" });
});

test("world: scene is deterministic, finite, and ends with the ECG trace", () => {
  const flat = new Float32Array(ECG_POINTS);
  const a = buildWorld(1, CALCULATORS.length, flat), b = buildWorld(1, CALCULATORS.length, flat);
  assert.equal(a.count, b.count);
  assert.deepEqual(a.data, b.data);
  assert.equal(a.data.length, a.count * STRIDE);
  assert.ok(a.data.every(Number.isFinite), "no NaN or Infinity");
  assert.equal(a.ecgStart + ECG_POINTS, a.count, "ECG trace is the last block, so it can be replaced in place");
  assert.ok(a.count > 15000 && a.count < 80000, `point count ${a.count}`);
  const phone = buildWorld(0.5, CALCULATORS.length, flat);
  assert.ok(phone.count < a.count * 0.75, "phones draw fewer points");
  for (let i = 0; i < a.count; i++) {
    const kind = a.data[i * STRIDE + 8], alpha = a.data[i * STRIDE + 6];
    assert.ok(kind >= 0 && kind <= 6 && Number.isInteger(kind));
    assert.ok(alpha > 0 && alpha <= 1);
  }
  const r1 = rng(1), r2 = rng(1);
  assert.equal(r1(), r2());
});

test("world: camera starts at the hero and ends at the AI station; heart and trace helpers", () => {
  assert.deepEqual(cameraAt(0).eye.map((v) => +v.toFixed(6)), STATIONS[0].camera);
  assert.deepEqual(cameraAt(1).eye.map((v) => +v.toFixed(6)), STATIONS[STATIONS.length - 1].camera);
  assert.deepEqual(cameraAt(-1), cameraAt(0));
  // an anterior view: apex low and to the viewer's right (patient's left), great vessels above the ventricles
  const H = heartParts([0, 0, 0]);
  assert.ok(H.apex[0] > 0.5 && H.apex[1] < -1.5, "apex points down and to the patient's left");
  const aortaTop = Math.max(...H.aorta.map((p) => p[1]));
  assert.ok(aortaTop > 1.5 && H.svc[1][1] > 2, "great vessels rise above the heart");
  assert.ok(H.svc[0][0] < 0 && H.ra.c[0] < 0, "venae cavae and right atrium on the viewer's left");
  assert.ok(H.lv.inside(H.lv.at(0.5, 0, 0.5)) && !H.lv.inside(H.lv.at(0.5, 0, 1.2)), "ventricle inside test");
  const t = resampleTrace([0, 1]);
  assert.equal(t.length, ECG_POINTS);
  assert.equal(t[0], 0); assert.equal(t[ECG_POINTS - 1], 1);
  assert.ok(resampleTrace(null).every((v) => v === 0));
});

test("world: a clinical palette, with no pink or purple", () => {
  for (const [name, [r, g, b]] of Object.entries(COLORS)) {
    assert.ok(!(r > 0.8 && b > 0.5 && g < 0.6), `${name} is not pink`);
    assert.ok(!(b > 0.8 && r > 0.55 && g < 0.55), `${name} is not purple`);
  }
});

test("world: the camera rests on each chapter's scene while it is read, then moves on", () => {
  const vh = 1000, tops = [0, 1500, 3000, 4500];
  assert.equal(progressAt(tops, 0, vh), 0, "top of the page: first scene");
  assert.equal(progressAt(tops, 300, vh), 0, "still reading the first chapter");
  const mid = progressAt(tops, 1000, vh);
  assert.ok(mid > 0 && mid < 1 / 3, "flying between the first and second scenes");
  assert.equal(progressAt(tops, 1400, vh), 1 / 3, "second chapter at the top: second scene");
  assert.equal(progressAt(tops, 1700, vh), 1 / 3, "still reading the second chapter");
  assert.equal(progressAt(tops, 4400, vh), 1, "last chapter");
  assert.equal(progressAt(tops, 9000, vh), 1, "page end");
  let last = 0;
  for (let y = 0; y < 5000; y += 25) { const p = progressAt(tops, y, vh); assert.ok(p >= last - 1e-12, "never goes backwards"); last = p; }
  assert.equal(progressAt([0], 100, vh), 0);
});

test("world: flat page has every chapter, in station order, and each leads to a working tool", async () => {
  const { doc, app, copied } = setup();
  await app.render("#/world");
  assert.equal(doc.getElementById("app")!.getAttribute("data-view"), "world");
  const main = doc.getElementById("main")!;
  assert.ok(main.classList.contains("is-flat"), "jsdom has no WebGL2, so the flat page shows");
  assert.equal(main.querySelector("canvas"), null);
  assert.deepEqual([...main.querySelectorAll("[data-station]")].map((e) => e.getAttribute("data-station")), STATIONS.map((s) => s.id));
  assert.equal(doc.title, "Tour · Wardo");

  // hero search
  const box = doc.getElementById("w-search") as HTMLInputElement;
  box.value = "phenytoin"; box.dispatchEvent(new doc.defaultView!.Event("input"));
  const hits = [...doc.querySelectorAll("#w-results a")];
  assert.ok(hits.length > 0 && hits.every((a) => a.getAttribute("href")!.startsWith("#/c/")));
  box.value = "zzzz-nothing"; box.dispatchEvent(new doc.defaultView!.Event("input"));
  assert.match(doc.getElementById("w-results")!.textContent!, /No match/);

  // ECG chips draw a strip and point the button at that strip
  assert.ok(doc.querySelector("#w-strip svg polyline"), "sinus strip drawn on load");
  (doc.querySelector('[data-rhythm="vt"]') as HTMLButtonElement).click();
  const vt = ECG_CASES.find((c) => c.params.rhythm === "vt")!;
  assert.equal(doc.getElementById("w-ecg-open")!.getAttribute("href"), `#/ecg/${vt.id}`);
  assert.match(doc.getElementById("w-ecg-now")!.textContent!, new RegExp(`${vt.params.rate} bpm`));
  assert.equal(doc.querySelector('[data-rhythm="vt"]')!.getAttribute("aria-pressed"), "true");

  // every calculator link on the page is real
  for (const a of main.querySelectorAll("[data-calc-link]")) assert.ok(CALCULATORS.some((c) => c.id === a.getAttribute("data-calc-link")));

  // antibiotic search goes to the guide with the query
  (doc.getElementById("w-abx") as HTMLInputElement).value = "typhoid";
  (doc.getElementById("w-abx")!.closest("form") as HTMLFormElement).dispatchEvent(new doc.defaultView!.Event("submit", { cancelable: true }));
  assert.equal(doc.defaultView!.location.hash, "#/abx?q=typhoid");

  // connector copy
  assert.equal(doc.getElementById("w-connector")!.textContent, CONNECTOR_URL);
  (doc.getElementById("w-copy") as HTMLButtonElement).click();
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(copied, [CONNECTOR_URL]);

  // labels stay: disclaimer and the unreviewed answer
  assert.ok(main.textContent!.includes(DISCLAIMER));
  assert.match(main.textContent!, /marked unreviewed/);
  // this device cannot show 3D, so the switch is hidden rather than offered
  assert.equal((doc.getElementById("w-motion") as HTMLButtonElement).hidden, true);
  assert.equal(MOTION_KEY, "ow.motion");
});

test("world: header links to it, and leaving it for a tool works", async () => {
  const { doc, app } = setup();
  await app.render("#/");
  assert.ok(doc.querySelector('.top a[href="#/world"]'), "Explore link in the header");
  assert.equal(doc.title, "Wardo");
  await app.render("#/world");
  await app.render("#/c/curb65");
  assert.equal(doc.getElementById("app")!.getAttribute("data-view"), "calc");
  assert.ok(doc.getElementById("calc-form"));
});

test("world: the first-screen example is a real engine result matching the label (TNKase Table 1, 82 kg)", () => {
  const r = calculate(HERO_EXAMPLE.calc, HERO_EXAMPLE.input);
  assert.equal(r.outputs[HERO_EXAMPLE.output].value, 22.5);
  assert.equal(r.outputs[HERO_EXAMPLE.output].unit, "mg");
});

test("design: none of the template tells listed in DESIGN.md are in the stylesheet or landing page", () => {
  const css = allCss();
  for (const bad of ["999px", "text-shadow", ".eyebrow", ".tile", ".rise"]) assert.ok(!css.includes(bad), `styles.css contains ${bad}`);
  // Style A allows two things, each in one place: the page gradient (the --page token) and glass on the tab bar and round top buttons.
  assert.ok(!css.replace(/--(?:page|hi): linear-gradient\([^;]*;/g, "").includes("gradient("), "gradients only in the --page and --hi tokens");
  for (const chunk of css.split("}")) if (chunk.includes("backdrop-filter: blur") && !chunk.includes("backdrop-filter: none")) assert.ok(/\.tabs, \.top-search, \.menu-btn|\.mode-switch|\.tabs \{/.test(chunk), "glass only on the tab bar, the round top buttons and the mode switch");
  const page = readFileSync(new URL("../../app/src/pages/world.ts", import.meta.url), "utf8");
  assert.ok(!page.includes("eyebrow"), "no eyebrow labels above headings");
  assert.ok(!/class: "display" \}, "[^"]*", h\("br"\)/.test(page), "no two-line slogan headings");
});
