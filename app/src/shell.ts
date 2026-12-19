/** The frame around every screen: top bar, menu, theme switch, the six tabs and the icon set. */
import type { Ctx } from "./dom.js";
import { APP_NAME, SVG_NS } from "./dom.js";

/** Inline line icons. Paths are fixed strings in this file, never anything typed or shared. */
const ICONS: Record<string, string> = {
  home: "M3.5 11 12 4l8.5 7v8.5a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z",
  cases: "M12 3.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7z M5 20.5c0-4 3-6.5 7-6.5s7 2.5 7 6.5",
  ecg: "M2 12h4l2-5 4 10 3-8 2 3h5",
  abx: "M4.9 12.1l7.2-7.2a4.6 4.6 0 0 1 6.5 6.5l-7.2 7.2a4.6 4.6 0 0 1-6.5-6.5z M8.5 8.5l7 7",
  fluids: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
  calcs: "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M8 7h8v3H8z M8 14h1 M11.5 14h1 M15 14h1 M8 17.5h1 M11.5 17.5h1 M15 17.5h1",
  emerg: "M12 3.5l9.5 16.5h-19z M12 10v4.5 M12 17.2v.3",
  menu: "M4 7h16M4 12h16M4 17h16",
  ward: "M2 12h4l2-5 4 10 3-8 2 3h5",
  study: "M5 4.5h9.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z M8 4.5V20",
  plus: "M12 6.5v11M6.5 12h11",
  search: "M10.5 4a6.5 6.5 0 1 1 0 13a6.5 6.5 0 0 1 0-13z M15.5 15.5L20 20",
};

export function makeIcon(doc: Document): Ctx["icon"] {
  return (name, cls = "icon") => {
    const svg = doc.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("class", cls); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
    const path = doc.createElementNS(SVG_NS, "path");
    path.setAttribute("d", ICONS[name]);
    svg.append(path);
    return svg;
  };
}

/** Browsers that offer to install the app fire this once; the menu shows "Install" only after it. */
interface InstallEvent extends Event { prompt(): Promise<unknown> }

/** A bar above the page when a new version of the app is waiting. Returns the bar so a test can reach it. */
export function showUpdateToast(doc: Document, h: Ctx["h"], reload: () => void): HTMLElement {
  doc.getElementById("update-toast")?.remove();
  const btn = h("button", { type: "button", class: "primary" }, "Reload");
  const close = h("button", { type: "button", "aria-label": "Not now, reload later" }, "Not now");
  const bar = h("div", { id: "update-toast", class: "toast", role: "status" }, h("span", {}, "A new version of Wardo is ready."), btn, close);
  btn.addEventListener("click", () => { btn.disabled = true; btn.textContent = "Reloading"; reload(); });
  close.addEventListener("click", () => bar.remove());
  doc.body.append(bar);
  return bar;
}

