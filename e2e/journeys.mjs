// End-to-end journeys for the built app, in real Chromium.
//   npm run build && node e2e/journeys.mjs        (or: npm run e2e)
// Runs every journey at 390x844 and 1280x800, in Night and Day. Exit code is non-zero on any failure.
// Screenshots go to /tmp/e2e. Set E2E_ONLY=palette,calcs to run a subset, E2E_FINAL=dir to also save the final shots.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(resolve(process.execPath, "../../lib/node_modules/playwright"))); }
const { CALCULATORS } = await import(pathToFileURL(resolve("dist/src/calc.js")).href);
const { DRUGS } = await import(pathToFileURL(resolve("dist/src/modules/clinical/drugs/data.js")).href);
const { VECTORS } = await import(pathToFileURL(resolve("dist/test/vectors.js")).href);
const AXE = ["node_modules/axe-core/axe.min.js"].find((p) => existsSync(p));

const PORT = Number(process.env.E2E_PORT ?? 4173);
const BASE = `http://localhost:${PORT}/`; // the service worker registers on localhost or https only
const OUT = "/tmp/e2e";
mkdirSync(OUT, { recursive: true });
const only = process.env.E2E_ONLY?.split(",");

const server = spawn("node", ["scripts/serve-app.mjs"], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));

const VIEWPORTS = [{ name: "m390", width: 390, height: 844 }, { name: "d1280", width: 1280, height: 800 }];
const THEMES = ["night", "day"];
const results = []; // { journey, combo, ok, notes[] }
const browser = await chromium.launch();

const ROUTES = ["/", "/cases", "/cases/tia", "/ecg", "/ecg/normal-sinus", "/ecg/custom", "/abx", "/drugs", "/drugs/vancomycin", "/drugs/compare", "/drugs/quiz",
  "/fluids", "/calcs", "/c/gcs", "/c/nihss", "/c/cockcroft-gault", "/study", "/about", "/world"];

async function newCtx(vp, theme, { tour = false, offline = false } = {}) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, serviceWorkers: offline ? "allow" : "block", reducedMotion: "reduce" });
  await context.addInitScript(([t, tourOn]) => {
    try {
      if (sessionStorage.getItem("e2e-init")) return;
      sessionStorage.setItem("e2e-init", "1");
      localStorage.setItem("ow.theme", t);
      if (!tourOn) localStorage.setItem("ow.tour", "done");
    } catch { /* about:blank and worker pages have no storage */ }
  }, [theme, tour]);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const problems = [];
  const IGNORE = /WebGL|GPU stall|GL Driver/i;
  page.on("console", (m) => { if (m.type() === "error" && !IGNORE.test(m.text())) problems.push(`console: ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => problems.push(`pageerror: ${String(e).slice(0, 200)}`));
  page.on("requestfailed", (r) => { if (!r.failure()?.errorText.includes("ABORTED") && !(offline && r.failure())) problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`); });
  page.on("response", (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });
  return { context, page, problems };
}

const go = async (page, hash) => { await page.goto(`${BASE}#${hash}`); await page.waitForSelector("#main", { timeout: 8000 }); await page.waitForTimeout(60); };
const nav = async (page, hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(120); await page.waitForSelector("#main"); };
const fails = (list, msg) => list.push(msg);

/** Defines a journey: fn({ page, vp, theme, shot, fail, ctx }) records problems with fail(); thrown errors fail the journey. */
async function journey(name, fn, opts = {}) {
  if (only && !only.includes(name)) return;
  const combos = opts.once ? [[VIEWPORTS[0], "night"]] : opts.diag ? [[VIEWPORTS[0], "night"], [VIEWPORTS[1], "day"]] : VIEWPORTS.flatMap((vp) => THEMES.map((t) => [vp, t]));
  for (const [vp, theme] of combos) {
    const notes = [];
    const c = await newCtx(vp, theme, opts);
    const label = `${vp.name}-${theme}`;
    const shot = (n) => c.page.screenshot({ path: `${OUT}/${label}-${name}-${n}.png`, fullPage: false }).catch(() => {});
    const t0 = Date.now();
    try { await fn({ page: c.page, context: c.context, vp, theme, shot, fail: (m) => notes.push(m) }); }
    catch (e) { notes.push(`threw: ${String(e.message ?? e).split("\n")[0].slice(0, 300)}`); await shot("error"); }
    if (!opts.allowProblems) for (const p of [...new Set(c.problems)].slice(0, 6)) notes.push(p);
    await c.context.close();
    results.push({ journey: name, combo: label, ok: !notes.length, notes });
    console.log(`${notes.length ? "FAIL" : "ok  "} ${name} ${label} (${((Date.now() - t0) / 1000).toFixed(1)}s)${notes.length ? "\n      " + notes.join("\n      ") : ""}`);
  }
}

/** Picks a radio by clicking its label row, as a finger would. */
const pickRadio = (page, name, value) => page.locator("label.opt").filter({ has: page.locator(`input[name="${name}"]`) }).nth(value).click();

