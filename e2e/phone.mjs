// Phone-fit checks for every route, in real Chromium with touch emulation.
//   npm run build && node e2e/phone.mjs
// Viewports 360x740 (Pixel 7 style) and 390x844 (iPhone 14 style), Day and Night; overflow also at 320 wide.
// Hard checks fail the run: horizontal overflow, targets under 44x44, inputs under 16 px, text under 12 px, content hidden
// behind a fixed bar, primary action out of thumb reach, missing safe-area padding, axe serious/critical.
// Report-only: gaps under 8 px between neighbouring targets. Set PHONE_SHOTS=dir to save 390 screenshots of every route.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
let chromium, devices;
try { ({ chromium, devices } = require("playwright")); } catch { ({ chromium, devices } = require(resolve(process.execPath, "../../lib/node_modules/playwright"))); }
const AXE = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const PORT = Number(process.env.E2E_PORT ?? 4175);
const BASE = `http://localhost:${PORT}/`;
const SHOTS = process.env.PHONE_SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const server = spawn("node", ["scripts/serve-app.mjs"], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));

const today = Math.floor(Date.now() / 86_400_000);
const DUE = JSON.stringify({ v: 1, cards: { "case:tia:0": { box: 1, due: today - 1, right: 0, wrong: 1, last: today - 2 }, "ecg:normal-sinus": { box: 2, due: today - 1, right: 1, wrong: 0, last: today - 4 } }, marks: ["case:tia"], days: [today - 1] });
// primary: where the main action is (calc: the fixed answer card; case and study: the lit button).
const ROUTES = [
  { r: "/" }, { r: "/emergency" }, { r: "/calcs" }, { r: "/c/gcs", primary: ".calc-bar" }, { r: "/c/cockcroft-gault", primary: ".calc-bar" }, { r: "/fluids" },
  { r: "/drugs" }, { r: "/drugs/vancomycin" }, { r: "/drugs/compare" }, { r: "/drugs/quiz" }, { r: "/abx" },
  { r: "/cases" }, { r: "/cases/tia", primary: "#main button.primary.big:not([hidden])" }, { r: "/ecg" }, { r: "/ecg/normal-sinus" },
  { r: "/study", name: "/study (empty)" }, { r: "/study", name: "/study (review due)", seed: DUE, primary: "#study-start" }, { r: "/about" },
];
const SIZES = [{ name: "360x740", width: 360, height: 740, base: "Pixel 7" }, { name: "390x844", width: 390, height: 844, base: "iPhone 14" }];
const THEMES = ["day", "night"];

