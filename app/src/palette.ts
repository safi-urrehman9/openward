/**
 * The search palette: one modal box that finds calculators, drugs, antibiotic regimens, cases and rhythms.
 * It reuses the search functions the pages already use and adds no data. Loaded on first use.
 */
import type { Ctx } from "./dom.js";
import { CALCULATORS } from "../../src/calc.js";
import { search, CATEGORY_LABELS } from "./model.js";
import { searchDrugs } from "../../src/modules/clinical/drugs/index.js";
import { searchGuide } from "../../src/modules/clinical/guides/antibiotics.js";
import { NEURO_CASES } from "../../src/modules/clinical/cases/neuro.js";
import { RHYTHMS } from "../../src/modules/clinical/ecg/generator.js";
import { RHYTHM_NAMES } from "../../src/modules/clinical/ecg/reader.js";

export interface Hit { group: string; label: string; sub: string; href: string }
const PER_GROUP = 5;
export const GROUPS = ["Calculators", "Drugs", "Regimens", "Cases", "Rhythms"] as const;

const cap = (s: string) => `${s[0].toUpperCase()}${s.slice(1)}`;
const regimenQuery = (text: string) => { let q = ""; for (const w of text.replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter(Boolean)) { if ((q + " " + w).trim().length > 60) break; q = (q + " " + w).trim(); } return q; };

/** Matches for a typed query, grouped in the order above, at most five per group. */
export function findAll(q: string): Hit[] {
  const query = q.trim().slice(0, 100);
  if (!query) return [];
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const out: Hit[] = [];
  for (const c of search(query).slice(0, PER_GROUP)) out.push({ group: "Calculators", label: c.name, sub: CATEGORY_LABELS[c.category] ?? c.category, href: `#/c/${c.id}` });
  for (const d of searchDrugs(query).slice(0, PER_GROUP)) out.push({ group: "Drugs", label: d.name, sub: d.class, href: `#/drugs/${d.id}` });
  for (const r of searchGuide(query).slice(0, PER_GROUP)) out.push({ group: "Regimens", label: r.condition, sub: r.section, href: `#/abx?q=${encodeURIComponent(regimenQuery(r.condition))}` });
  for (const c of NEURO_CASES.filter((k) => words.every((w) => `${k.title} ${k.stem.join(" ")}`.toLowerCase().includes(w))).slice(0, PER_GROUP))
    out.push({ group: "Cases", label: c.title, sub: `${cap(c.level)} neurology case`, href: `#/cases/${c.id}` });
  for (const r of RHYTHMS.filter((x) => words.every((w) => `${RHYTHM_NAMES[x]} ${x}`.toLowerCase().includes(w))).slice(0, PER_GROUP))
    out.push({ group: "Rhythms", label: RHYTHM_NAMES[r], sub: "Open in the ECG simulator", href: `#/ecg?rhythm=${r}` });
  return out;
}

/** Shown before anything is typed: calculators opened lately, then fixed starting points. */
export function emptyHits(recent: string[]): Hit[] {
  const out: Hit[] = [{ group: "Suggestions", label: "Emergency: on the ward", sub: "GCS, NIHSS, thrombolysis, status epilepticus and more", href: "#/emergency" }];
  for (const id of recent.slice(0, 5)) { const c = CALCULATORS.find((x) => x.id === id); if (c) out.push({ group: "Recent", label: c.name, sub: CATEGORY_LABELS[c.category] ?? c.category, href: `#/c/${c.id}` }); }
  for (const id of ["gcs", "nihss", "curb65"]) { const c = CALCULATORS.find((x) => x.id === id); if (c) out.push({ group: "Suggestions", label: c.name, sub: CATEGORY_LABELS[c.category] ?? c.category, href: `#/c/${c.id}` }); }
  out.push({ group: "Suggestions", label: "Antibiotic guide", sub: "Regimens by condition", href: "#/abx" },
    { group: "Suggestions", label: "ECG simulator", sub: "Rhythms and strips", href: "#/ecg" },
    { group: "Suggestions", label: "Neurology cases", sub: "Practise with a case", href: "#/cases" });
  return out;
}