/** Answers a calculator page with its first test vector, by typing and tapping like a person. */
async function answerLikeAPerson(page, spec) {
  const vec = VECTORS.find((v) => v.calc === spec.id);
  for (const f of spec.inputs) {
    const v = vec.input[f.name];
    if (v === undefined) continue;
    if (f.type === "number") await page.fill(`#f-${f.name}`, String(v));
    else if (f.type === "enum") await pickRadio(page, f.name, (f.options ?? []).indexOf(v) + (f.optional ? 1 : 0));
    else if (v) await page.locator("label.row", { has: page.locator(`input[name="${f.name}"]`) }).click();
  }
}
const visible = (page, sel) => page.locator(sel).first().isVisible();
const text = (page, sel) => page.locator(sel).first().innerText();

// ---------------------------------------------------------------- first visit tour
await journey("tour", async ({ page, vp, shot, fail }) => {
  await go(page, "/");
  await page.waitForSelector("#tour", { timeout: 5000 });
  await shot("step1");
  const box = await page.locator("#tour").boundingBox();
  if (!box || box.x < 0 || box.x + box.width > vp.width + 1 || box.y < 0 || box.y + box.height > vp.height + 1) fail(`tour card outside viewport ${JSON.stringify(box)}`);
  const n = await text(page, ".tour-count");
  if (!/^1 of 4$/.test(n)) fail(`tour count "${n}"`);
  for (let i = 0; i < 3; i++) await page.click(".tour-next");
  if ((await text(page, ".tour-next")) !== "Done") fail("last step button is not Done");
  await page.click(".tour-next");
  if (await visible(page, "#tour")) fail("tour still open after Done");
  await page.reload(); await page.waitForSelector("#main"); await page.waitForTimeout(500);
  if (await page.locator("#tour").count()) fail("tour came back after finishing");
  // skip path in a fresh storage
  await page.evaluate(() => localStorage.clear()); await page.evaluate(() => sessionStorage.removeItem("e2e-init"));
  await page.evaluate(() => { localStorage.removeItem("ow.tour"); });
  await page.reload(); await page.waitForSelector("#tour", { timeout: 5000 });
  await page.click(".tour-skip");
  if (await page.locator("#tour").count()) fail("tour open after Skip");
  await page.reload(); await page.waitForTimeout(500);
  if (await page.locator("#tour").count()) fail("tour came back after skip");
  if (!(await page.evaluate(() => localStorage.getItem("ow.tour")))) fail("ow.tour flag not stored");
}, { tour: true });

