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
  menu: "M4 7h16M4 12h16M4 17h16",
  plus: "M12 6.5v11M6.5 12h11",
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

export function createShell({ doc, env, h, icon }: Pick<Ctx, "doc" | "env" | "h" | "icon">) {
  /** Light screens (Daylight) is a choice kept on this device; the default is the Monitor look. */
  const THEME_KEY = "ow.theme";
  let themeNow: boolean | null = null; // this visit's choice, used when storage is blocked
  const lightOn = () => { if (themeNow !== null) return themeNow; try { return env.storage?.getItem(THEME_KEY) === "day"; } catch { return false; } };
  const applyTheme = () => { if (lightOn()) doc.documentElement.setAttribute("data-theme", "day"); else doc.documentElement.removeAttribute("data-theme"); };
  applyTheme();

  function header(): HTMLElement {
    const menu = h("div", { id: "menu", class: "menu", hidden: true },
      h("nav", { "aria-label": "More" },
        h("a", { href: "#/study" }, "Study and review"),
        h("a", { href: "#/world" }, "Take the tour"),
        h("a", { href: "#/about" }, "About, privacy and versions"),
        h("a", { href: "#/about" }, "Use with your AI assistant")));
    const theme = h("button", { type: "button", id: "theme-toggle", "aria-pressed": String(lightOn()) }, lightOn() ? "Light screens: on" : "Light screens: off");
    theme.addEventListener("click", () => {
      const on = !lightOn();
      themeNow = on;
      try { env.storage?.setItem(THEME_KEY, on ? "day" : "monitor"); } catch { /* blocked: the choice lasts this visit */ }
      applyTheme();
      theme.setAttribute("aria-pressed", String(on)); theme.textContent = on ? "Light screens: on" : "Light screens: off";
    });
    menu.append(theme, h("p", { class: "menu-note" }, "Free for everyone. Nothing you type leaves this device."));
    const btn = h("button", { type: "button", class: "menu-btn", "aria-label": "Menu", "aria-expanded": "false", "aria-controls": "menu" }, icon("menu"));
    const setOpen = (open: boolean) => { menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
    btn.addEventListener("click", () => setOpen(menu.hasAttribute("hidden")));
    menu.addEventListener("click", (e) => { if ((e.target as HTMLElement).tagName === "A") setOpen(false); });
    menu.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Escape") { setOpen(false); btn.focus(); } });
    return h("header", { class: "top" },
      h("a", { href: "#/", class: "brand-link", "aria-label": `${APP_NAME} home` },
        h("span", { class: "mark" }, icon("plus")),
        h("span", { class: "brand-text" }, h("span", { class: "brand" }, APP_NAME), h("span", { class: "tagline" }, "Free clinical tools, offline"))),
      btn, menu);
  }

  const TABS: Array<[string, string, string]> = [["home", "#/", "Home"], ["cases", "#/cases", "Cases"], ["ecg", "#/ecg", "ECG"], ["abx", "#/abx", "Antibiotics"], ["fluids", "#/fluids", "Fluids"], ["calcs", "#/calcs", "Calculators"]];
  function tabBar(view: string): HTMLElement {
    const active = view === "calc" ? "calcs" : view === "drugs" ? "abx" : view;
    return h("nav", { class: "tabs", "aria-label": "Sections" }, ...TABS.map(([key, href, label]) =>
      h("a", { href, class: "tab", "data-tab": key, "aria-current": key === active ? "page" : undefined }, icon(key), h("span", {}, label))));
  }

  return { header, tabBar };
}