/** Runs in the page. Returns every finding for the current scroll position and the whole document. */
function audit({ primary, wantPrimary }) {
  const vh = innerHeight, vw = innerWidth;
  const out = { overflow: null, targets: [], gaps: [], inputs: [], small: [], covered: null, primary: null, safe: [] };
  const sig = (e) => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}`;
  const label = (e) => `${sig(e)} "${(e.getAttribute("aria-label") || e.value?.toString() || e.textContent || e.getAttribute("href") || "").trim().replace(/\s+/g, " ").slice(0, 28)}"`;
  const shown = (e) => {
    const cs = getComputedStyle(e);
    if (cs.visibility !== "visible" || cs.display === "none" || +cs.opacity === 0) return false;
    const b = e.getBoundingClientRect();
    return b.width > 0 && b.height > 0 && b.right > 0 && b.bottom > 0 && b.left < vw + 400;
  };
  const clipped = (e) => { const b = e.getBoundingClientRect(); return b.width <= 2 || b.height <= 2; };

  // 1. horizontal overflow
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > vw + 1) {
    const wide = [...document.querySelectorAll("body *")].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > vw + 1 && !e.closest(".top, .tabs") && shown(e) && !e.closest("[data-scroll], .scroll-x, .tbl-wrap, pre"); }).slice(0, 4).map(label);
    out.overflow = { scrollWidth: sw, vw, wide };
  }

  // 2. targets
  const SEL = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="link"], [tabindex]:not([tabindex="-1"])';
  const all = [...document.querySelectorAll(SEL)].filter((e) => !e.closest("[hidden], [inert]"));
  const targets = [];
  for (const e of all) {
    let t = e;
    if (e.matches('input[type="radio"], input[type="checkbox"]') && clipped(e)) t = e.closest("label") ?? (e.id ? document.querySelector(`label[for="${e.id}"]`) : null) ?? e; // a hidden control: its label row is the target
    if (!shown(t)) continue;
    if (t.matches("[tabindex]") && !t.matches(SEL.split(",")[0] + ",button,input,select,textarea,summary,[role]") && t.scrollHeight > t.clientHeight + 1) continue; // scroll regions made focusable for keyboards
    if (t.tagName === "A") { // links inside running text may be small; links that are the whole line may not
      const p = t.parentElement;
      const inline = getComputedStyle(t).display === "inline" && p && !["NAV", "LI", "DIV"].includes(p.tagName) ? (p.textContent ?? "").trim().length > (t.textContent ?? "").trim().length + 2 : false;
      const inlineInLi = getComputedStyle(t).display === "inline" && p?.tagName === "LI" && (p.textContent ?? "").trim().length > (t.textContent ?? "").trim().length + 2;
      if (inline || inlineInLi) continue;
    }
    if (t.classList.contains("skip") || /skip/i.test(t.getAttribute("href") ?? "") && t.getBoundingClientRect().top < 0) continue;
    if (targets.includes(t)) continue;
    targets.push(t);
  }
  for (const t of targets) {
    const b = t.getBoundingClientRect();
    if (b.width < 43.5 || b.height < 43.5) out.targets.push(`${label(t)} ${Math.round(b.width)}x${Math.round(b.height)}`);
  }
  for (let i = 0; i < targets.length; i++) for (let j = i + 1; j < targets.length; j++) {
    const a = targets[i], c = targets[j];
    if (a.contains(c) || c.contains(a)) continue;
    const fixedA = !!a.closest(".tabs, .calc-bar, .install, .toast, .case-bar, .quiz-dock, .top, .rail, .calc-filter, .filter-bar, .drug-head"), fixedC = !!c.closest(".tabs, .calc-bar, .install, .toast, .case-bar, .quiz-dock, .top, .rail, .calc-filter, .filter-bar, .drug-head");
    if (fixedA !== fixedC) continue; // content scrolling under a bar is the covered check's business
    const A = a.getBoundingClientRect(), B = c.getBoundingClientRect();
    const dx = Math.max(0, A.left - B.right, B.left - A.right), dy = Math.max(0, A.top - B.bottom, B.top - A.bottom);
    if (dx === 0 && dy === 0) { if (getComputedStyle(a).position === "absolute" || getComputedStyle(c).position === "absolute") continue; if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 1 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 1) out.gaps.push(`${label(a)} overlaps ${label(c)}`); continue; }
    const d = Math.max(dx, dy);
    if (d < 8 - 0.01 && (dx === 0 || dy === 0 || Math.hypot(dx, dy) < 8)) out.gaps.push(`${label(a)} / ${label(c)} ${d.toFixed(1)}px`);
  }

  // 3. inputs: 16 px or more, or iOS zooms in on focus
  for (const e of document.querySelectorAll("input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=range]), select, textarea")) {
    if (!shown(e) || clipped(e)) continue;
    const fs = parseFloat(getComputedStyle(e).fontSize);
    if (fs < 16) out.inputs.push(`${label(e)} ${fs}px`);
  }

  // 4. text under 12 px
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const e = n.parentElement;
    if (!e || seen.has(e) || e.closest("script, style, [hidden], .visually-hidden, svg")) continue;
    seen.add(e);
    if (!shown(e) || clipped(e)) continue;
    const fs = parseFloat(getComputedStyle(e).fontSize);
    if (fs < 12) out.small.push(`${label(e)} ${fs}px`);
  }

  // 4b. labels cut off by an ellipsis or overflow:hidden on controls and tab labels
  out.clip = [...document.querySelectorAll("a, button, .tab span, label, summary")].filter((e) => shown(e) && !e.closest("[hidden]") && getComputedStyle(e).overflowX !== "visible" && e.scrollWidth > e.clientWidth + 1 && !e.closest(".cat-chips, .dchips")).map((e) => `${label(e)} ${e.scrollWidth}>${e.clientWidth}`);

  // 5. last content element against fixed or sticky bars, at the bottom of the page
  const bars = [...document.querySelectorAll("body *")].filter((e) => { const cs = getComputedStyle(e); return (cs.position === "fixed" || cs.position === "sticky") && shown(e) && e.getBoundingClientRect().bottom > vh * 0.5 && e.getBoundingClientRect().top > vh * 0.3 && cs.bottom !== "auto"; });
  const main = document.getElementById("main");
  const clippedByAncestor = (e) => { const d = e.closest("details:not([open])"); if (d && !e.closest("summary")) return true; const b = e.getBoundingClientRect(); for (let p = e.parentElement; p && p !== main; p = p.parentElement) { const o = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(o.overflowX + o.overflowY) || o.contentVisibility === "hidden") { const r = p.getBoundingClientRect(); if (b.bottom > r.bottom + 1 || b.right > r.right + 1 || b.top < r.top - 1 || r.height < 2) return true; } } return false; };
  const leaves = [...main.querySelectorAll("*")].filter((e) => !bars.some((b) => b.contains(e)) && shown(e) && !clippedByAncestor(e) && !e.closest("[aria-hidden='true'], .visually-hidden, [hidden]") && !clipped(e) && ![...e.children].some((c) => shown(c)) );
  let last = null;
  for (const e of leaves) { const b = e.getBoundingClientRect(); if (!last || b.bottom > last.getBoundingClientRect().bottom) last = e; }
  if (last) {
    const L = last.getBoundingClientRect();
    for (const bar of bars) {
      const B = bar.getBoundingClientRect();
      if (L.bottom > B.top + 0.5 && L.top < B.bottom && Math.min(L.right, B.right) - Math.max(L.left, B.left) > 1) out.covered = `${label(last)} (bottom ${Math.round(L.bottom)}) sits under ${sig(bar)} (top ${Math.round(B.top)})`;
    }
    if (L.bottom > vh) out.covered ??= `${label(last)} ends below the viewport (${Math.round(L.bottom)} > ${vh}) after scrolling to the end`;
  }

  // 6. the primary action reachable by thumb: top edge in the lower 55%, fully on screen
  if (wantPrimary) {
    const p = primary ? [...document.querySelectorAll(primary)].find(shown) : null;
    if (!p) out.primary = `primary action ${primary} not found`;
    else { const b = p.getBoundingClientRect(); const tabsTop = document.querySelector(".tabs")?.getBoundingClientRect().top ?? vh; if (b.top < vh * 0.45 || b.bottom > Math.min(vh, tabsTop) + 0.5) out.primary = `${label(p)} spans ${Math.round(b.top)}-${Math.round(b.bottom)} of ${vh}px, tab bar from ${Math.round(tabsTop)} (needs to start below ${Math.round(vh * 0.45)} and end above the tab bar)`; }
  }

  // 7. safe areas: fixed or sticky bars at the edges must use env(safe-area-inset-*)
  const rulesFor = (el) => { const hits = []; const walk = (rules) => { for (const r of rules) { if (r.cssRules && !r.selectorText) walk(r.cssRules); else if (r.selectorText) { try { if (el.matches(r.selectorText)) hits.push(r.cssText); } catch { /* selector the engine cannot match */ } } } }; for (const ss of document.styleSheets) { try { walk(ss.cssRules); } catch { /* cross-origin */ } } return hits.join(" "); };
  if (!/viewport-fit=cover/.test(document.querySelector('meta[name="viewport"]')?.content ?? "")) out.safe.push("viewport meta lacks viewport-fit=cover");
  for (const e of document.querySelectorAll("body *")) {
    const cs = getComputedStyle(e);
    if ((cs.position !== "fixed" && cs.position !== "sticky") || !shown(e)) continue;
    const b = e.getBoundingClientRect();
    const css = rulesFor(e);
    if (cs.position === "fixed" && Math.abs(vh - b.bottom) < 2 && !/safe-area-inset-bottom/.test(css)) out.safe.push(`${sig(e)} touches the bottom edge without safe-area-inset-bottom`);
    if (cs.bottom !== "auto" && cs.bottom !== "0px" && b.bottom > vh * 0.5 && !/safe-area-inset-bottom|--tabs-h/.test(css)) out.safe.push(`${sig(e)} is pinned low without safe-area-inset-bottom or the tab-bar offset`);
    if (cs.position === "fixed" && b.top <= 1 && b.height < 200 && !/safe-area-inset-top/.test(css) && !/safe-area-inset-top/.test(rulesFor(document.body) + rulesFor(document.getElementById("app") ?? document.body))) out.safe.push(`${sig(e)} touches the top edge without safe-area-inset-top`);
  }
  return out;
}

const fails = []; const reports = []; const tally = {};
const note = (key, msg) => { (tally[key] ??= new Set()).add(msg); };
const b = await chromium.launch();

for (const size of SIZES) for (const theme of THEMES) {
  const { defaultBrowserType: _d, ...dev } = devices[size.base];
  const ctx = await b.newContext({ ...dev, viewport: { width: size.width, height: size.height }, screen: { width: size.width, height: size.height }, hasTouch: true, isMobile: true, serviceWorkers: "block", reducedMotion: "reduce" });
  await ctx.addInitScript(([t]) => { try { if (sessionStorage.getItem("ph-init")) return; sessionStorage.setItem("ph-init", "1"); localStorage.setItem("ow.theme", t); localStorage.setItem("ow.tour", "done"); localStorage.setItem("ow.install", JSON.stringify({ n: 1, last: Date.now() })); } catch { /* no storage on blank pages */ } }, [theme]);
  const page = await ctx.newPage(); page.setDefaultTimeout(6000);
  const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 150)));
  page.on("console", (m) => { if (m.type() === "error" && !/WebGL|GPU/i.test(m.text())) errs.push(m.text().slice(0, 150)); });
  for (const route of ROUTES) {
    const name = route.name ?? route.r, tag = `${size.name} ${theme} ${name}`;
    await page.goto(BASE + "#/"); await page.evaluate(() => sessionStorage.setItem("ph-init", "1"));
    if (route.seed) await page.evaluate((s) => localStorage.setItem("cc.study.v1", s), route.seed); else await page.evaluate(() => localStorage.removeItem("cc.study.v1"));
    await page.goto(BASE + "#" + route.r); await page.reload(); await page.waitForSelector("#main h1, #main h2", { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(350);
    // top of page (a case is scrolled to its first question: the sticky bar belongs to that section): primary action position
    if (route.prep) { await page.evaluate(route.prep); await page.waitForTimeout(250); }
    const top = await page.evaluate(audit, { primary: route.primary, wantPrimary: !!route.primary });
    // bottom of page: covered content
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(250);
    const bottom = await page.evaluate(audit, { primary: route.primary, wantPrimary: false });
    if (SHOTS && size.width === 390) { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(100); await page.screenshot({ path: `${SHOTS}/${theme}-${name.replace(/[^a-z0-9]+/gi, "_")}.png`, fullPage: false }); }
    const own = [];
    const add = (key, items) => { for (const it of [].concat(items ?? [])) if (it) { own.push(`${key}: ${it}`); note(key, `${name}: ${it}`); } };
    add("overflow", top.overflow && `scrollWidth ${top.overflow.scrollWidth} > ${top.overflow.vw}; ${top.overflow.wide.join(", ")}`);
    add("target<44", [...new Set([...top.targets, ...bottom.targets])]);
    add("input<16px", [...new Set([...top.inputs, ...bottom.inputs])]);
    add("text<12px", [...new Set([...top.small, ...bottom.small])]);
    add("label clipped", [...new Set([...(top.clip ?? []), ...(bottom.clip ?? [])])]);
    add("covered", bottom.covered);
    add("primary", top.primary);
    add("safe-area", [...new Set([...top.safe, ...bottom.safe])]);
    // axe
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(AXE);
    const res = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] } }));
    add("axe", res.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id} (${v.impact}) x${v.nodes.length} ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`));
    const gaps = [...new Set([...top.gaps, ...bottom.gaps])];
    for (const g of gaps) note("gap<8 (report only)", `${name}: ${g}`);
    const hard = own.length;
    if (hard) { fails.push(tag); console.log(`FAIL ${tag}\n      ${own.slice(0, 8).join("\n      ")}${own.length > 8 ? `\n      ... ${own.length - 8} more` : ""}`); }
    else console.log(`ok   ${tag}${gaps.length ? `  (${gaps.length} gaps under 8px)` : ""}`);
  }
  if (errs.length) { fails.push(`${size.name} ${theme}: console errors`); console.log(`FAIL ${size.name} ${theme} console errors: ${[...new Set(errs)].slice(0, 3).join(" | ")}`); }
  await ctx.close();
}

