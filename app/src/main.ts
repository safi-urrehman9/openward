/** Browser entry point: wires the screens to the real page, then registers the offline cache. */
import { mount } from "./ui.js";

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

const show = () => { void app.render(location.hash).then(() => { window.scrollTo(0, 0); (document.getElementById("main") as HTMLElement | null)?.focus?.(); }); };
window.addEventListener("hashchange", show);
show();

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("./sw.js").catch(() => { /* app still works online without the cache */ });
}
