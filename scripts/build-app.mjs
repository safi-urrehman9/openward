// Builds the offline web app into app/build: compiles the TypeScript (no bundler, no runtime deps),
// copies static files, draws the icons, and writes a service worker whose cache name is a hash of
// every file, so any change to code or data ships as a new cache and old ones are deleted.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateSync, gzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "app", "build");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

execFileSync(process.execPath, [join(root, "node_modules", "typescript", "bin", "tsc"), "-p", join(root, "app", "tsconfig.json")], { stdio: "inherit" });
cpSync(join(root, "app", "static"), out, { recursive: true });

// ---- icons: drawn here so the repo holds no binary files ----
const CYAN = [92, 200, 236, 255], NAVY = [15, 28, 43, 255], CLEAR = [0, 0, 0, 0]; // the Monitor mark (0.8.0)
function pixel(x, y, n, maskable) {
  const u = x / n, v = y / n;
  const r = maskable ? 0 : 0.12, inset = maskable ? 0 : 0.02; // rounded square, or full bleed for maskable
  const cx = Math.min(Math.max(u, inset + r), 1 - inset - r), cy = Math.min(Math.max(v, inset + r), 1 - inset - r);
  if (u < inset || v < inset || u > 1 - inset || v > 1 - inset || (r && Math.hypot(u - cx, v - cy) > r)) return CLEAR;
  const plus = (Math.abs(u - 0.5) < 0.075 && Math.abs(v - 0.5) < 0.26) || (Math.abs(v - 0.5) < 0.075 && Math.abs(u - 0.5) < 0.26);
  return plus ? NAVY : CYAN; // a plus: the ward's sign
}
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(n, maskable) {
  const raw = Buffer.alloc(n * (n * 4 + 1));
  for (let y = 0; y < n; y++) {
    raw[y * (n * 4 + 1)] = 0;
    for (let x = 0; x < n; x++) Buffer.from(pixel(x + 0.5, y + 0.5, n, maskable)).copy(raw, y * (n * 4 + 1) + 1 + x * 4);
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
mkdirSync(join(out, "icons"), { recursive: true });
writeFileSync(join(out, "icons", "icon-192.png"), png(192, false));
writeFileSync(join(out, "icons", "icon-512.png"), png(512, true));
writeFileSync(join(out, "icons", "icon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="2" y="2" width="96" height="96" rx="12" fill="#5cc8ec"/><rect x="42.5" y="24" width="15" height="52" fill="#0f1c2b"/><rect x="24" y="42.5" width="52" height="15" fill="#0f1c2b"/></svg>\n`);

// ---- legal pages: plain HTML at /privacy/, /terms/ and /disclaimer/ (readable without JavaScript, for store listings) ----
// The text comes from the same module the in-app screens use, so the two cannot differ.
{
  const legal = await import(pathToFileURL(join(out, "js", "app", "src", "pages", "legal-text.js")).href);
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const link = (t) => esc(t).replace(/https:\/\/[^\s<]+?(?=[.,;:)]*(?:\s|$|<))/g, (u) => `<a href="${u}" rel="noopener noreferrer">${u}</a>`);
  for (const slug of legal.LEGAL_SLUGS) {
    const d = legal.LEGAL_DOCS[slug];
    const body = d.sections.map((s) => `<h2>${esc(s.h)}</h2>\n` + s.body.map((b) => typeof b === "string" ? `<p>${link(b)}</p>` : `<ul>${b.map((li) => `<li>${link(li)}</li>`).join("")}</ul>`).join("\n")).join("\n");
    const others = legal.LEGAL_SLUGS.filter((x) => x !== slug).map((x) => `<a href="../${x}/">${esc(legal.LEGAL_TITLES[x])}</a>`).join(" · ");
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#0f1c2b">
<meta name="description" content="${esc(d.lede)}">
<title>${esc(d.title)} · OpenWard</title>
<link rel="icon" href="../icons/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../styles.css">
</head>
<body>
<div id="app">
<main id="main" class="legal">
<p><a href="../">← OpenWard</a></p>
<h1>${esc(d.title)}</h1>
<p class="lede">${esc(d.lede)}</p>
<p class="legal-meta">Version ${legal.LEGAL_VERSION} · updated ${legal.LEGAL_UPDATED} · draft, not legal advice</p>
${body}
<p class="legal-links">${others}</p>
</main>
</div>
</body>
</html>
`;
    mkdirSync(join(out, slug), { recursive: true });
    writeFileSync(join(out, slug, "index.html"), html);
  }
}

// ---- service worker ----
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } };
walk(out);
const assets = files.map((p) => relative(out, p).split("\\").join("/")).filter((p) => p !== "_headers" && !p.endsWith(".d.ts")).sort();
const hash = createHash("sha256");
for (const a of assets) hash.update(a).update(readFileSync(join(out, a)));
const version = hash.digest("hex").slice(0, 12);
const sw = readFileSync(join(root, "app", "sw.template.js"), "utf8")
  .replace("__CACHE__", JSON.stringify(`cc-${version}`))
  .replace("__FILES__", JSON.stringify(["./", ...assets.map((a) => `./${a}`)], null, 2));
writeFileSync(join(out, "sw.js"), sw);

const jsBytes = assets.filter((a) => a.endsWith(".js")).reduce((n, a) => n + statSync(join(out, a)).size, 0);
const allBytes = [...assets, "sw.js"].reduce((n, a) => n + statSync(join(out, a)).size, 0);
// Budget on what a phone actually downloads: the gzipped JS. Raw size grows with every cited
// calculator and worked example; transfer size is what costs users on slow mobile data.
const gz = (a) => gzipSync(readFileSync(join(out, a)), { level: 9 }).length;
const gzJs = assets.filter((a) => a.endsWith(".js")).reduce((n, a) => n + gz(a), 0);
// What a phone must download before the first screen: everything main.js reaches by static import.
// Pages such as the ECG simulator and the antibiotic guide, and the worked examples, load by
// dynamic import() only when opened, and the service worker caches them for offline use.
const startup = new Set();
const visit = (a) => {
  if (startup.has(a)) return;
  startup.add(a);
  const src = readFileSync(join(out, a), "utf8");
  for (const m of src.matchAll(/(?:^|[;\n])\s*(?:import|export)\s+(?:[^"'();]*?\s+from\s+)?["']([^"']+)["']/g)) {
    visit(relative(out, join(dirname(join(out, a)), m[1])).split("\\").join("/"));
  }
};
visit("js/app/src/main.js");
const gzStart = [...startup].reduce((n, a) => n + gz(a), 0);
const START_LIMIT = 130 * 1024, TOTAL_LIMIT = 400 * 1024;
console.log(`app/build: ${assets.length + 1} files, ${(allBytes / 1024).toFixed(1)} KB total, ${(jsBytes / 1024).toFixed(1)} KB JS; gzipped JS ${(gzStart / 1024).toFixed(1)} KB at start (${startup.size} files), ${(gzJs / 1024).toFixed(1)} KB in all; cache cc-${version}`);
if (gzStart > START_LIMIT) { console.error(`Start-up JS is over the ${START_LIMIT / 1024} KB gzipped budget`); process.exit(1); }
if (gzJs > TOTAL_LIMIT) { console.error(`All JS is over the ${TOTAL_LIMIT / 1024} KB gzipped budget`); process.exit(1); }
for (const lazy of ["js/app/src/pages/world.js", "js/app/src/world/engine.js", "js/app/src/world/scene.js", "js/app/src/pages/ecg.js", "js/app/src/pages/abx.js", "js/app/src/pages/cases.js", "js/app/src/pages/drugs.js", "js/src/modules/clinical/drugs/data.js", "js/test/vectors.js"]) {
  if (startup.has(lazy)) { console.error(`${lazy} should load on demand but main.js imports it at start`); process.exit(1); }
  if (!assets.includes(lazy)) { console.error(`${lazy} is missing from the build`); process.exit(1); }
}
