/**
 * On the ward: the screen for seconds, one hand and a stressed mind. A search box that is focused on open,
 * then large tiles for the time-critical tools that already exist. Nothing typed here is stored.
 * Home reuses the same tiles in its "On the ward" mode.
 */
import { CALCULATORS, DISCLAIMER } from "../../../src/calc.js";
import { search } from "../model.js";
import type { Ctx } from "../dom.js";

interface Tile { id?: string; href?: string; label: string }
interface Group { title: string; tiles: Tile[] }

/** Calculator tiles are listed by real id and skipped when an id is missing. Groups follow the app's own
 *  calculator categories (stroke, neurology, critical care, acid-base, fluids and electrolytes, toxicology). */
export const EMERGENCY_GROUPS: Group[] = [
  { title: "Stroke", tiles: [{ id: "nihss", label: "NIHSS" }, { id: "thrombolysis-checklist", label: "Thrombolysis checklist" }, { id: "tenecteplase-stroke", label: "Tenecteplase (TNK) dose" }, { id: "alteplase-stroke", label: "Alteplase dose" }] },
  { title: "Coma and seizures", tiles: [{ id: "gcs", label: "GCS" }, { id: "status-epilepticus", label: "Status epilepticus" }, { id: "icp-osmotherapy", label: "ICP osmotherapy" }] },
  { title: "Sepsis and deterioration", tiles: [{ id: "qsofa", label: "qSOFA" }, { id: "news2", label: "NEWS2" }, { id: "burns-fluids", label: "Burns fluids" }] },
  { title: "Acid-base, fluids and electrolytes", tiles: [{ id: "abg", label: "ABG interpretation" }, { id: "potassium-infusion", label: "Potassium infusion" }, { id: "sodium-correction", label: "Sodium correction" }] },
  { title: "Envenoming", tiles: [{ id: "snakebite-asv", label: "Snake-bite ASV" }] },
  { title: "Guides", tiles: [{ href: "#/abx", label: "Antibiotic regimens" }, { href: "#/ecg", label: "ECG strips" }] },
];

/** Every tile that resolves to a real calculator or a fixed guide route. */
export function emergencyTiles(): Array<{ group: string; href: string; label: string }> {
  const out: Array<{ group: string; href: string; label: string }> = [];
  for (const g of EMERGENCY_GROUPS) for (const t of g.tiles) {
    if (t.id) { if (CALCULATORS.some((c) => c.id === t.id)) out.push({ group: g.title, href: `#/c/${t.id}`, label: t.label }); }
    else if (t.href) out.push({ group: g.title, href: t.href, label: t.label });
  }
  return out;
}

/** The tile grid, one labelled list per group. */
export function tileBlock(ctx: Ctx, compact = false): HTMLElement {
  const { h } = ctx;
  const all = emergencyTiles();
  const titles = [...new Set(all.map((t) => t.group))];
  return h("div", { class: compact ? "em-block compact" : "em-block" }, ...titles.flatMap((title, i) => {
    const hid = `em-g-${compact ? "c" : "p"}-${i}`;
    return [h("h2", { class: "em-group", id: hid }, title),
      h("ul", { class: "em-tiles", "aria-labelledby": hid }, ...all.filter((t) => t.group === title).map((t) =>
        h("li", {}, h("a", { href: t.href, class: "em-tile", "data-em": t.href }, h("span", {}, t.label)))))];
  }));
}

/** The six tools Home shows on the ward, in the order a stroke, coma or sepsis call needs them. */
export const URGENT_IDS = ["nihss", "gcs", "status-epilepticus", "thrombolysis-checklist", "qsofa", "news2"];

