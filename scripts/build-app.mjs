// Builds the offline web app into app/build: compiles the TypeScript (no bundler, no runtime deps),
// copies static files, draws the icons, and writes a service worker whose cache name is a hash of
// every file, so any change to code or data ships as a new cache and old ones are deleted.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateSync, gzipSync, inflateSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "app", "build");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

execFileSync(process.execPath, [join(root, "node_modules", "typescript", "bin", "tsc"), "-p", join(root, "app", "tsconfig.json")], { stdio: "inherit" });
cpSync(join(root, "app", "static"), out, { recursive: true });

// ---- icons and iOS splash screens: the Wardo brand PNGs in assets/brand/ (draft artwork, see its README), plus images
// made from them here: the 192 px maskable icon and the iOS splash screens ----
const NAVY = [11, 27, 43, 255]; // #0B1B2B, the brand navy
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
/** Encodes a w x h RGBA PNG; `at(x, y)` returns [r, g, b, a] for a pixel centre. */
function encode(w, h, at) {
  const stride = w * 4 + 1, raw = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) { const c = at(x + 0.5, y + 0.5); const o = y * stride + 1 + x * 4; raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; raw[o + 3] = c[3]; }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
/** Decodes an 8-bit, non-interlaced RGB or RGBA PNG to { w, h, px } (RGBA bytes). */
function decode(buf) {
  let o = 8, w = 0, h = 0, ch = 4; const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString("ascii", o + 4, o + 8), data = buf.subarray(o + 8, o + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); if (data[8] !== 8 || data[12] !== 0 || ![2, 6].includes(data[9])) throw new Error("brand PNG must be 8-bit RGB or RGBA, not interlaced"); ch = data[9] === 6 ? 4 : 3; }
    if (type === "IDAT") idat.push(data);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, rows = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i], a = i >= ch ? rows[y * stride + i - ch] : 0, b = y ? rows[(y - 1) * stride + i] : 0, c = y && i >= ch ? rows[(y - 1) * stride + i - ch] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      rows[y * stride + i] = (x + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? b : c))) & 255;
    }
  }
  const px = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) { px[i * 4] = rows[i * ch]; px[i * 4 + 1] = rows[i * ch + 1]; px[i * 4 + 2] = rows[i * ch + 2]; px[i * 4 + 3] = ch === 4 ? rows[i * ch + 3] : 255; }
  return { w, h, px };
}
/** Area-averaged colour of the source over the unit square [u0,u1] x [v0,v1], premultiplied by alpha. */
function sample(img, u0, v0, u1, v1) {
  const x0 = Math.max(0, Math.floor(u0 * img.w)), x1 = Math.min(img.w, Math.max(x0 + 1, Math.ceil(u1 * img.w)));
  const y0 = Math.max(0, Math.floor(v0 * img.h)), y1 = Math.min(img.h, Math.max(y0 + 1, Math.ceil(v1 * img.h)));
  let r = 0, g = 0, b = 0, a = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * img.w + x) * 4, al = img.px[i + 3]; r += img.px[i] * al; g += img.px[i + 1] * al; b += img.px[i + 2] * al; a += al; n++; }
  return a === 0 ? [0, 0, 0, 0] : [Math.round(r / a), Math.round(g / a), Math.round(b / a), Math.round(a / n)];
}
const brand = (name) => readFileSync(join(root, "assets", "brand", name));
const over = (c, bg) => { const a = c[3] / 255; return [0, 1, 2].map((i) => Math.round(c[i] * a + bg[i] * (1 - a))).concat(255); };
/** Splash for iOS: brand navy with the icon centred, about 22% of the short side. */
function splashPng(w, h, icon) {
  const side = Math.round(Math.min(w, h) * 0.22), x0 = Math.round((w - side) / 2), y0 = Math.round((h - side) / 2 - h * 0.03);
  return encode(w, h, (x, y) => (x < x0 || y < y0 || x >= x0 + side || y >= y0 + side) ? NAVY : over(sample(icon, (x - x0) / side, (y - y0) / side, (x - x0 + 1) / side, (y - y0 + 1) / side), NAVY));
}
mkdirSync(join(out, "icons"), { recursive: true });
const icon512 = decode(brand("icon-512.png")), maskable512 = decode(brand("maskable-512.png"));
const maskable192 = encode(192, 192, (x, y) => sample(maskable512, (x - 0.5) / 192, (y - 0.5) / 192, (x + 0.5) / 192, (y + 0.5) / 192));
for (const [from, to] of [["icon-192.png", "icon-192.png"], ["icon-512.png", "icon-512.png"], ["maskable-512.png", "maskable-512.png"], ["apple-touch-icon.png", "apple-touch-icon.png"], ["favicon-3d-16.png", "favicon-16.png"], ["favicon-3d-32.png", "favicon-32.png"], ["favicon-3d-48.png", "favicon-48.png"], ["favicon-3d-64.png", "favicon-64.png"], ["favicon-3d-180.png", "favicon-180.png"], ["favicon-3d.ico", "favicon.ico"]]) writeFileSync(join(out, "icons", to), brand(from));
writeFileSync(join(out, "icons", "maskable-192.png"), maskable192);
// Portrait phones, device pixels. index.html names each one with a media query for its CSS size and pixel ratio.
for (const [w, h] of [[1320, 2868], [1206, 2622], [1290, 2796], [1179, 2556], [1284, 2778], [1170, 2532], [1125, 2436], [1242, 2688], [828, 1792], [1242, 2208], [750, 1334]]) writeFileSync(join(out, "icons", `splash-${w}x${h}.png`), splashPng(w, h, icon512));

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
<meta name="theme-color" content="#F1EDFA">
<meta name="description" content="${esc(d.lede)}">
<title>${esc(d.title)} · Wardo</title>
<link rel="icon" href="../icons/favicon-32.png" type="image/png" sizes="32x32">
<link rel="stylesheet" href="../styles.css">
<link rel="stylesheet" href="../css/tokens.css">
<link rel="stylesheet" href="../css/layout.css">
</head>
<body>
<div id="app">
<main id="main" class="legal">
<p><a href="../">← Wardo</a></p>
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
  .replace("__FILES__", JSON.stringify(["./", ...assets.filter((a) => !a.includes("/splash-")).map((a) => `./${a}`)], null, 2)); // iOS fetches splash images itself; they stay out of the cache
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
for (const lazy of ["js/app/src/pages/calc.js", "js/app/src/pages/world.js", "js/app/src/world/engine.js", "js/app/src/world/scene.js", "js/app/src/pages/ecg.js", "js/app/src/pages/abx.js", "js/app/src/pages/cases.js", "js/app/src/pages/drugs.js", "js/src/modules/clinical/drugs/data.js", "js/test/vectors.js"]) {
  if (startup.has(lazy)) { console.error(`${lazy} should load on demand but main.js imports it at start`); process.exit(1); }
  if (!assets.includes(lazy)) { console.error(`${lazy} is missing from the build`); process.exit(1); }
}
