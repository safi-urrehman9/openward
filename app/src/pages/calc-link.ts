import type { CalculatorSpec } from "../../../src/calc.js";
import type { H } from "../dom.js";

/** One row in a calculator list: name and one-line summary, linking to the calculator. */
export function calcLink(h: H, c: CalculatorSpec): HTMLElement {
  return h("li", {}, h("a", { href: `#/c/${c.id}`, class: "calc-link", "data-calc-link": c.id, "data-cat": c.category },
    h("span", { class: "name" }, c.name), h("span", { class: "sub" }, c.summary)));
}