/** Home's short list: the urgent tiles that exist, then a link to every emergency tool. */
export function urgentBlock(ctx: Ctx): HTMLElement {
  const { h } = ctx;
  const tiles = URGENT_IDS.flatMap((id) => emergencyTiles().filter((t) => t.href === `#/c/${id}`));
  return h("div", { class: "em-block compact urgent" },
    h("h2", { class: "em-group", id: "em-urgent-h" }, "Most urgent"),
    h("ul", { class: "em-tiles", "aria-labelledby": "em-urgent-h" }, ...tiles.map((t) => h("li", {}, h("a", { href: t.href, class: "em-tile", "data-em": t.href }, h("span", {}, t.label))))),
    h("a", { href: "#/emergency", class: "em-all", id: "em-all" }, h("span", {}, "All emergency tools"), h("span", { "aria-hidden": "true" }, "\u203a")));
}

/** The last three tools opened (calculator ids only, from the same list Home and search use). Empty on a first visit. */
export function lastUsed(ctx: Ctx): HTMLElement {
  const { h, prefs } = ctx;
  const items = prefs.recent().slice(0, 3).flatMap((id) => { const c = CALCULATORS.find((x) => x.id === id); return c ? [c] : []; });
  return h("section", { class: "em-last", id: "em-last", "aria-labelledby": "em-last-h" },
    h("h2", { class: "em-group", id: "em-last-h" }, "Last used"),
    items.length
      ? h("ul", { class: "em-tiles" }, ...items.map((c) => h("li", {}, h("a", { href: `#/c/${c.id}`, class: "em-tile", "data-em": `#/c/${c.id}` }, h("span", {}, c.name.replace(/ \(.*\)$/, ""))))))
      : h("p", { class: "em-empty" }, "Tools you open appear here. Pick one below to start."));
}

/** Ward or Study, kept on this device. Study when nothing is saved. */
export const MODE_KEY = "ow.mode";
export type Mode = "ward" | "study";
const session = new WeakMap<Document, Mode>();
export function getMode(ctx: Ctx): Mode {
  const mem = session.get(ctx.doc);
  if (mem) return mem;
  try { return ctx.env.storage?.getItem(MODE_KEY) === "ward" ? "ward" : "study"; } catch { return "study"; }
}
export function setMode(ctx: Ctx, m: Mode): void {
  session.set(ctx.doc, m);
  try { ctx.env.storage?.setItem(MODE_KEY, m); } catch { /* blocked: the choice lasts this visit */ }
}

export function emergencyPage(ctx: Ctx): HTMLElement {
  const { h } = ctx;
  const results = h("div", { id: "em-results", "aria-live": "polite" });
  const tiles = tileBlock(ctx);
  const last = lastUsed(ctx);
  const box = h("input", { type: "search", id: "em-search", class: "em-search", placeholder: "Search a tool, drug or regimen", "aria-label": "Search tools, drugs and regimens", autocomplete: "off", spellcheck: "false", enterkeyhint: "search" });
  const hits = (q: string) => {
    const found = search(q).slice(0, 8);
    return found.length ? h("ul", { class: "em-tiles em-list" }, ...found.map((c) => h("li", {}, h("a", { href: `#/c/${c.id}`, class: "em-tile row", "data-em": `#/c/${c.id}` }, h("span", {}, c.name.replace(/ \(.*\)$/, ""))))))
      : h("p", { class: "lede" }, "No tool matches. Try a drug or a regimen in the full search.");
  };
  let seq = 0;
  box.addEventListener("input", () => {
    const q = box.value.trim().slice(0, 100);
    const mine = ++seq;
    tiles.hidden = !!q; last.hidden = !!q;
    if (!q) { results.replaceChildren(); return; }
    results.replaceChildren(hits(q));
    void import("../palette.js").then((m) => {
      if (mine !== seq) return;
      const more = m.findAll(q).filter((x) => x.group !== "Calculators").slice(0, 6);
      if (more.length) results.append(h("ul", { class: "em-tiles em-list" }, ...more.map((x) => h("li", {}, h("a", { href: x.href, class: "em-tile row", "data-em": x.href }, h("span", {}, x.label), h("small", {}, x.sub))))));
    });
  });
  return h("main", { id: "main", class: "emergency" },
    h("h1", {}, "On the ward"),
    box, results, last, tiles,
    h("p", { class: "em-note" }, "Nothing you enter here is saved. It clears when you reload."),
    h("p", { class: "disclaimer" }, DISCLAIMER));
}
