/** Calculators tab: search box, favourites, recent and the system groups. */
import { CALCULATORS, type CalculatorSpec } from "../../../src/calc.js";
import type { Ctx } from "../dom.js";
import { CATEGORY_LABELS, search } from "../model.js";
import { calcLink } from "./calc-link.js";

export function calcsPage({ h, prefs }: Ctx): HTMLElement {
  const lnk = (c: CalculatorSpec) => calcLink(h, c);
  const list = h("div", { id: "calcs-list" });
  const fill = (q: string) => {
    list.replaceChildren();
    if (q.trim()) {
      const found = search(q);
      list.append(h("h2", { class: "group-label" }, found.length ? `${found.length} match${found.length === 1 ? "" : "es"}` : "No matches"),
        found.length ? h("ul", { class: "calcs" }, ...found.map(lnk)) : h("p", {}, "Try a drug, a score or an organ, for example phenytoin, eGFR or snake."));
      return;
    }
    const byId = (ids: string[]) => ids.map((id) => CALCULATORS.find((c) => c.id === id)!).filter(Boolean);
    const favs = byId(prefs.favourites()), recent = byId(prefs.recent()).filter((c) => !prefs.isFavourite(c.id));
    if (favs.length) list.append(h("h2", { class: "group-label" }, "Favourites"), h("ul", { class: "calcs" }, ...favs.map(lnk)));
    if (recent.length) list.append(h("h2", { class: "group-label" }, "Recent"), h("ul", { class: "calcs" }, ...recent.map(lnk)));
    for (const [cat, label] of Object.entries(CATEGORY_LABELS)) {
      const cs = CALCULATORS.filter((c) => c.category === cat);
      if (cs.length) list.append(h("h2", { class: "group-label", "data-cat": cat }, label), h("ul", { class: "calcs" }, ...cs.map(lnk)));
    }
  };
  const box = h("input", { type: "search", id: "search", placeholder: "Search: phenytoin, eGFR, snake…", "aria-label": "Search calculators", autocomplete: "off",
    oninput: (e) => fill((e.target as HTMLInputElement).value) });
  fill("");
  return h("main", { id: "main", class: "tools" },
    h("h1", {}, "Calculators"),
    h("p", { class: "lede" }, `${CALCULATORS.length} scores and doses, grouped by system. Each one lists the source behind its numbers.`),
    box, h("p", { class: "keyhint" }, "Press / to search"), list);
}