// 320 wide: nothing may scroll sideways
for (const theme of THEMES) {
  const ctx = await b.newContext({ ...(({ defaultBrowserType: _d, ...r }) => r)(devices["iPhone SE"]), viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, serviceWorkers: "block", reducedMotion: "reduce" });
  await ctx.addInitScript(([t]) => { try { if (sessionStorage.getItem("ph-init")) return; sessionStorage.setItem("ph-init", "1"); localStorage.setItem("ow.theme", t); localStorage.setItem("ow.tour", "done"); } catch { /* no storage */ } }, [theme]);
  const page = await ctx.newPage();
  for (const route of ROUTES) {
    await page.goto(BASE + "#/"); await page.evaluate(() => sessionStorage.setItem("ph-init", "1"));
    if (route.seed) await page.evaluate((s) => localStorage.setItem("cc.study.v1", s), route.seed);
    await page.goto(BASE + "#" + route.r); await page.reload(); await page.waitForSelector("#main h1, #main h2", { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(250);
    const o = await page.evaluate(audit, { primary: null, wantPrimary: false });
    const name = route.name ?? route.r;
    if (o.overflow) { fails.push(`320 ${theme} ${name}`); note("overflow@320", `${name}: scrollWidth ${o.overflow.scrollWidth} > 320; ${o.overflow.wide.join(", ")}`); console.log(`FAIL 320 ${theme} ${name} overflow ${o.overflow.scrollWidth}: ${o.overflow.wide.join(", ")}`); }
  }
  console.log(`done 320 ${theme}`);
  await ctx.close();
}
await b.close(); server.kill();

console.log("\n--- findings by check ---");
for (const [k, v] of Object.entries(tally)) { console.log(`${k}: ${v.size}`); for (const m of [...v].slice(0, 40)) console.log(`   ${m}`); if (v.size > 40) console.log(`   ... ${v.size - 40} more`); }
const hardFails = fails.length;
console.log(hardFails ? `\n${hardFails} phone checks failed` : "\nall phone checks passed");
process.exit(hardFails ? 1 : 0);
