/** Calculators tab: filter box, category chips, favourites and recent pinned on top, then the system groups. */
import { CALCULATORS, type CalculatorSpec } from "../../../src/calc.js";
import type { Ctx } from "../dom.js";
import { CATEGORY_LABELS, search } from "../model.js";
import { calcLink } from "./calc-link.js";

export function calcsPage({ h, prefs }: Ctx): HTMLElement {
  let cat = "";
  let query = "";
  const list = h("div", { id: "calcs-list" });
  const inCat = (c: CalculatorSpec) => !cat || c.category === cat;
  const fill = (focusStar?: string) => {
    const lnk = (c: CalculatorSpec) => calcLink(h, c, { prefs, onToggle: (id) => fill(id) });
    const grid = (cs: CalculatorSpec[]) => h("ul", { class: "calcs calc-grid" }, ...cs.map(lnk));
    list.replaceChildren();
    if (query.trim()) {
      const found = search(query).filter(inCat);
      list.append(h("h2", { class: "group-label", role: "status" }, found.length ? `${found.length} match${found.length === 1 ? "" : "es"}` : "No matches"),
        found.length ? grid(found) : h("p", {}, "Try a drug, a score or a condition, for example phenytoin, eGFR or snake."));
    } else {
      const byId = (ids: string[]) => ids.map((id) => CALCULATORS.find((c) => c.id === id)!).filter(Boolean).filter(inCat);
      const favs = byId(prefs.favourites()), recent = byId(prefs.recent()).filter((c) => !prefs.isFavourite(c.id));
      if (favs.length) list.append(h("h2", { class: "group-label", "data-group": "favourites" }, "Favourites"), grid(favs));
      if (recent.length) list.append(h("h2", { class: "group-label", "data-group": "recent" }, "Recent"), grid(recent));
      for (const [k, label] of Object.entries(CATEGORY_LABELS)) {
        const cs = CALCULATORS.filter((c) => c.category === k && inCat(c));
        if (cs.length) list.append(h("h2", { class: "group-label", "data-cat": k }, label), grid(cs));
      }
    }
    if (focusStar) (list.querySelector(`[data-star="${focusStar}"]`) as HTMLElement | null)?.focus();
  };

  const chips = h("div", { class: "cat-chips", role: "group", "aria-label": "Filter by system" });
  const chipFor = (key: string, label: string) => {
    const b = h("button", { type: "button", class: "cat-chip", "data-chip": key, "aria-pressed": String(key === cat) }, label);
    b.addEventListener("click", () => {
      cat = key;
      chips.querySelectorAll(".cat-chip").forEach((e) => e.setAttribute("aria-pressed", String(e.getAttribute("data-chip") === key)));
      fill();
    });
    return b;
  };
  chips.append(chipFor("", "All"), ...Object.entries(CATEGORY_LABELS).filter(([k]) => CALCULATORS.some((c) => c.category === k)).map(([k, l]) => chipFor(k, l)));

  const box = h("input", { type: "search", id: "search", placeholder: "Search: phenytoin, eGFR, snake…", "aria-label": "Search calculators", autocomplete: "off",
    oninput: (e) => { query = (e.target as HTMLInputElement).value; fill(); } });
  fill();
  return h("main", { id: "main", class: "tools calcs-page" },
    h("h1", {}, "Calculators"),
    h("p", { class: "lede" }, `${CALCULATORS.length} scores and doses, grouped by system. Each one lists the source behind its numbers.`),
    h("div", { class: "calc-filter" }, box, h("p", { class: "keyhint" }, "Press / to search"), chips), list);
}
