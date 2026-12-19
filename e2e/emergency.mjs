// Emergency journeys: tap budgets, target sizes, session-only patient strip. Run: npm run build && node e2e/emergency.mjs
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(resolve(process.execPath, "../../lib/node_modules/playwright"))); }
const PORT = Number(process.env.E2E_PORT ?? 4174);
const BASE = `http://localhost:${PORT}/`;
const server = spawn("node", ["scripts/serve-app.mjs"], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const fails = [];
const ok = (c, m) => { console.log(`${c ? "ok  " : "FAIL"} ${m}`); if (!c) fails.push(m); };
const b = await chromium.launch();
for (const [tag, vp] of [["m390", { width: 390, height: 844 }], ["d1280", { width: 1280, height: 800 }]]) {
  const ctx = await b.newContext({ viewport: vp }); const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.addInitScript(() => localStorage.setItem("ow.tour", "done"));
  await p.goto(BASE + "#/calcs"); await p.waitForSelector("main");
  // 1 tap from any screen to the emergency page
  const emBtn = p.locator('a[href="#/emergency"]:visible').first();
  ok(await emBtn.count() === 1, `${tag}: Emergency entry visible on Calculators`);
  await emBtn.click(); await p.waitForSelector("main.emergency #em-search");
  ok(p.url().endsWith("#/emergency"), `${tag}: one tap reaches #/emergency`);
  ok(await p.evaluate(() => document.activeElement?.tagName === "INPUT"), `${tag}: search box focused on open`);
  const tiles = p.locator("main.emergency a[data-em]");
  const n = await tiles.count(); ok(n >= 10, `${tag}: ${n} emergency tiles`);
  const small = await tiles.evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 56 && e.getBoundingClientRect().width > 0).length);
  ok(small === 0, `${tag}: every tile at least 56 px tall`);
  // one tap tile -> calculator page
  const href = await tiles.first().getAttribute("href"); await tiles.first().click(); await p.waitForSelector("main:not(.emergency) h1");
  ok(p.url().includes(href.replace("#", "")) || p.url().endsWith(href), `${tag}: one tap tile -> ${href}`);
  // patient strip on a weight-based tool, memory only
  await p.goto(BASE + "#/c/tenecteplase-stroke?from=emergency"); await p.waitForSelector("main h1");
  const w = p.locator('input[inputmode="decimal"]').first();
  if (await w.count()) { await w.fill("82"); await p.waitForTimeout(300);
    const txt = await p.locator("main").innerText(); ok(/22\.5/.test(txt), `${tag}: TNK 82 kg shows 22.5 mg`);
    ok(!p.url().includes("82"), `${tag}: weight not written to the URL`);
    await p.reload(); await p.waitForSelector("main h1"); await p.waitForTimeout(300);
    ok(!(await p.locator('input[inputmode="decimal"]').first().inputValue()), `${tag}: weight gone after reload`);
    ok(!(await p.evaluate(() => Object.values(localStorage).some((v) => /(^|[^0-9])82(\.0)?([^0-9]|$)/.test(String(v))))), `${tag}: weight not in localStorage`);
  } else ok(false, `${tag}: no decimal input on TNK page`);
  ok(errs.length === 0, `${tag}: no console errors ${errs.slice(0, 2).join(" | ")}`);
  await ctx.close();
}
await b.close();
server.kill();
if (fails.length) { console.error(`\n${fails.length} failed`); process.exit(1); } console.log("\nall emergency journeys passed");