export function createShell({ doc, env, h, icon, openSearch, goMode, modeNow }: Pick<Ctx, "doc" | "env" | "h" | "icon"> & { openSearch: (opener: HTMLElement) => void; goMode: (m: "ward" | "study") => void; modeNow: () => "ward" | "study" }) {
  /** Screen look: Day (default paper), Night (warm dark) or Auto (follows the device). Kept on this device.
   *  Older versions stored "day" (Day) or "monitor" (the dark default); "day" stays Day, anything else is Auto. */
  const THEME_KEY = "ow.theme";
  type Look = "day" | "night" | "auto";
  const THEME_COLOR = { day: "#F1EDFA", night: "#14121A" };
  let lookNow: Look | null = null; // this visit's choice, used when storage is blocked
  const readLook = (): Look => {
    if (lookNow) return lookNow;
    try { const v = env.storage?.getItem(THEME_KEY); return v === "day" || v === "night" ? v : "auto"; } catch { return "auto"; }
  };
  const applyTheme = () => {
    const look = readLook(), root = doc.documentElement;
    if (look === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", look);
    // Browser chrome colour: the chosen look, or one per scheme when Auto (the two tags in index.html).
    doc.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m, i) => { m.content = look === "auto" ? (i === 0 ? THEME_COLOR.day : THEME_COLOR.night) : THEME_COLOR[look]; });
  };
  applyTheme();

  let installEvt: InstallEvent | null = null;
  const win = doc.defaultView;
  const syncInstall = () => doc.querySelectorAll<HTMLElement>(".install-btn").forEach((b) => { b.hidden = !installEvt; });
  win?.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e as InstallEvent; syncInstall(); });
  win?.addEventListener("appinstalled", () => { installEvt = null; syncInstall(); });

  const LOOKS: Array<[Look, string]> = [["day", "Day"], ["night", "Night"], ["auto", "Auto"]];
  const syncLook = () => doc.querySelectorAll<HTMLElement>(".theme-opt").forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.look === readLook())));
  /** Three buttons in one group: exactly one is pressed. */
  const themeButton = (id?: string) => {
    const group = h("div", { class: "theme-seg", role: "group", "aria-label": "Screen look", id },
      ...LOOKS.map(([look, label]) => {
        const b = h("button", { type: "button", class: "theme-opt", "data-look": look, "aria-pressed": String(readLook() === look) }, label);
        b.addEventListener("click", () => {
          lookNow = look;
          try { env.storage?.setItem(THEME_KEY, look); } catch { /* blocked: the choice lasts this visit */ }
          applyTheme(); syncLook();
        });
        return b;
      }));
    return h("div", { class: "theme-wrap" }, h("p", { class: "theme-title" }, "Screen look"), group);
  };
  const installButton = () => {
    const b = h("button", { type: "button", class: "install-btn", hidden: !installEvt }, "Install Wardo");
    b.addEventListener("click", () => { const e = installEvt; installEvt = null; syncInstall(); void e?.prompt(); });
    return b;
  };
  const menuLinks = (label: string, first = false) => h("nav", { "aria-label": label },
    first ? h("a", { href: "#/emergency", class: "menu-emerg" }, "Emergency tools") : null,
    h("a", { href: "#/study" }, "Study and review"),
    h("a", { href: "#/world" }, "Take the tour"),
    h("a", { href: "#/about" }, "About, privacy and versions"),
    h("a", { href: "#/about" }, "Use with your AI assistant"));
  const searchButton = (cls: string) => {
    const b = h("button", { type: "button", class: cls, "aria-label": "Search", "aria-keyshortcuts": "/ Control+K Meta+K" }, icon("search"), h("span", { class: "search-label" }, "Search"), h("kbd", {}, "/"));
    b.addEventListener("click", () => openSearch(b));
    return b;
  };

  function header(title = ""): HTMLElement {
    const menu = h("div", { id: "menu", class: "menu", hidden: true }, menuLinks("More", true), themeButton("theme-toggle"), installButton(),
      h("p", { class: "menu-note" }, "Free for everyone. Nothing you type leaves this device."));
    const btn = h("button", { type: "button", class: "menu-btn", "aria-label": "Menu", "aria-expanded": "false", "aria-controls": "menu", "data-tour": "menu" }, icon("menu"));
    const setOpen = (open: boolean) => { menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
    btn.addEventListener("click", () => setOpen(menu.hasAttribute("hidden")));
    menu.addEventListener("click", (e) => { if ((e.target as HTMLElement).tagName === "A") setOpen(false); });
    const esc = (e: Event) => { if ((e as KeyboardEvent).key === "Escape" && !menu.hasAttribute("hidden")) { setOpen(false); btn.focus(); } };
    menu.addEventListener("keydown", esc); btn.addEventListener("keydown", esc);
    const find = searchButton("top-search");
    find.classList.add("icon-btn");
    return h("header", { class: "top" },
      h("a", { href: "#/", class: "brand-link", "aria-label": `${APP_NAME} home` },
        h("span", { class: "mark" }, icon("plus")),
        h("span", { class: "brand-text" }, h("span", { class: "brand" }, APP_NAME), h("span", { class: "tagline" }, title || "Free clinical tools, offline"))),
      h("div", { class: "top-actions" }, h("a", { href: "#/emergency", class: "top-emerg", "data-emerg": "top" }, icon("emerg"), h("span", {}, "Emergency")), find, btn), menu);
  }

  const TABS: Array<[string, string, string]> = [["home", "#/", "Home"], ["cases", "#/cases", "Cases"], ["ecg", "#/ecg", "ECG"], ["abx", "#/abx", "Antibiotics"], ["fluids", "#/fluids", "Fluids"], ["calcs", "#/calcs", "Calculators"]];
  const activeTab = (view: string) => (view === "calc" ? "calcs" : view === "drugs" ? "abx" : view);
  /** Phone bar: three round-edged tabs. Ward and Study are the two halves of Home (the same switch as on Home); Search opens the palette. */
  function tabBar(view: string): HTMLElement {
    const mode = modeNow();
    const wardOn = view === "emergency" || (view === "home" && mode === "ward");
    const studyOn = !wardOn && view !== "search";
    const tab = (key: string, label: string, on: boolean) => {
      const el = h("a", { href: "#/", class: "tab", "data-tab": key, "aria-current": on ? "page" : undefined }, icon(key === "ward" ? "ward" : "study"), h("span", {}, label));
      el.addEventListener("click", (e) => { e.preventDefault(); goMode(key as "ward" | "study"); });
      return el;
    };
    const find = h("button", { type: "button", class: "tab", "data-tab": "search", "aria-label": "Search", "aria-keyshortcuts": "/ Control+K Meta+K" }, icon("search"), h("span", {}, "Search"));
    find.addEventListener("click", () => openSearch(find));
    return h("nav", { class: "tabs", "aria-label": "Sections" }, tab("ward", "Ward", wardOn), find, tab("study", "Study", studyOn));
  }

  /** The left rail, shown from 1024 px instead of the top bar and the bottom tabs. */
  function rail(view: string): HTMLElement {
    const active = activeTab(view);
    const more = h("div", { class: "rail-more", id: "rail-more", hidden: true }, menuLinks("More"), themeButton(), installButton(),
      h("p", { class: "menu-note" }, "Free for everyone. Nothing you type leaves this device."));
    const menuBtn = h("button", { type: "button", class: "rail-menu", "aria-expanded": "false", "aria-controls": "rail-more", "data-tour": "menu" }, icon("menu"), h("span", {}, "Menu"));
    menuBtn.addEventListener("click", () => { const open = more.hasAttribute("hidden"); more.hidden = !open; menuBtn.setAttribute("aria-expanded", String(open)); });
    more.addEventListener("click", (e) => { if ((e.target as HTMLElement).tagName === "A") { more.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); } });
    const esc = (e: Event) => { if ((e as KeyboardEvent).key === "Escape" && !more.hasAttribute("hidden")) { more.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); menuBtn.focus(); } };
    more.addEventListener("keydown", esc); menuBtn.addEventListener("keydown", esc);
    return h("aside", { class: "rail", "aria-label": `${APP_NAME} sidebar` },
      h("a", { href: "#/", class: "brand-link", "aria-label": `${APP_NAME} home` },
        h("span", { class: "mark" }, icon("plus")), h("span", { class: "brand" }, APP_NAME)),
      h("a", { href: "#/emergency", class: "rail-emerg", "data-emerg": "rail", "aria-current": view === "emergency" ? "page" : undefined }, icon("emerg"), h("span", {}, "Emergency")),
      searchButton("rail-search"),
      h("nav", { class: "rail-tabs", "aria-label": "Main" }, ...TABS.map(([key, href, label]) =>
        h("a", { href, class: "rail-tab", "data-tab": key, "aria-current": key === active ? "page" : undefined }, icon(key), h("span", {}, label)))),
      h("div", { class: "rail-foot" }, more, menuBtn));
  }

  return { header, tabBar, rail, themeButton, installButton };
}