// ---------------------------------------------------------------- search palette
await journey("palette", async ({ page, vp, shot, fail }) => {
  await go(page, "/calcs");
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("/");
  if (!(await page.locator("#search").evaluate((e) => e === document.activeElement))) fail("'/' on Calculators did not focus its own filter");
  await go(page, "/fluids");
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("/");
  await page.waitForSelector("#palette", { timeout: 3000 }).catch(() => fail("'/' did not open the palette"));
  if (await page.locator("#palette").count()) {
    if (!(await page.locator("#palette-input").evaluate((e) => e === document.activeElement))) fail("palette input not focused");
    await shot("empty");
    await page.keyboard.type("vancomycin");
    await page.waitForTimeout(120);
    const groups = await page.locator(".palette-group").allTextContents();
    if (!groups.includes("Drugs")) fail(`vancomycin: no Drugs group (${groups})`);
    await shot("vancomycin");
    await page.keyboard.press("Escape");
    if (await page.locator("#palette").count()) fail("Escape did not close palette");
  }
  await page.keyboard.press("Control+k");
  await page.waitForSelector("#palette", { timeout: 3000 }).catch(() => fail("Ctrl+K did not open palette"));
  await page.keyboard.type("GCS");
  await page.waitForTimeout(120);
  const first = await page.locator(".palette-opt").first().getAttribute("href");
  if (!/#\/c\/gcs/.test(first ?? "")) fail(`GCS first result is ${first}`);
  await page.keyboard.press("Enter");
  await page.waitForSelector("[data-calc='gcs']", { timeout: 3000 }).catch(() => fail("Enter on GCS did not open the calculator"));
  if (await page.locator("#palette").count()) fail("palette left open after Enter");
  // from a drug page, mouse click on the top-bar / rail button, open a result by click
  await go(page, "/drugs/vancomycin");
  await page.click(vp.width >= 1024 ? ".rail-search" : '.tabs [data-tab="search"]');
  await page.waitForSelector("#palette");
  await page.keyboard.type("meropenem");
  await page.waitForTimeout(100);
  await page.locator(".palette-opt", { hasText: /Meropenem/ }).first().click();
  await page.waitForFunction(() => location.hash.includes("meropenem"));
  // other groups
  for (const [q, group] of [["status epilepticus", "Cases"], ["pyelonephritis", "Regimens"], ["fibrillation", "Rhythms"], ["nihss", "Calculators"]]) {
    await page.keyboard.press("Control+k"); await page.waitForSelector("#palette");
    await page.keyboard.type(q); await page.waitForTimeout(100);
    const g = await page.locator(".palette-group").allTextContents();
    if (!g.includes(group)) fail(`"${q}": no ${group} group (${g})`);
    await page.keyboard.press("Escape");
  }
  await page.keyboard.press("Control+k"); await page.waitForSelector("#palette");
  await page.keyboard.type("zzzzqqq"); await page.waitForTimeout(100);
  if (!(await visible(page, ".palette-empty"))) fail("no empty-state for a miss");
  await page.keyboard.press("Escape");
});

// ---------------------------------------------------------------- tabs, rail vs bottom tabs
await journey("tabs", async ({ page, vp, shot, fail }) => {
  await go(page, "/");
  const tabs = vp.width >= 1024 ? [["Home", "#/"], ["Cases", "#/cases"], ["ECG", "#/ecg"], ["Antibiotics", "#/abx"], ["Fluids", "#/fluids"], ["Calculators", "#/calcs"]] : [["Ward", "#/"], ["Study", "#/"]];
  const sel = vp.width >= 1024 ? ".rail-tab" : ".tabs .tab";
  for (const [label, href] of tabs) {
    await page.locator(sel, { hasText: new RegExp(`^${label}$`) }).first().click();
    await page.locator(`${sel}[aria-current="page"]`, { hasText: new RegExp(`^${label}$`) }).waitFor({ timeout: 4000 }).catch(() => fail(`${label}: aria-current not set`));
    await page.waitForSelector("#main h1");
    await shot(label.toLowerCase());
  }
  // menu (on phones the menu button is on every screen except Home)
  if (vp.width < 1024) await go(page, "/fluids");
  const menuBtn = page.locator(vp.width >= 1024 ? ".rail-menu" : ".menu-btn");
  await menuBtn.click();
  if ((await menuBtn.getAttribute("aria-expanded")) !== "true") fail("menu not expanded");
  const links = await page.locator(vp.width >= 1024 ? "#rail-more a" : "#menu a").allInnerTexts();
  for (const w of ["Study and review", "Take the tour", "About"]) if (!links.some((l) => l.includes(w))) fail(`menu missing ${w}`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(50);
  if ((await menuBtn.getAttribute("aria-expanded")) !== "false") fail("Escape did not close menu");
  for (const h of ["/study", "/world", "/about"]) { await go(page, h); if (!(await visible(page, "#main h1, #main canvas"))) fail(`menu route ${h} empty`); }
});

await journey("rail-breakpoint", async ({ browser: _b, page, fail }) => {
  for (const [w, rail] of [[1024, true], [1280, true], [1023, false], [768, false], [390, false]]) {
    await page.setViewportSize({ width: w, height: 800 });
    await go(page, "/");
    const r = await page.locator(".rail").isVisible(), t = await page.locator(".tabs").isVisible(), top = await page.locator("header.top").isVisible();
    if (r !== rail || t === rail || top === rail) fail(`${w}px: rail=${r} tabs=${t} topbar=${top}`);
    if (rail) {
      const x = await page.locator("#main").boundingBox();
      if (x && x.width > 1121) fail(`${w}px: content column ${x.width}px`);
      const labels = await page.locator(".rail-tab").allInnerTexts();
      if (labels.length !== 6) fail(`${w}px: ${labels.length} rail tabs`);
    }
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (sw > 0) fail(`${w}px: horizontal overflow ${sw}`);
  }
}, { once: true });

// ---------------------------------------------------------------- all 57 calculators
await journey("calculators", async ({ page, shot, fail }) => {
  await go(page, "/calcs");
  const cards = await page.locator("#calcs-list a[data-calc-link]").count();
  if (cards !== CALCULATORS.length) fail(`list shows ${cards} of ${CALCULATORS.length}`);
  for (const spec of CALCULATORS) {
    if (process.env.E2E_DEBUG) console.log("  calc", spec.id);
    if (spec.id === CALCULATORS[0].id) { await go(page, `/calcs`); await page.locator(`a[data-calc-link="${spec.id}"]`).first().click(); }
    else await nav(page, `#/c/${spec.id}`);
    await page.waitForSelector(`[data-calc="${spec.id}"]`, { timeout: 4000 });
    // Answer through the DOM in one step with the calculator's own first test vector (real taps and typing are
    // exercised by the GCS, share-link and case journeys).
    const vec = VECTORS.find((v) => v.calc === spec.id);
    if (!vec) { fail(`${spec.id}: no test vector to answer with`); continue; }
    const plan = spec.inputs.map((f) => {
      const v = vec.input[f.name];
      if (v === undefined) return null;
      if (f.type === "number") return { name: f.name, kind: "number", value: String(v) };
      if (f.type === "enum") return { name: f.name, kind: "enum", index: (f.options ?? []).indexOf(v) + (f.optional ? 1 : 0) };
      return v ? { name: f.name, kind: "bool" } : null;
    }).filter(Boolean);
    await page.evaluate((plan) => {
      for (const p of plan) {
        if (p.kind === "number") { const el = document.querySelector(`#calc-form input[name="${p.name}"]`); el.value = p.value; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }
        else if (p.kind === "bool") document.querySelector(`#calc-form input[name="${p.name}"]`).click();
        else (document.querySelectorAll(`#calc-form input[name="${p.name}"]`)[p.index]).click();
      }
    }, plan);
    const got = await page.locator("#result .val").first().waitFor({ timeout: 2000 }).then(() => true).catch(() => false);
    if (!got) { fail(`${spec.id}: no result after answering (${await text(page, "#calc-bar .bar-text").catch(() => "?")}; ${(await page.locator("#form-errors").innerText().catch(() => "")).slice(0, 120)})`); continue; }
    const bar = await text(page, ".bar-text");
    if (!bar || /Answer \d+ more/.test(bar)) fail(`${spec.id}: result bar says "${bar}"`);
    if (!(await visible(page, "[data-review-status]"))) fail(`${spec.id}: review status chip missing`);
    if (spec.id === "gcs") await shot("gcs-result");
  }
}, { diag: true });

await journey("calc-favourite-and-share", async ({ page, shot, fail }) => {
  await go(page, "/c/gcs");
  await page.click("button.fav");
  if ((await page.locator("button.fav").getAttribute("aria-pressed")) !== "true") fail("favourite not pressed");
  await go(page, "/calcs");
  if (!(await visible(page, "[data-group='favourites'] + ul a[data-calc-link='gcs']"))) fail("gcs not pinned under Favourites on Calculators");
  await go(page, "/");
  if (!(await page.locator("#main a[href='#/c/gcs']").count())) fail("favourite not shown on Home");
  await page.reload(); await page.waitForSelector("#main");
  if (!(await page.locator("#main a[href='#/c/gcs']").count())) fail("favourite lost on reload");
  // chips and filter
  await go(page, "/calcs");
  await page.click("[data-chip='stroke']");
  const n = await page.locator("#calcs-list a[data-calc-link]").count();
  if (n < 1 || n >= CALCULATORS.length) fail(`stroke chip shows ${n}`);
  await page.fill("#search", "phenytoin"); await page.waitForTimeout(100);
  await shot("filter");
  // share link keeps inputs
  await go(page, "/c/cockcroft-gault");
  const spec = CALCULATORS.find((c) => c.id === "cockcroft-gault");
  await answerLikeAPerson(page, spec);
  await page.locator("#result .val").first().waitFor();
  const before = await page.locator("#result .val").allInnerTexts();
  const hash = await page.evaluate(() => location.hash);
  if (!/\?/.test(hash)) fail(`share hash has no inputs: ${hash}`);
  await page.reload(); await page.waitForSelector("#main");
  await page.locator("#result .val").first().waitFor({ timeout: 3000 }).catch(() => fail("share link reload: no result"));
  const after = await page.locator("#result .val").allInnerTexts();
  if (JSON.stringify(before) !== JSON.stringify(after)) fail(`share reload changed result ${before} -> ${after}`);
  const kept = await page.locator("#calc-form input[type=text]").evaluateAll((els) => els.map((e) => e.value));
  if (kept.some((v) => v === "")) fail(`share reload dropped inputs ${kept}`);
  // buttons
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await page.click("[data-action='copy-link']");
  await page.waitForTimeout(100);
  const st = await text(page, ".copy-status");
  if (!/copied|^$/.test(st) && !(await page.locator(".copy-status textarea").count())) fail(`copy status "${st}"`);
  await page.click("summary:has-text('Constants and sources')").catch(() => {});
});

// ---------------------------------------------------------------- fluids
await journey("fluids", async ({ page, shot, fail }) => {
  await go(page, "/fluids");
  const links = await page.locator("a[data-calc-link]").count();
  if (links < 5) fail(`fluids lists ${links} tools`);
  if (!(await page.locator("table").count())) fail("no infusate table");
  await shot("fluids");
  await page.locator("a[data-calc-link='maintenance-fluids']").click();
  await page.waitForSelector("[data-calc='maintenance-fluids']");
  const spec = CALCULATORS.find((c) => c.id === "maintenance-fluids");
  await answerLikeAPerson(page, spec);
  await page.locator("#result .val").first().waitFor({ timeout: 2000 }).catch(() => fail("maintenance fluids: no result"));
  await go(page, "/fluids");
  if ((await page.locator("[aria-current='page']").allInnerTexts()).every((t) => !/Fluids/.test(t))) fail("Fluids tab not current");
});

// ---------------------------------------------------------------- antibiotics
await journey("antibiotics", async ({ page, shot, fail }) => {
  await go(page, "/drugs");
  const segs = await page.locator("#abx-seg a").allInnerTexts();
  if (segs.join() !== "Drugs,Regimens,Compare,Quiz") fail(`segments ${segs}`);
  for (const [label, hash] of [["Drugs", "#/drugs"], ["Regimens", "#/abx"], ["Compare", "#/drugs/compare"], ["Quiz", "#/drugs/quiz"]]) {
    await page.locator("#abx-seg a", { hasText: new RegExp(`^${label}$`) }).click();
    await page.waitForFunction((h) => location.hash.startsWith(h), hash);
    await page.waitForSelector("#abx-seg");
    await page.locator("#abx-seg [aria-current='page']", { hasText: new RegExp(`^${label}$`) }).waitFor({ timeout: 3000 }).catch(() => fail(`${label}: aria-current wrong`));
    if (!(await page.locator("[aria-current='page']", { hasText: "Antibiotics" }).count())) fail(`${label}: Antibiotics tab not current`);
  }
  // regimens search
  await go(page, "/abx");
  const all = await page.locator(".abx-row").count();
  await page.fill("#abx-search", "pyelonephritis"); await page.waitForTimeout(150);
  const some = await page.locator(".abx-row").count();
  if (!(some > 0 && some < all)) fail(`regimen search ${some}/${all}`);
  await page.locator(".abx-row summary").first().click();
  if (!(await page.locator(".abx-row[open] .drug").count())) fail("regimen row did not open with drugs");
  await shot("regimens");
  // compare three
  await go(page, "/drugs/compare");
  const sels = page.locator(".compare-pick select");
  await sels.nth(0).selectOption("vancomycin"); await sels.nth(1).selectOption("meropenem"); await sels.nth(2).selectOption("ceftriaxone");
  await page.waitForTimeout(150);
  const body = await page.locator("#main").innerText();
  for (const w of ["Vancomycin", "Meropenem", "Ceftriaxone"]) if (!body.includes(w)) fail(`compare missing ${w}`);
  if (!/compare/.test(await page.evaluate(() => location.hash))) fail("compare lost its route");
  await shot("compare");
  // quiz
  await go(page, "/drugs/quiz");
  await page.locator(".quiz-q").first().locator(".quiz-opt").first().click();
  await page.waitForTimeout(100);
  const res = await text(page, ".quiz-result");
  if (!res.trim()) fail("quiz answer gave no feedback");
  if ((await page.locator(".quiz-q").first().locator(".quiz-opt:not([disabled])").count()) === 4) fail("quiz options not locked after answering");
  await shot("quiz");
});

await journey("drug-pages", async ({ page, shot, fail }) => {
  await go(page, "/drugs");
  const n = await page.locator("a[data-drug-link]").count();
  if (n !== DRUGS.length) fail(`list shows ${n} of ${DRUGS.length}`);
  for (const d of DRUGS) {
    await go(page, `/drugs/${d.id}`);
    if (!(await visible(page, `[data-drug='${d.id}'] h1`))) { fail(`${d.id}: no page`); continue; }
    if (!(await visible(page, "#drug-status"))) fail(`${d.id}: no review status chip`);
    if (!(await page.locator("#dose-table tbody tr").count())) fail(`${d.id}: empty dose table`);
    const sections = await page.locator(".sec-strip a").count();
    if (sections !== 5) fail(`${d.id}: ${sections} section links`);
    const txt = await page.locator("#dose-table").innerText();
    if (/read at: *\d{1,2}\.\d{1,2} +\d/.test(txt)) fail(`${d.id}: SmPC section number in a "read at" quote`);
    if (d.id === "vancomycin") await shot("vancomycin");
  }
  await go(page, "/drugs/vancomycin");
  await page.locator(".sec-strip a[data-sec='sources']").click();
  await page.waitForTimeout(200);
  if (!(await page.evaluate(() => { const r = document.getElementById("sec-sources")?.getBoundingClientRect(); return !!r && r.top < innerHeight; }))) fail("Sources link did not scroll to Sources");
  if (!/#\/drugs\/vancomycin/.test(await page.evaluate(() => location.hash))) fail("section link changed the route");
  await page.click("#bookmark");
  if ((await page.locator("#bookmark").getAttribute("aria-pressed")) !== "true") fail("drug bookmark not pressed");
  // list filter and class chips
  await go(page, "/drugs");
  await page.fill("#main input[type=search]", "vanco").catch(() => fail("no drug search box"));
  await page.waitForTimeout(150);
  if ((await page.locator("a[data-drug-link]").count()) < 1) fail("drug search found nothing");
}, { diag: true });

// ---------------------------------------------------------------- cases, ECG, study, home
await journey("cases-study-home", async ({ page, context, shot, fail }) => {
  await go(page, "/");
  await go(page, "/cases/tia");
  const steps = await page.locator(".case-step").count();
  for (let i = 0; i < steps; i++) {
    const step = page.locator(`#case-q${i}`);
    await step.waitFor({ state: "visible" });
    if (await step.locator('input[type="radio"]').count()) await step.locator("label.opt").first().click();
    else if (await step.locator('input[type="text"]').count()) await step.locator('input[type="text"]').fill("6");
    await step.locator(`button[data-step="${i}"]`).click();
    await page.waitForTimeout(80);
    if (!(await text(page, `#step-${i}-fb`)).trim()) fail(`case step ${i}: no feedback`);
    const next = step.locator(`button[data-next="${i}"]`);
    if (await next.isVisible()) await next.click();
  }
  await page.waitForSelector("#case-result:not([hidden])", { timeout: 3000 }).catch(() => fail("case did not finish"));
  await shot("case-done");
  await page.click("#case-show");
  if (await page.locator("#case-teach[hidden]").count()) fail("working stayed hidden");
  // Study: answered count
  await go(page, "/study");
  const answered = await page.locator(".stats div", { hasText: "answered" }).locator("dd").innerText();
  if (Number(answered) < steps - 1) fail(`study answered ${answered} after ${steps} answers`);
  const tried = await text(page, "[data-progress='cases'] td, #study-areas li .count");
  if (/^0 of/.test(tried.trim())) fail(`study case progress "${tried}"`);
  await shot("study");
  // Home: continue, progress, week strip
  await go(page, "/");
  if (!(await visible(page, "#continue-card"))) fail("no continue card on Home");
  const cont = await page.locator("#continue-card").getAttribute("href");
  if (!/study|cases/.test(cont ?? "")) fail(`continue points at ${cont}`);
  const prog = await page.locator("[data-progress='cases'] .count").innerText();
  if (/^0 of/.test(prog)) fail(`home progress rows still "${prog}"`);
  const weekN = await page.locator(".week-strip li").count();
  if (weekN !== 7) fail(`week strip has ${weekN} days`);
  if (!(await page.locator(".week-strip li.active, .week-strip li[data-active='true'], .week-strip li[aria-current]").count()) && /No answers/.test(await text(page, "#week-count"))) fail("week strip shows no activity after answering");
  await shot("home-after");
  // Due count: a miss comes back the next day. Move the clock one day on.
  const missed = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("cc.study.v1") ?? "{}").cards ?? {}).filter((c) => c.wrong > 0 && c.right === 0).length);
  if (missed < 1) fail("answers were not stored as study cards");
  await page.clock.setFixedTime(Date.now() + 36 * 3600 * 1000);
  await page.reload(); await page.waitForSelector("#main");
  await go(page, "/study");
  await page.reload(); await page.waitForSelector("#study-due-count");
  const due = Number(await text(page, "#study-due-count"));
  if (due < missed) fail(`next day: ${missed} missed but due count ${due}`);
  if (due > 0 && !(await visible(page, "#study-start"))) fail("due items but no Start review");
  await go(page, "/"); await page.reload(); await page.waitForSelector("#stat-due");
  if (Number(await text(page, "#stat-due")) !== due) fail(`Home due ${await text(page, "#stat-due")} differs from Study ${due}`);
  if (!new RegExp(`${due} due today`).test(await text(page, ".practice-card[data-area=review]"))) fail("review practice card does not show the due count");
});

