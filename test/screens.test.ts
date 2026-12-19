/**
 * Every screen size: phones, tablets, laptops and large monitors, portrait and landscape, touch, mouse and
 * keyboard. jsdom doesn't lay pages out, so these tests check the rules that decide the layout, the markup the
 * layout hangs on, the keyboard paths, and that the stylesheet carries a rule for each kind of screen.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allCss } from "./css-all.js";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { layoutFor, pixelRatio, CHAPTERS } from "../app/src/pages/world.js";
import { perspective } from "../app/src/world/engine.js";
import { STATIONS } from "../app/src/world/scene.js";

const root = new URL("../../", import.meta.url); // dist/test -> repo root
const read = (p: string) => readFileSync(new URL(p, root), "utf8");

function setup() {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://openward.example/" });
  const doc = dom.window.document;
  const store = new Map<string, string>();
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://openward.example/",
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    replaceHash: () => undefined,
    copy: async () => undefined,
  });
  return { dom, doc, app };
}

test("screens: wide layout only on landscape laptops and desktops", () => {
  assert.deepEqual(layoutFor(390, 844), { wide: false, shift: 0 }, "phone, portrait");
  assert.equal(layoutFor(844, 390).wide, false, "phone, landscape");
  assert.equal(layoutFor(820, 1180).wide, false, "tablet, portrait");
  assert.equal(layoutFor(1180, 820).wide, true, "tablet, landscape");
  assert.equal(layoutFor(1440, 900).wide, true, "laptop");
  assert.equal(layoutFor(1080, 1920).wide, false, "monitor turned upright");
  assert.ok(layoutFor(2560, 1440).shift > 0 && layoutFor(2560, 1440).shift <= 0.6);
});

test("screens: canvas detail stays within budget on every screen", () => {
  assert.equal(pixelRatio(3, 390, 844), 1.5, "phones capped at 1.5x");
  assert.equal(pixelRatio(2, 1440, 900), 1.75, "laptops capped at 1.75x");
  assert.equal(pixelRatio(1, 1440, 900), 1);
  for (const [w, h, d] of [[3840, 2160, 1], [2560, 1440, 2], [5120, 2880, 1], [1920, 1080, 2]]) {
    const r = pixelRatio(d, w, h);
    assert.ok(w * h * r * r <= 5_000_001 || r === 0.6, `${w}x${h}@${d} draws ${Math.round(w * h * r * r)} px`);
  }
  assert.equal(pixelRatio(NaN, 1440, 900), 1, "unknown ratio counts as 1");
});

test("screens: the lens shift moves the picture right without changing its size", () => {
  const plain = perspective(0.9, 1.6, 0.1, 200), shifted = perspective(0.9, 1.6, 0.1, 200, 0.42);
  // a point straight ahead lands at x = 0 normally and x = +0.42 with the shift
  const ndcX = (m: Float32Array, v: number[]) => {
    const cx = m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], cw = m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15];
    return cx / cw;
  };
  assert.equal(ndcX(plain, [0, 0, -10]), 0);
  assert.ok(Math.abs(ndcX(shifted, [0, 0, -10]) - 0.42) < 1e-6);
  assert.ok(Math.abs(ndcX(shifted, [1, 0, -10]) - ndcX(plain, [1, 0, -10]) - 0.42) < 1e-6, "same scale, moved");
});

test("screens: landing world has a chapter list for mouse and keyboard, one button per chapter", async () => {
  const { doc, app } = setup();
  await app.render("#/world");
  const rail = doc.querySelector("nav.w-rail")!;
  assert.ok(rail, "chapter list present");
  const ids = [...rail.querySelectorAll("button")].map((b) => b.getAttribute("data-go"));
  assert.deepEqual(ids, CHAPTERS.map(([id]) => id));
  assert.deepEqual(ids.slice(0, STATIONS.length), STATIONS.map((s) => s.id), "same order as the 3D stations");
  for (const id of ids) assert.ok(doc.getElementById(`w-${id}`), `chapter ${id} exists`);
  // pressing a chapter moves keyboard focus to its heading (jsdom can't scroll, the page copes)
  (rail.querySelector('[data-go="cases"]') as HTMLButtonElement).click();
  assert.equal(doc.activeElement, doc.querySelector("#w-cases h2"));
  // jsdom's default window is 1024 x 768, a landscape laptop
  assert.ok(doc.getElementById("main")!.classList.contains("is-wide"));
});

test("screens: '/' jumps to the search box, but not while typing", async () => {
  const { doc, app, dom } = setup();
  const press = (target: Element) => target.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "/", bubbles: true, cancelable: true }));
  await app.render("#/");
  press(doc.body);
  assert.equal(doc.activeElement, doc.getElementById("search"));
  await app.render("#/world");
  press(doc.body);
  assert.equal(doc.activeElement, doc.getElementById("w-search"));
  await app.render("#/c/curb65");
  const age = doc.querySelector("#calc-form input")!;
  (age as HTMLInputElement).focus();
  assert.equal(press(age), true, "a '/' typed into a field is left alone");
  assert.equal(doc.activeElement, age);
});

test("screens: calculator page groups inputs and result so laptops can show them side by side", async () => {
  const { doc, app } = setup();
  await app.render("#/c/curb65");
  const body = doc.querySelector("main.calc-page > .calc-body")!;
  assert.ok(body);
  assert.ok(body.querySelector(".calc-input #calc-form"));
  assert.equal(body.lastElementChild!.id, "out");
  await app.render("#/calcs");
  assert.ok(doc.querySelector("main.tools ul.calcs"));
});

test("screens: the stylesheet has a rule for each kind of screen and input", () => {
  const css = allCss();
  for (const q of ["(min-width: 720px)", "(min-width: 1024px)", "(min-width: 1600px)", "(max-height: 520px) and (orientation: landscape)", "(hover: hover) and (pointer: fine)", "print", "(prefers-reduced-motion: reduce)", "(prefers-color-scheme: dark)"]) {
    assert.ok(css.includes(`@media ${q}`), `@media ${q}`);
  }
  assert.match(css, /env\(safe-area-inset-left\)/, "clear of notches");
  assert.match(css, /100lvh/, "the 3D canvas doesn't jump as a phone's toolbar hides");
  assert.match(read("app/static/index.html"), /viewport-fit=cover/);
  assert.equal(JSON.parse(read("app/static/manifest.webmanifest")).orientation, "any", "the installed app can rotate");
});

test("screens: the website deploys as the openward Worker with static files only", () => {
  const cfg = read("wrangler.app.jsonc");
  assert.match(cfg, /"name": "openward"/);
  assert.match(cfg, /"directory": "\.\/app\/build"/);
  assert.doesNotMatch(cfg, /"main"/, "no server code on the website");
  assert.match(read("wrangler.jsonc"), /"name": "clinicalcalc-mcp"/, "the connector keeps its Worker and address");
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.scripts["app:deploy"], "npm run build && wrangler deploy --config wrangler.app.jsonc");
  assert.equal(pkg.scripts["app:pages-create"], undefined);
});
