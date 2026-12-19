import type { CalculatorSpec } from "../../../src/calc.js";
import type { H } from "../dom.js";
import type { Prefs } from "../model.js";

/** One card in a calculator list: name and one-line summary, linking to the calculator.
 *  With prefs, a star button sits beside the link (a sibling, so a link never holds a button). */
export function calcLink(h: H, c: CalculatorSpec, star?: { prefs: Prefs; onToggle?: (id: string, on: boolean) => void }): HTMLElement {
  const link = h("a", { href: `#/c/${c.id}`, class: "calc-link", "data-calc-link": c.id, "data-cat": c.category },
    h("span", { class: "name" }, c.name), h("span", { class: "sub" }, c.summary),
    c.review.status === "reviewed" ? null : h("span", { class: "nr" }, h("span", { "aria-hidden": "true" }, "! "), "Not reviewed"));
  if (!star) return h("li", {}, link);
  const on = star.prefs.isFavourite(c.id);
  const btn = h("button", { type: "button", class: "star", "data-star": c.id, "aria-pressed": String(on), "aria-label": `Favourite: ${c.name}` }, on ? "★" : "☆");
  btn.addEventListener("click", () => {
    const now = star.prefs.toggleFavourite(c.id);
    btn.setAttribute("aria-pressed", String(now)); btn.textContent = now ? "★" : "☆";
    star.onToggle?.(c.id, now);
  });
  return h("li", { class: "calc-card" }, link, btn);
}