await journey("ecg", async ({ page, shot, fail }) => {
  await go(page, "/ecg");
  const strips = await page.locator("a[data-ecg-case]").count();
  if (strips !== 16) fail(`${strips} strips listed`);
  await page.locator("a[data-ecg-case]").first().click();
  await page.waitForSelector("#ecg-scroll svg, #ecg-scroll canvas");
  if (await page.locator("#ecg-answer").count()) fail("answer visible before reveal");
  const zin = page.locator("[data-zoom='in']"), zout = page.locator("[data-zoom='out']");
  if (!(await zout.isDisabled())) fail("zoom out enabled at Fit");
  const w0 = await page.locator("#ecg-scroll svg, #ecg-scroll canvas").first().evaluate((e) => e.getBoundingClientRect().width);
  await zin.click(); await page.waitForTimeout(100);
  const w1 = await page.locator("#ecg-scroll svg, #ecg-scroll canvas").first().evaluate((e) => e.getBoundingClientRect().width);
  if (!(w1 > w0)) fail(`zoom in did not widen strip ${w0} -> ${w1}`);
  if (await zout.isDisabled()) fail("zoom out still disabled after zooming in");
  if (/Fit/.test(await text(page, "#ecg-zoom-state"))) fail("zoom state still says Fit");
  await page.click("[data-scroll='right']"); await page.click("[data-scroll='left']");
  await zout.click();
  await shot("strip");
  await page.click("#ecg-reveal");
  await page.waitForSelector("#ecg-answer");
  await page.click("[data-grade='right']");
  if (!/Saved on this device/.test(await text(page, "#ecg-grade-status"))) fail("grade not saved");
  await page.click("#bookmark");
  await go(page, "/ecg/custom");
  if (!(await page.locator("select[data-ecg='rhythm']").count())) fail("custom strip has no rhythm picker");
  await go(page, "/study");
  const sa = await page.locator("#study-areas li", { hasText: /ECG/ }).innerText();
  if (/^ECG strips\s*\n?\s*0 of/.test(sa)) fail(`ECG progress "${sa}"`);
});

