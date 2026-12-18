/** Add to Home Screen: the install banner (Android, desktop Chrome), the iPhone how-to card, the quiet request to keep
 *  storage, and the footer links to the legal pages. Nothing here is shown on the Emergency screen or in an installed app. */
import type { H } from "./dom.js";

const SVG_NS = "http://www.w3.org/2000/svg";
export const INSTALL_KEY = "ow.install";
const DAY = 86_400_000;
/** A new visit starts after this long away; reloads and tab switches inside it do not count. */
const VISIT_GAP = 30 * 60_000;
/** After "Not now" the banner stays away this long. The iPhone card is a one-time hint, so it stays away for a year. */
export const DISMISS_DAYS = { banner: 30, ios: 365 } as const;
/** Visits needed before anything is offered: never on the first. */
export const MIN_VISITS = 2;

interface State { n: number; last: number; dismissed?: number }
type Store = Pick<Storage, "getItem" | "setItem"> | null;
interface InstallEvent extends Event { prompt(): Promise<{ outcome?: string } | void> }

function read(store: Store): State {
  try {
    const v = JSON.parse(store?.getItem(INSTALL_KEY) ?? "null") as Partial<State> | null;
    if (v && typeof v.n === "number" && typeof v.last === "number") return { n: v.n, last: v.last, dismissed: typeof v.dismissed === "number" ? v.dismissed : undefined };
  } catch { /* unreadable: start again */ }
  return { n: 0, last: 0 };
}
function write(store: Store, s: State): void { try { store?.setItem(INSTALL_KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }

/** Counts this load as a visit when the last one was more than half an hour ago. Returns the new state. */
export function recordVisit(store: Store, now: number): State {
  const s = read(store);
  if (s.n === 0 || now - s.last > VISIT_GAP) s.n += 1;
  s.last = now;
  write(store, s);
  return s;
}

export type Platform = "prompt" | "ios" | "none";
/** True on iPhone and iPad Safari. Other iOS browsers (Chrome, Firefox, Edge) have different menus, so they get no card. */
export function isIosSafari(ua: string, maxTouchPoints = 0): boolean {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1);
  return ios && /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
}
export function isStandalone(win: Window): boolean {
  const mm = (q: string) => !!win.matchMedia?.(q).matches;
  return mm("(display-mode: standalone)") || mm("(display-mode: fullscreen)") || mm("(display-mode: minimal-ui)") || (win.navigator as Navigator & { standalone?: boolean }).standalone === true;
}
/** Whether an offer may show now: enough visits, not dismissed recently, and not on the Emergency screen. */
export function mayOffer(s: State, kind: "banner" | "ios", route: string, now: number): boolean {
  if (route.startsWith("#/emergency")) return false;
  if (s.n < MIN_VISITS) return false;
  return !(s.dismissed !== undefined && now - s.dismissed < DISMISS_DAYS[kind] * DAY);
}

/** The Share icon of iOS Safari: a square open at the top with an arrow rising out of it. Fixed paths. */
export function shareIcon(doc: Document): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("class", "icon share-icon"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
  const p = doc.createElementNS(SVG_NS, "path");
  p.setAttribute("d", "M12 15V3.5 M8 7l4-3.8L16 7 M8.5 10H6.5a1 1 0 0 0-1 1v8.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1h-2");
  svg.append(p);
  return svg;
}

export function footer(h: H): HTMLElement {
  return h("footer", { class: "site-foot", id: "site-foot" },
    h("nav", { "aria-label": "Legal" },
      h("a", { href: "./privacy/" }, "Privacy"), h("a", { href: "./terms/" }, "Terms"), h("a", { href: "./disclaimer/" }, "Medical disclaimer")));
}
/** Puts the footer at the bottom of Home and About, once. Called after each render. */
export function addFooter(doc: Document, h: H): void {
  const view = doc.getElementById("app")?.getAttribute("data-view");
  const main = doc.getElementById("main");
  if (!main || doc.getElementById("site-foot") || (view !== "home" && view !== "about")) return;
  main.append(footer(h));
}

export interface InstallOptions { doc: Document; storage: Store; h: H; now?: () => number }

/** Wires the offer. Returns a function that re-checks the current route (called on every hash change). */
export function initInstall({ doc, storage, h, now = Date.now }: InstallOptions): () => void {
  const win = doc.defaultView!;
  const state = recordVisit(storage, now());
  let evt: InstallEvent | null = null;
  let bar: HTMLElement | null = null;
  const ios = isIosSafari(win.navigator.userAgent, win.navigator.maxTouchPoints);

  const close = (remember: boolean) => {
    bar?.remove(); bar = null;
    if (remember) { state.dismissed = now(); write(storage, state); }
  };
  const mount = (kind: "banner" | "ios"): HTMLElement => {
    const notNow = h("button", { type: "button", class: "install-later" }, "Not now");
    notNow.addEventListener("click", () => close(true));
    if (kind === "ios") {
      return h("section", { id: "install-offer", class: "install install-ios", "aria-labelledby": "install-h", "data-kind": "ios" },
        h("h2", { id: "install-h" }, "Add OpenWard to your Home Screen"),
        h("p", { class: "install-sub" }, "It then opens like an app and works without signal."),
        h("ol", { class: "install-steps" },
          h("li", {}, "Tap Share ", h("span", { class: "share-wrap" }, shareIcon(doc), h("span", { class: "visually-hidden" }, "(the square with an arrow)")), " in the Safari toolbar."),
          h("li", {}, "Scroll down and tap Add to Home Screen."),
          h("li", {}, "Tap Add.")),
        notNow);
    }
    const go = h("button", { type: "button", class: "primary install-go" }, "Install");
    go.addEventListener("click", () => {
      const e = evt; evt = null;
      close(false);
      void e?.prompt()?.then((r) => { if (r && r.outcome === "dismissed") { state.dismissed = now(); write(storage, state); } }, () => undefined);
    });
    return h("section", { id: "install-offer", class: "install", "aria-labelledby": "install-h", "data-kind": "banner" },
      h("div", { class: "install-text" }, h("h2", { id: "install-h" }, "Keep OpenWard on your phone"), h("p", { class: "install-sub" }, "Opens from your home screen and works without signal.")),
      h("div", { class: "install-actions" }, go, notNow));
  };
  const check = () => {
    const route = win.location.hash;
    if (isStandalone(win)) { close(false); return; }
    const kind = ios ? "ios" : evt ? "banner" : null;
    if (!kind || !mayOffer(state, kind, route, now())) { if (bar) close(false); return; }
    if (bar) return;
    bar = mount(kind);
    doc.body.append(bar);
  };
  win.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); evt = e as InstallEvent; check(); });
  win.addEventListener("appinstalled", () => { evt = null; close(false); });
  win.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", check);
  check();
  return check;
}

/** Asks the browser not to clear this app's storage under pressure (favourites, study progress). No prompt appears; the browser decides. */
export async function keepStorage(nav: Navigator): Promise<boolean> {
  try {
    if (!nav.storage?.persist) return false;
    if (await nav.storage.persisted?.()) return true;
    return await nav.storage.persist();
  } catch { return false; }
}
