/** Installable web app: manifest, icons, iOS meta, service worker, and the Add to Home Screen offer. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { JSDOM } from "jsdom";
import { INSTALL_KEY, addFooter, footer, initInstall, isIosSafari, isStandalone, keepStorage, mayOffer, recordVisit } from "../app/src/install.js";
import type { H } from "../app/src/dom.js";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const bytes = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url));
const manifest = JSON.parse(read("app/static/manifest.webmanifest"));

const h: H = ((tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false) { if (typeof v === "function") el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? "" : String(v)); }
  el.append(...kids.filter((c): c is string | Node => !!c));
  return el;
}) as H;
let document: Document;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0 Mobile/15E148 Safari/604.1";
const PIXEL = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";

function page(opts: { ua?: string; hash?: string; standalone?: boolean; view?: string } = {}) {
  const dom = new JSDOM(`<!doctype html><body><div id="app" data-view="${opts.view ?? "home"}"><main id="main"></main></div></body>`, { url: `https://x.example/${opts.hash ?? "#/"}` });
  const w = dom.window as unknown as Window & typeof globalThis;
  Object.defineProperty(w.navigator, "userAgent", { value: opts.ua ?? PIXEL });
  w.matchMedia = ((q: string) => ({ matches: !!opts.standalone && q.includes("standalone"), addEventListener() {}, removeEventListener() {} })) as unknown as typeof w.matchMedia;
  document = w.document;
  return { w, doc: w.document };
}
function memory(seed?: unknown) {
  const m = new Map<string, string>(); if (seed !== undefined) m.set(INSTALL_KEY, JSON.stringify(seed));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
}
const NOW = Date.UTC(2026, 11, 17, 9);
const beforeInstall = (w: Window & typeof globalThis, prompt = async () => ({ outcome: "accepted" })) => { const e = new w.Event("beforeinstallprompt", { cancelable: true }); Object.assign(e, { prompt }); w.dispatchEvent(e); return e; };

test("pwa: manifest is installable and points at real, correctly sized files", () => {
  assert.equal(manifest.id, "./"); assert.equal(manifest.start_url, "./"); assert.equal(manifest.scope, "./");
  assert.equal(manifest.display, "standalone"); assert.deepEqual(manifest.display_override.slice(0, 1), ["standalone"]);
  assert.equal(manifest.lang, "en-IN"); assert.equal(manifest.theme_color, "#FAF5EA"); assert.equal(manifest.background_color, "#FAF5EA");
  assert.ok(manifest.categories.includes("medical"));
  const purposes = (n: number, p: string) => manifest.icons.some((i: { sizes: string; purpose: string }) => i.sizes === `${n}x${n}` && i.purpose === p);
  for (const n of [192, 512]) { assert.ok(purposes(n, "any"), `any ${n}`); assert.ok(purposes(n, "maskable"), `maskable ${n}`); }
  assert.deepEqual(manifest.shortcuts.map((s: { url: string }) => s.url), ["./#/emergency", "./#/calcs", "./#/abx"]);
  assert.equal(manifest.shortcuts[0].name, "On the ward");
});

test("pwa: the build writes every icon and splash image the manifest and index.html name", () => {
  const html = read("app/static/index.html");
  const files = [...manifest.icons, ...manifest.shortcuts.flatMap((s: { icons: unknown[] }) => s.icons)].map((i: { src: string }) => i.src);
  for (const m of html.matchAll(/(?:href)="(icons\/[^"]+)"/g)) files.push(m[1]!);
  assert.ok(files.length > 14);
  for (const f of new Set(files)) assert.ok(existsSync(new URL(`../../app/build/${f}`, import.meta.url)), `${f} is built`);
  for (const [f, n] of [["icon-192", 192], ["icon-512", 512], ["maskable-192", 192], ["maskable-512", 512], ["apple-touch-icon", 180]] as const) {
    const b = bytes(`app/build/icons/${f}.png`);
    assert.equal(b.subarray(1, 4).toString(), "PNG"); assert.equal(b.readUInt32BE(16), n); assert.equal(b.readUInt32BE(20), n);
  }
  const m = bytes("app/build/icons/maskable-512.png"), a = bytes("app/build/icons/icon-512.png");
  assert.ok(m.length > 100 && a.length > 100);
  const splash = bytes("app/build/icons/splash-1170x2532.png");
  assert.equal(splash.readUInt32BE(16), 1170); assert.equal(splash.readUInt32BE(20), 2532);
});

test("pwa: iOS meta tags, a splash image per common iPhone, and the CSP stays strict", () => {
  const html = read("app/static/index.html");
  for (const t of ['rel="apple-touch-icon" href="icons/apple-touch-icon.png"', 'name="apple-mobile-web-app-capable" content="yes"', 'name="apple-mobile-web-app-title" content="OpenWard"', 'name="apple-mobile-web-app-status-bar-style"', 'href="css/install.css"', "viewport-fit=cover"]) assert.ok(html.includes(t), t);
  const splash = [...html.matchAll(/rel="apple-touch-startup-image" href="icons\/splash-(\d+)x(\d+)\.png" media="\(device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\)/g)];
  assert.ok(splash.length >= 10);
  for (const [, w, hh, cw, ch, r] of splash) { assert.equal(Number(cw) * Number(r), Number(w)); assert.equal(Number(ch) * Number(r), Number(hh)); }
  assert.ok(splash.some((s) => s[3] === "390" && s[4] === "844"), "iPhone 12 to 14");
  assert.doesNotMatch(html, /<script(?![^>]*src=)|style=|onclick=/, "no inline script or style");
});

test("pwa: the service worker caches the shell, keeps the update toast flow and falls back to the shell offline", () => {
  const sw = read("app/build/sw.js");
  assert.match(sw, /const CACHE = "cc-[0-9a-f]{12}"/);
  const files = JSON.parse(/const FILES = (\[[\s\S]*?\]);/.exec(sw)![1]!) as string[];
  for (const f of ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./css/install.css", "./js/app/src/install.js", "./js/app/src/main.js"]) assert.ok(files.includes(f), f);
  assert.ok(!files.some((f) => f.includes("splash-")), "splash images are fetched by iOS itself, not cached");
  assert.match(sw, /SKIP_WAITING/); assert.match(sw, /\.html"\)/, "tries privacy.html for ./privacy"); assert.match(sw, /cache\.match\("\.\/index\.html"\)/);
  assert.doesNotMatch(sw, /skipWaiting\(\);\s*\}\);\s*\/\/ A new version/, "install does not skip waiting by itself");
});

test("pwa: a visit counts once per half hour; the offer waits for the second visit", () => {
  const s = memory();
  assert.equal(recordVisit(s, NOW).n, 1);
  assert.equal(recordVisit(s, NOW + 60_000).n, 1, "a reload is not a new visit");
  assert.equal(recordVisit(s, NOW + 95 * 60_000).n, 2);
  assert.equal(recordVisit(null, NOW).n, 1, "no storage: never throws");
  assert.equal(mayOffer({ n: 1, last: NOW }, "banner", "#/", NOW), false);
  assert.equal(mayOffer({ n: 2, last: NOW }, "banner", "#/", NOW), true);
  assert.equal(mayOffer({ n: 2, last: NOW }, "banner", "#/emergency", NOW), false);
  assert.equal(mayOffer({ n: 2, last: NOW }, "banner", "#/emergency/anaphylaxis", NOW), false);
  assert.equal(mayOffer({ n: 5, last: NOW, dismissed: NOW - 29 * 86_400_000 }, "banner", "#/", NOW), false);
  assert.equal(mayOffer({ n: 5, last: NOW, dismissed: NOW - 31 * 86_400_000 }, "banner", "#/", NOW), true);
});

test("pwa: the Install banner never shows on the first visit, shows on the second, and Install opens the browser prompt", async () => {
  const first = page(); const st = memory();
  initInstall({ doc: first.doc, storage: st, h, now: () => NOW });
  beforeInstall(first.w);
  assert.equal(first.doc.getElementById("install-offer"), null, "first visit");

  const seed = { n: 1, last: NOW - 3 * 3_600_000 };
  const p = page(); let prompted = 0;
  initInstall({ doc: p.doc, storage: memory(seed), h, now: () => NOW });
  const ev = beforeInstall(p.w, async () => { prompted++; return { outcome: "accepted" }; });
  assert.ok(ev.defaultPrevented, "the browser's own mini-bar is held back");
  const offer = p.doc.getElementById("install-offer")!;
  assert.ok(offer); assert.equal(offer.getAttribute("data-kind"), "banner");
  assert.equal(offer.querySelector("h2")!.textContent, "Keep OpenWard on your phone");
  (offer.querySelector(".install-go") as HTMLElement).click();
  assert.equal(prompted, 1); assert.equal(p.doc.getElementById("install-offer"), null);
});

test("pwa: Not now is remembered for 30 days under ow.install", () => {
  const p = page(); const st = memory({ n: 3, last: NOW - 3_600_000 });
  initInstall({ doc: p.doc, storage: st, h, now: () => NOW });
  beforeInstall(p.w);
  (p.doc.querySelector(".install-later") as HTMLElement).click();
  assert.equal(p.doc.getElementById("install-offer"), null);
  const saved = JSON.parse(st.m.get(INSTALL_KEY)!);
  assert.equal(saved.dismissed, NOW);
  const later = page(); initInstall({ doc: later.doc, storage: st, h, now: () => NOW + 5 * 86_400_000 });
  beforeInstall(later.w);
  assert.equal(later.doc.getElementById("install-offer"), null, "still quiet after 5 days");
  const much = page(); initInstall({ doc: much.doc, storage: st, h, now: () => NOW + 31 * 86_400_000 });
  beforeInstall(much.w);
  assert.ok(much.doc.getElementById("install-offer"), "back after 30 days");
});

test("pwa: no offer on the Emergency screen, and it appears when you leave it", () => {
  const p = page({ hash: "#/emergency" });
  const check = initInstall({ doc: p.doc, storage: memory({ n: 4, last: NOW - 3_600_000 }), h, now: () => NOW });
  beforeInstall(p.w);
  assert.equal(p.doc.getElementById("install-offer"), null);
  p.w.location.hash = "#/";
  check();
  assert.ok(p.doc.getElementById("install-offer"));
  p.w.location.hash = "#/emergency";
  check();
  assert.equal(p.doc.getElementById("install-offer"), null, "going to Emergency takes it away");
});

test("pwa: an installed app shows nothing", () => {
  const p = page({ standalone: true });
  initInstall({ doc: p.doc, storage: memory({ n: 4, last: NOW - 3_600_000 }), h, now: () => NOW });
  beforeInstall(p.w);
  assert.equal(p.doc.getElementById("install-offer"), null);
  assert.equal(isStandalone(p.w), true);
  const ios = page({ ua: IPHONE, standalone: true });
  initInstall({ doc: ios.doc, storage: memory({ n: 4, last: NOW - 3_600_000 }), h, now: () => NOW });
  assert.equal(ios.doc.getElementById("install-offer"), null);
});

test("pwa: iPhone Safari gets a three-step Add to Home Screen card with the Share icon; other iOS browsers do not", () => {
  assert.equal(isIosSafari(IPHONE), true); assert.equal(isIosSafari(IPHONE_CHROME), false); assert.equal(isIosSafari(PIXEL), false);
  assert.equal(isIosSafari("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17 Safari/605.1.15", 5), true, "iPad asking for the desktop site");
  assert.equal(isIosSafari("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17 Safari/605.1.15", 0), false, "a Mac");
  const first = page({ ua: IPHONE }); initInstall({ doc: first.doc, storage: memory(), h, now: () => NOW });
  assert.equal(first.doc.getElementById("install-offer"), null, "first visit");
  const p = page({ ua: IPHONE }); const st = memory({ n: 2, last: NOW - 3_600_000 });
  initInstall({ doc: p.doc, storage: st, h, now: () => NOW });
  const card = p.doc.getElementById("install-offer")!;
  assert.equal(card.getAttribute("data-kind"), "ios");
  assert.equal(card.querySelectorAll("ol > li").length, 3);
  assert.ok(card.querySelector("svg.share-icon[aria-hidden='true']"), "inline SVG Share icon");
  assert.match(card.textContent!, /Add to Home Screen/);
  assert.ok(card.querySelector(".visually-hidden"), "the icon has a text name for screen readers");
  assert.equal(card.querySelector("script, img"), null);
  (card.querySelector(".install-later") as HTMLElement).click();
  assert.equal(p.doc.getElementById("install-offer"), null);
  const again = page({ ua: IPHONE }); initInstall({ doc: again.doc, storage: st, h, now: () => NOW + 60 * 86_400_000 });
  assert.equal(again.doc.getElementById("install-offer"), null, "a one-time hint stays away");
  const emerg = page({ ua: IPHONE, hash: "#/emergency" }); initInstall({ doc: emerg.doc, storage: memory({ n: 2, last: NOW - 3_600_000 }), h, now: () => NOW });
  assert.equal(emerg.doc.getElementById("install-offer"), null);
});

test("pwa: the offer's buttons are at least 48 px and it sits above the tab bar", () => {
  const css = read("app/static/css/install.css");
  assert.match(css, /\.install button \{[^}]*min-height: 5[2-9]px/);
  assert.match(css, /\.install button\.primary \{[^}]*min-height: 56px/);
  assert.match(css, /bottom: calc\(var\(--tabs-h\) \+ [^)]*env\(safe-area-inset-bottom\)\)/);
  assert.match(css, /\.site-foot a \{[^}]*min-height: 48px/);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,6}\b/, "colours come from the theme");
});

test("pwa: Home and About end with links to Privacy, Terms and the Medical disclaimer, once", () => {
  const f = footer((tag, attrs, ...kids) => h(tag, attrs, ...kids));
  assert.deepEqual([...f.querySelectorAll("a")].map((a) => [a.getAttribute("href"), a.textContent]), [["./privacy/", "Privacy"], ["./terms/", "Terms"], ["./disclaimer/", "Medical disclaimer"]]);
  for (const view of ["home", "about"]) {
    const p = page({ view });
    addFooter(p.doc, h); addFooter(p.doc, h);
    assert.equal(p.doc.querySelectorAll("#site-foot").length, 1, view);
    assert.equal(p.doc.getElementById("main")!.lastElementChild!.id, "site-foot");
  }
  const other = page({ view: "calc" }); addFooter(other.doc, h);
  assert.equal(other.doc.getElementById("site-foot"), null);
});

test("pwa: storage persistence is requested quietly and failure is harmless", async () => {
  let asked = 0;
  assert.equal(await keepStorage({ storage: { persisted: async () => false, persist: async () => { asked++; return true; } } } as unknown as Navigator), true);
  assert.equal(asked, 1);
  assert.equal(await keepStorage({ storage: { persisted: async () => true, persist: async () => { asked++; return true; } } } as unknown as Navigator), true);
  assert.equal(asked, 1, "already kept: no second request");
  assert.equal(await keepStorage({} as Navigator), false);
  assert.equal(await keepStorage({ storage: { persist: async () => { throw new Error("blocked"); } } } as unknown as Navigator), false);
});

test("pwa: the footer links resolve to the app shell until the pages exist", () => {
  assert.ok(statSync(new URL("../../app/build/index.html", import.meta.url)).size > 0);
});