// ---------------------------------------------------------------- menu: theme, about
await journey("menu-theme-about", async ({ page, vp, shot, fail }) => {
  const wide = vp.width >= 1024;
  await go(page, wide ? "/" : "/fluids");
  await page.click(wide ? ".rail-menu" : ".menu-btn");
  const group = page.locator(wide ? "#rail-more .theme-seg" : "#theme-toggle");
  const attr = () => page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  const bgOf = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  const pressed = async () => (await group.locator('[aria-pressed="true"]').allTextContents()).join();
  const choose = async (label) => { await group.getByRole("button", { name: label, exact: true }).click(); await page.waitForTimeout(80); };
  await choose("Day");
  const dayBg = await bgOf();
  if ((await attr()) !== "day" || (await pressed()) !== "Day") fail(`Day not applied (${await attr()}, ${await pressed()})`);
  await choose("Night");
  const nightBg = await bgOf();
  if ((await attr()) !== "night" || (await pressed()) !== "Night") fail(`Night not applied (${await attr()}, ${await pressed()})`);
  if (dayBg === nightBg) fail("Day and Night have the same page background");
  await page.reload(); await page.waitForSelector("#main");
  if ((await attr()) !== "night") fail(`Night not kept across reload (${await attr()})`);
  if ((await bgOf()) !== nightBg) fail("Night background changed after reload");
  await page.click(wide ? ".rail-menu" : ".menu-btn");
  await choose("Day");
  await page.reload(); await page.waitForSelector("#main");
  if ((await attr()) !== "day") fail(`Day not kept across reload (${await attr()})`);
  await page.click(wide ? ".rail-menu" : ".menu-btn");
  await choose("Auto");
  if ((await attr()) !== null) fail(`Auto left data-theme set (${await attr()})`);
  await page.reload(); await page.waitForSelector("#main");
  if ((await attr()) !== null) fail("Auto not kept across reload");
  if ((await page.evaluate(() => localStorage.getItem("ow.theme"))) !== "auto") fail("Auto not stored");
  await page.click(wide ? ".rail-menu" : ".menu-btn");
  await choose("Night");
  await shot("themed");
  await go(page, "/about");
  const t = await text(page, "#main");
  for (const w of ["Privacy", "Versions", "Use with your AI assistant"]) if (!t.includes(w)) fail(`About missing ${w}`);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await page.click("#connector-copy");
  await page.waitForTimeout(150);
  await shot("about");
});