export function openPalette(ctx: Ctx, opener?: HTMLElement | null): void {
  const { doc, h, prefs } = ctx;
  if (doc.getElementById("palette")) return;
  const returnTo = opener ?? (doc.activeElement as HTMLElement | null);
  const app = doc.getElementById("app");
  const input = h("input", { type: "search", id: "palette-input", class: "palette-input", role: "combobox", "aria-expanded": "true", "aria-controls": "palette-list", "aria-autocomplete": "list", "aria-label": "Search calculators, drugs, regimens, cases and rhythms", placeholder: "Search calculators, drugs, regimens…", autocomplete: "off", spellcheck: "false" });
  const list = h("div", { id: "palette-list", class: "palette-list", role: "listbox", "aria-label": "Results" });
  const status = h("p", { class: "visually-hidden", role: "status", "aria-live": "polite" });
  const closeBtn = h("button", { type: "button", class: "palette-close", "aria-label": "Close search" }, "Esc");
  const box = h("div", { class: "palette", id: "palette", role: "dialog", "aria-modal": "true", "aria-label": "Search" },
    h("div", { class: "palette-head" }, input, closeBtn), list, status);
  const scrim = h("div", { class: "palette-scrim" }, box);
  let options: HTMLElement[] = [];
  let active = -1;

  const setActive = (i: number) => {
    if (!options.length) { active = -1; input.removeAttribute("aria-activedescendant"); return; }
    active = (i + options.length) % options.length;
    options.forEach((o, n) => o.setAttribute("aria-selected", String(n === active)));
    input.setAttribute("aria-activedescendant", options[active].id);
    options[active].scrollIntoView?.({ block: "nearest" });
  };
  const close = () => {
    scrim.remove(); app?.removeAttribute("inert"); doc.removeEventListener("keydown", onDoc, true);
    if (returnTo && returnTo.isConnected) returnTo.focus(); else (doc.getElementById("main") as HTMLElement | null)?.focus?.();
  };
  const go = (href: string) => { close(); doc.defaultView!.location.hash = href; };

  const draw = () => {
    const q = input.value.trim();
    const hits = q ? findAll(q) : emptyHits(prefs.recent());
    list.replaceChildren(); options = [];
    if (q && !hits.length) {
      list.append(h("p", { class: "palette-empty" }, `Nothing matches “${q.slice(0, 40)}”. Try a score, a drug or a condition.`));
      status.textContent = "No results";
    } else {
      const order = q ? [...GROUPS] : ["Recent", "Suggestions"];
      for (const g of order) {
        const rows = hits.filter((x) => x.group === g);
        if (!rows.length) continue;
        const gid = `palette-g-${g}`;
        list.append(h("div", { role: "group", "aria-labelledby": gid },
          h("p", { class: "palette-group", id: gid }, g),
          ...rows.map((r) => {
            const a = h("a", { href: r.href, role: "option", id: `palette-o-${options.length}`, class: "palette-opt", "aria-selected": "false" },
              h("span", { class: "name" }, r.label), h("span", { class: "sub" }, r.sub));
            a.addEventListener("click", (e) => { e.preventDefault(); go(r.href); });
            options.push(a);
            return a;
          })));
      }
      status.textContent = q ? `${options.length} result${options.length === 1 ? "" : "s"}` : "";
    }
    setActive(options.length ? 0 : -1);
  };

  input.addEventListener("input", draw);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
    else if (e.key === "Home" && options.length && input.value === "") { e.preventDefault(); setActive(0); }
    else if (e.key === "Enter" && options[active]) { e.preventDefault(); go(options[active].getAttribute("href")!); }
  });
  closeBtn.addEventListener("click", close);
  scrim.addEventListener("click", (e) => { if (e.target === scrim) close(); });
  // Escape closes; Tab stays inside the dialog (input and close button).
  function onDoc(e: KeyboardEvent) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key !== "Tab") return;
    // Result links are reached with the arrow keys, so Tab only moves between the box and the button.
    const ring: HTMLElement[] = [input, closeBtn];
    const at = ring.indexOf(doc.activeElement as HTMLElement);
    e.preventDefault();
    ring[at === -1 ? 0 : e.shiftKey ? (at + ring.length - 1) % ring.length : (at + 1) % ring.length].focus();
  }
  doc.addEventListener("keydown", onDoc, true);
  doc.body.append(scrim);
  app?.setAttribute("inert", "");
  draw();
  input.focus();
}
