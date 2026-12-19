/**
 * The app's entry: mount(), the keyboard shortcut and render() routing. Screens live in pages/ and the
 * frame (top bar, menu, tabs) in shell.ts. All text goes in through textContent (never innerHTML), so
 * nothing typed or shared can inject markup. mount() takes its environment as arguments so the same code
 * runs in the browser and under jsdom in the release test that pushes every cited vector through this UI.
 */
import { CALCULATORS } from "../../src/calc.js";
import { APP_NAME, type Env, type H, type Ctx } from "./dom.js";
import { Study, recordLast } from "./study.js";
import { Prefs, decodeRoute } from "./model.js";
import { createShell, makeIcon } from "./shell.js";
import { homePage } from "./pages/home-page.js";
import { calcsPage } from "./pages/calcs-list.js";
import { fluidsPage } from "./pages/fluids.js";
import { aboutPage } from "./pages/about.js";
import { getMode, setMode } from "./mode.js";

export type { Env } from "./dom.js";
export { APP_NAME, APP_VERSION } from "./dom.js";
export { optionPoints } from "./option-points.js";

export function mount(root: HTMLElement, env: Env) {
  const { doc } = env;
  const prefs = new Prefs(env.storage);
  const study = new Study(env.storage, env.clock);


  const h: H = (tag, attrs = {}, ...kids) => {
    const el = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === false) continue;
      if (typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    }
    for (const c of kids) if (c !== null && c !== undefined && c !== false) el.append(typeof c === "string" ? doc.createTextNode(c) : c);
    return el;
  };

  let pending: Promise<unknown>[] = [];
  let renderCount = 0;
  const icon = makeIcon(doc);
  const ctx: Ctx = { doc, env, h, study, prefs, icon, track: (p) => { pending.push(p); } };
  /** Opens the search palette (loaded on first use). The promise resolves once it is on screen. */
  const openSearch = (opener?: HTMLElement | null): Promise<void> => import("./palette.js").then((m) => m.openPalette(ctx, opener));
  const goMode = (m: "ward" | "study") => {
    setMode(ctx, m);
    const loc = doc.defaultView?.location;
    if (loc && loc.hash !== "" && loc.hash !== "#/") loc.hash = "#/"; else void render("#/");
  };
  const { header, tabBar, rail, themeButton, installButton } = createShell({ ...ctx, openSearch: (el) => void openSearch(el), goMode, modeNow: () => getMode(ctx) });
  ctx.look = () => themeButton(); ctx.install = () => installButton();

  // Keyboard: Ctrl or Cmd+K opens the palette anywhere. "/" jumps to the page's own search box when it has
  // one, otherwise opens the palette. Neither fires while typing in a field or when a dialog is open.
  doc.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || doc.getElementById("palette")) return;
    const palette = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
    if (!palette && (e.key !== "/" || e.ctrlKey || e.metaKey)) return;
    const t = e.target as HTMLElement | null;
    if (!palette && t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    e.preventDefault();
    const box = palette ? null : doc.querySelector<HTMLInputElement>("#search, #w-search, #abx-search");
    if (box) box.focus(); else void openSearch(t && t !== doc.body ? t : null);
  });

  /** Draws the screen for a hash. Screens other than the calculators load their code on first use;
   *  the promise resolves once the screen, and anything it loads, is in place. */
  async function render(hash: string): Promise<void> {
    doc.getElementById("tour")?.dispatchEvent(new (doc.defaultView ?? globalThis).Event("tour:end")); // a new page ends the first-visit tour
    const route = decodeRoute(hash);
    recordLast(env.storage, hash);
    const mine = ++renderCount;
    pending = [];
    const TITLES: Record<string, string> = { home: "", emergency: "On the ward", calcs: "Calculators", fluids: "Fluids", about: "About", abx: "Antibiotic guide", ecg: "ECG simulator", cases: "Neurology cases", study: "Study", topic: "Learn", world: "Tour", drugs: "Drugs" };
    const title = route.view === "legal" ? ({ privacy: "Privacy policy", terms: "Terms of use", disclaimer: "Medical disclaimer" })[route.doc] : route.view === "calc" ? CALCULATORS.find((c) => c.id === route.id)!.name : route.view === "drugs" && route.mode === "page" ? route.id.replace(/-/g, " ").replace(/^./, (x) => x.toUpperCase()) : TITLES[route.view] ?? "";
    doc.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
    root.setAttribute("data-view", route.view);
    root.setAttribute("data-wmode", getMode(ctx));
    const headTitle = route.view === "home" ? (getMode(ctx) === "ward" ? "Ward round" : "Daily practice") : title;
    const frame = (view: HTMLElement) => {
      root.replaceChildren(h("a", { href: "#main", class: "skip-link", onclick: (e) => { e.preventDefault(); (doc.getElementById("main") as HTMLElement | null)?.focus(); } }, "Skip to content"), header(headTitle), rail(route.view), view, tabBar(route.view));
      view.setAttribute("tabindex", "-1");
    };
    if (route.view === "abx" || route.view === "ecg" || route.view === "cases" || route.view === "study" || route.view === "emergency" || route.view === "topic" || route.view === "calc" || route.view === "world" || route.view === "drugs" || route.view === "legal") {
      frame(h("main", { id: "main", "aria-busy": "true" }, h("p", { class: "lede" }, "Loading…")));
      let view: HTMLElement;
      try {
        view = route.view === "legal" ? (await import("./pages/legal.js")).legalPage(ctx, route.doc) : route.view === "drugs" ? (await import("./pages/drugs.js")).drugsPage(ctx, route) : route.view === "world" ? (await import("./pages/world.js")).worldPage(ctx) : route.view === "abx" ? (await import("./pages/abx.js")).abxPage(ctx, route.q) : route.view === "cases" ? (await import("./pages/cases.js")).casesPage(ctx, route.id) : route.view === "study" ? (await import("./pages/study.js")).studyPage(ctx) : route.view === "topic" ? (await import("./pages/topic.js")).topicPage(ctx, route.id) : route.view === "calc" ? (await import("./pages/calc.js")).calcPage(ctx, route.id, route.raw) : route.view === "emergency" ? (await import("./pages/emergency.js")).emergencyPage(ctx) : (await import("./pages/ecg.js")).ecgPage(ctx, route);
      } catch {
        view = h("main", { id: "main" }, h("p", { class: "warn caution", role: "alert" }, "This page could not load. Connect to the internet and reload. After that it also works offline."));
      }
      if (mine === renderCount) { frame(view); if (route.view === "emergency") doc.getElementById("em-search")?.focus(); }
      await Promise.all(pending.map((p) => p.catch(() => undefined)));
      return;
    }
    const view = route.view === "about" ? aboutPage(ctx) : route.view === "calcs" ? calcsPage(ctx) : route.view === "fluids" ? fluidsPage(ctx) : homePage(ctx);
    frame(view);
    await Promise.all(pending.map((p) => p.catch(() => undefined)));
    if (route.view === "home" && mine === renderCount && getMode(ctx) !== "ward") void import("./tour.js").then((m) => { if (mine === renderCount) m.startTour(ctx); });
  }

  return { render, openSearch };
}