// ---------------------------------------------------------------- install banner: never on visit 1, shown on visit 2, never on Emergency
{
  const name = "install";
  if (!only || only.includes(name)) {
    const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
    for (const kind of ["banner", "ios"]) {
      const notes = [];
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", reducedMotion: "reduce", ...(kind === "ios" ? { userAgent: IPHONE_UA, hasTouch: true, isMobile: true } : {}) });
      await ctx.addInitScript(() => { try { localStorage.setItem("ow.tour", "done"); } catch { /* no storage here */ } });
      const page = await ctx.newPage(); page.setDefaultTimeout(5000);
      const offer = () => page.locator("#install-offer").count();
      const fire = () => kind === "banner" ? page.evaluate(() => window.dispatchEvent(new Event("beforeinstallprompt"))) : Promise.resolve();
      const settle = async () => { await page.waitForTimeout(400); await fire(); await page.waitForTimeout(150); };
      try {
        await go(page, "/"); await settle();
        if (await offer()) notes.push("offer shown on the first visit");
        await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("ow.install")); s.last -= 2 * 3600 * 1000; localStorage.setItem("ow.install", JSON.stringify(s)); });
        await page.reload(); await page.waitForSelector("#main"); await settle();
        if (!(await offer())) notes.push("offer not shown on the second visit");
        else if ((await page.locator("#install-offer").getAttribute("data-kind")) !== kind) notes.push("wrong offer kind");
        await nav(page, "/emergency"); await page.waitForTimeout(150);
        if (await offer()) notes.push("offer shown on #/emergency");
        await page.reload(); await page.waitForSelector("#main"); await settle();
        if (await offer()) notes.push("offer shown after a reload on #/emergency");
        await nav(page, "/calcs"); await page.waitForTimeout(150);
        if (!(await offer())) notes.push("offer did not return after leaving #/emergency");
        await page.click("#install-offer .install-later");
        if (await offer()) notes.push("Not now did not close the offer");
        await page.reload(); await page.waitForSelector("#main"); await settle();
        if (await offer()) notes.push("offer came back right after Not now");
      } catch (e) { notes.push(`threw: ${String(e.message ?? e).split("\n")[0].slice(0, 300)}`); }
      await ctx.close();
      results.push({ journey: name, combo: kind, ok: !notes.length, notes });
      console.log(`${notes.length ? "FAIL" : "ok  "} ${name} ${kind}${notes.length ? "\n      " + notes.join("\n      ") : ""}`);
    }
  }
}

