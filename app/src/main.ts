/** Browser entry point: wires the screens to the real page, then registers the offline cache. */
import { mount } from "./ui.js";
import { showUpdateToast } from "./shell.js";

const root = document.getElementById("app")!;
let storage: Storage | null = null;
try { storage = window.localStorage; } catch { storage = null; } // private mode or blocked storage

const app = mount(root, {
  doc: document,
  storage,
  baseUrl: location.href.split("#")[0],
  replaceHash: (hash) => history.replaceState(null, "", hash),
  copy: (text) => navigator.clipboard.writeText(text),
});

/** Moving to a new screen puts focus on its content; the first load leaves it at the top, so Tab meets the skip link and the tabs first. */
// install.ts loads after the first paint so the start-up download stays inside its budget.
const installMod = import("./install.js");
let recheckInstall: () => void = () => {};
const show = (moveFocus: boolean) => { void app.render(location.hash).then(() => { void installMod.then((m) => { m.addFooter(document, h); recheckInstall(); }); window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior }); /* a new page starts at the top at once, not with a smooth scroll */ const m = document.getElementById("main") as HTMLElement | null; if (moveFocus && m && !m.contains(document.activeElement)) m.focus?.(); }); };
window.addEventListener("hashchange", () => show(true));
const h = ((tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false) { if (typeof v === "function") el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? "" : v); }
  el.append(...kids.filter((c): c is string | Node => !!c));
  return el;
}) as Parameters<typeof showUpdateToast>[1];
void installMod.then((m) => { recheckInstall = m.initInstall({ doc: document, storage, h }); recheckInstall(); void m.keepStorage(navigator); });
show(false);

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("./sw.js").then((reg) => {
    const offer = (worker: ServiceWorker) => showUpdateToast(document, h, () => worker.postMessage({ type: "SKIP_WAITING" }));
    if (reg.waiting && hadController) offer(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      worker?.addEventListener("statechange", () => { if (worker.state === "installed" && navigator.serviceWorker.controller) offer(worker); });
    });
  }).catch(() => { /* app still works online without the cache */ });
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloading) { reloading = true; location.reload(); } });
}
