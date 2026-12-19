// Measures where every page puts its content, at several widths. Prints one row per page.
//   node scripts/serve-app.mjs & node e2e/probe-layout.mjs [baseUrl]
import { createRequire } from "node:module";
import { resolve } from "node:path";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(resolve(process.execPath, "../../lib/node_modules/playwright"))); }
import { spawn } from "node:child_process";
const PORT = Number(process.env.LAYOUT_PORT ?? 4177);
const BASE = process.argv[2] ?? `http://localhost:${PORT}/`;
const server = process.argv[2] ? null : spawn("node", ["scripts/serve-app.mjs"], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
if (server) await new Promise((r) => setTimeout(r, 800));
export const ROUTES = ["/", "/study", "/cases", "/abx", "/ecg", "/fluids", "/calcs", "/c/curb65", "/drugs", "/drugs/vancomycin", "/emergency", "/about", "/learn/curb65", "/privacy", "/terms"];
export const WIDTHS = [390, 768, 1024, 1280, 1624, 1920];
const b = await chromium.launch();
const out = [];
for (const w of WIDTHS) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
  const p = await ctx.newPage();
  await p.addInitScript(() => { localStorage.setItem("ow.tour", "done"); localStorage.setItem("ow.install", "dismissed"); localStorage.setItem("ow.theme", "light"); });
  for (const r of ROUTES) {
    await p.goto(`${BASE}#${r}`); await p.waitForTimeout(450);
    const m = await p.evaluate(() => {
      const main = document.querySelector("main"); if (!main) return null;
      const cs = getComputedStyle(main), mr = main.getBoundingClientRect();
      const h1 = main.querySelector("h1"); const hr = h1?.getBoundingClientRect();
      const app = document.getElementById("app").getBoundingClientRect();
      return { left: Math.round(mr.left + parseFloat(cs.paddingLeft)), width: Math.round(mr.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), padL: parseFloat(cs.paddingLeft), padT: parseFloat(cs.paddingTop), h1top: hr ? Math.round(hr.top - mr.top) : null, h1fs: h1 ? parseFloat(getComputedStyle(h1).fontSize) : null, h1mb: h1 ? parseFloat(getComputedStyle(h1).marginBottom) : null, scrollX: document.documentElement.scrollWidth > innerWidth };
    });
    out.push({ w, route: r, ...m });
  }
  await ctx.close();
}
await b.close();
server?.kill();
if (process.env.CHECK) {
  // Fails if any page differs from the home page in left edge or width at any width, or scrolls sideways.
  const bad = [];
  for (const w of WIDTHS) {
    const rows = out.filter((x) => x.w === w), ref = rows[0];
    for (const o of rows) {
      if (o.left !== ref.left || o.width !== ref.width) bad.push(`${w}px ${o.route}: left ${o.left} width ${o.width}, home has left ${ref.left} width ${ref.width}`);
      if (o.scrollX) bad.push(`${w}px ${o.route}: scrolls sideways`);
    }
  }
  if (bad.length) { console.error("layout rule broken:\n" + bad.join("\n")); process.exit(1); }
  console.log(`layout rule holds: ${ROUTES.length} pages x ${WIDTHS.length} widths share one left edge and width`);
} else if (process.env.JSON) console.log(JSON.stringify(out));
else for (const w of WIDTHS) { console.log(`\n== ${w}px`); for (const o of out.filter((x) => x.w === w)) console.log(o.route.padEnd(20), `left ${String(o.left).padStart(4)}  width ${String(o.width).padStart(4)}  padL ${o.padL}  padT ${o.padT}  h1top ${o.h1top}  h1 ${o.h1fs}px/mb ${o.h1mb}${o.scrollX ? "  SCROLL-X" : ""}`); }
export { out };