// ---------------------------------------------------------------- offline
await journey("offline", async ({ page, context, fail }) => {
  await go(page, "/");
  await page.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error("service worker never became ready")), 6000))]));
  await page.reload(); await page.waitForSelector("#main");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 }).catch(() => fail("service worker never took control"));
  // visit a few screens online so lazy chunks are fetched or cached
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector("#main", { timeout: 8000 }).catch(() => fail("offline reload showed no app"));
  await page.waitForTimeout(300);
  if (!(await page.locator("#practice").count())) fail("offline Home incomplete");
  for (const h of ["/c/gcs", "/drugs/vancomycin", "/ecg/normal-sinus", "/cases/tia", "/abx", "/drugs/quiz", "/study", "/about"]) {
    await go(page, h);
    await page.waitForTimeout(150);
    const t = await page.locator("#main h1").first().innerText().catch(() => "");
    if (!t) fail(`offline ${h}: empty`);
  }
  // A cold reload while offline, on the emergency page, a calculator page and a drug page.
  for (const h of ["/emergency", "/c/gcs", "/drugs/vancomycin"]) {
    await page.goto(`${BASE}#${h}`); await page.reload();
    await page.waitForSelector("#main h1", { timeout: 8000 }).catch(() => fail(`offline reload of ${h} showed no page`));
    if (!(await page.locator("#main h1").first().innerText().catch(() => ""))) fail(`offline reload of ${h}: empty heading`);
  }
  await page.goto(`${BASE}#/c/nihss`).catch((e) => fail(`offline navigation failed ${e.message.split("\n")[0]}`));
  await page.waitForSelector("[data-calc='nihss']").catch(() => fail("offline NIHSS did not open"));
}, { offline: true, once: true, allowProblems: true });

// ---------------------------------------------------------------- every route: errors, overflow, keyboard
await journey("routes-health", async ({ page, fail }) => {
  for (const r of ROUTES) { await go(page, r); await page.waitForTimeout(250); }
});

await journey("no-horizontal-scroll-360", async ({ page, fail }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const extra = [...ROUTES, ...DRUGS.slice(0, 6).map((d) => `/drugs/${d.id}`), "/cases/sah", "/ecg/vt"];
  for (const r of extra) {
    await go(page, r); await page.waitForTimeout(200);
    const o = await page.evaluate(() => {
      const w = document.documentElement.clientWidth, bad = [];
      for (const e of document.querySelectorAll("body *")) { const b = e.getBoundingClientRect(); if (b.width && b.right > w + 1 && !e.closest(".ecg-scroll, .table-wrap, .visually-hidden, .tour, svg, pre, canvas") && getComputedStyle(e).position !== "fixed") { bad.push(`${e.tagName.toLowerCase()}.${String(e.className).slice(0, 30)}`); if (bad.length > 2) break; } }
      return { over: document.documentElement.scrollWidth - w, bad };
    });
    if (o.over > 0) fail(`${r}: page scrolls sideways by ${o.over}px (${o.bad})`);
  }
}, { once: true });

await journey("keyboard-focus", async ({ page, fail }) => {
  for (const r of ROUTES.filter((x) => x !== "/world")) {
    await go(page, r); await page.reload(); await page.waitForSelector("#main"); await page.waitForTimeout(250);
    let reachedMain = false, reachedNav = false, first = "", bad = 0;
    for (let i = 0; i < 400 && !(reachedNav && reachedMain); i++) {
      await page.keyboard.press("Tab");
      const f = await page.evaluate(() => {
        const e = document.activeElement; if (!e || e === document.body) return null;
        const cs = getComputedStyle(e), box = e.getBoundingClientRect();
        const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== "none");
        const tag = `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${typeof e.className === "string" && e.className ? "." + e.className.split(" ")[0] : ""}`;
        const inView = box.bottom > 0 && box.top < innerHeight;
        return { tag, ring, shown: box.width > 0 && box.height > 0, inView, main: !!e.closest("#main"), nav: !!e.closest(".tabs, .rail-tabs") };
      });
      if (!f) { if (i > 3) break; continue; }
      if (!first) first = f.tag;
      if (!f.shown) { fail(`${r}: Tab ${i + 1} focused a hidden element ${f.tag}`); bad++; }
      else if (!f.ring) { fail(`${r}: no focus ring on ${f.tag}`); bad++; }
      else if (!f.inView) { fail(`${r}: focused ${f.tag} is not scrolled into view`); bad++; }
      if (f.main) reachedMain = true;
      if (f.nav) reachedNav = true;
      if (bad > 2) break;
    }
    if (!/skip/.test(first)) fail(`${r}: first Tab stop is ${first}, not the skip link`);
    if (!reachedMain) fail(`${r}: Tab never reached the page content`);
    if (!reachedNav) fail(`${r}: Tab never reached the tabs`);
  }
}, { diag: true });

// ---------------------------------------------------------------- axe
if (AXE) {
  const axeSrc = readFileSync(AXE, "utf8");
  await journey("axe", async ({ page, theme, fail }) => {
    for (const r of ROUTES.filter((x) => x !== "/world")) {
      await go(page, r); await page.waitForTimeout(250);
      await page.evaluate(axeSrc);
      const res = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] }, rules: { "color-contrast": { enabled: true } } }));
      for (const v of res.violations.filter((x) => x.impact !== "minor")) fail(`${r}: ${v.id} (${v.impact}) x${v.nodes.length} ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`);
    }
    // States that routes alone do not reach: a calculator with a result, the open palette, the open menu.
    const scan = async (label) => {
      await page.evaluate(axeSrc);
      const res = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] } }));
      for (const v of res.violations.filter((x) => x.impact !== "minor")) fail(`${label}: ${v.id} (${v.impact}) x${v.nodes.length} ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`);
    };
    await go(page, "/c/gcs");
    await page.evaluate(() => { for (const n of ["eye", "verbal", "motor"]) document.querySelector(`#calc-form input[name="${n}"]`)?.click(); });
    await page.waitForTimeout(150); await scan("result shown on /c/gcs");
    await go(page, "/drugs/compare");
    const sels = page.locator(".compare-pick select");
    await sels.nth(0).selectOption("vancomycin"); await sels.nth(1).selectOption("meropenem"); await sels.nth(2).selectOption("ceftriaxone");
    await page.waitForTimeout(150); await scan("compare three drugs");
    await go(page, "/fluids"); await page.keyboard.press("Control+k"); await page.keyboard.type("vanc"); await page.waitForTimeout(150); await scan("palette with results");
    await page.keyboard.press("Escape");
    await page.click((await page.locator(".rail-menu").isVisible()) ? ".rail-menu" : ".menu-btn"); await scan("menu open");
  });
} else console.log("axe-core not installed (npm i --no-save axe-core): skipping the axe journey");

// ---------------------------------------------------------------- finals (optional)
if (process.env.E2E_FINAL) {
  const dir = process.env.E2E_FINAL;
  const c = await newCtx({ width: 1280, height: 800 }, "night");
  const shots = [["home", "/"], ["calc", "/c/gcs"], ["drug-page", "/drugs/vancomycin"]];
  for (const [n, r] of shots) { await go(c.page, r); if (n === "calc") { await c.page.locator("input[name]").first().check().catch(() => {}); } await c.page.waitForTimeout(400); await c.page.screenshot({ path: `${dir}/final-${n}.png` }); }
  await go(c.page, "/calcs"); await c.page.keyboard.press("Control+k"); await c.page.keyboard.type("vancomycin"); await c.page.waitForTimeout(200);
  await c.page.screenshot({ path: `${dir}/final-palette.png` });
  await c.context.close();
  const r = await newCtx({ width: 1280, height: 800 }, "day");
  await go(r.page, "/"); await r.page.waitForTimeout(400); await r.page.screenshot({ path: `${dir}/final-rail.png` });
  await r.context.close();
}

await browser.close();
server.kill();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} journey runs passed`);
for (const f of failed) console.log(` FAIL ${f.journey} ${f.combo}`);
process.exit(failed.length ? 1 : 0);
