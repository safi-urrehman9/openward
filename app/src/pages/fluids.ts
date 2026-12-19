/** Fluids tab: fluid and electrolyte tools in groups, plus the infusate sodium table. */
import { CALCULATORS, DISCLAIMER, type CalculatorSpec } from "../../../src/calc.js";
import type { Ctx } from "../dom.js";
import { calcLink } from "./calc-link.js";

const FLUID_GROUPS: Array<[string, string[]]> = [
  ["How much to give", ["maintenance-fluids", "burns-fluids", "lund-browder"]],
  ["Sodium and water", ["corrected-sodium", "sodium-correction", "free-water-deficit", "osmolal-gap"]],
  ["Potassium, calcium and acid-base", ["potassium-infusion", "corrected-calcium", "abg"]],
];
export function fluidsPage({ h, prefs }: Ctx): HTMLElement {
  const lnk = (c: CalculatorSpec) => calcLink(h, c, { prefs });
  const byId = (id: string) => CALCULATORS.find((c) => c.id === id);
  const infusates = byId("sodium-correction")?.inputs.find((f) => f.name === "infusate")?.options ?? [];
  const rows = infusates.map((o) => /^(.*) \((\d+)\)$/.exec(o)).filter((m): m is RegExpExecArray => m !== null);
  return h("main", { id: "main", class: "fluids-page" },
    h("h1", {}, "Fluids"),
    h("p", { class: "review" }, "Not yet reviewed by a clinician. Each tool cites NICE, MSF or the drug label it comes from; check the result against your local protocol."),
    ...FLUID_GROUPS.flatMap(([label, ids]) => [h("h2", { class: "group-label" }, label), h("ul", { class: "calcs calc-grid" }, ...ids.map(byId).filter((c): c is CalculatorSpec => !!c).map(lnk))]),
    ...(rows.length ? [h("h2", { class: "group-label" }, "Sodium in common fluids"),
      h("p", { class: "lede" }, "Sodium plus potassium per litre, as used by the sodium correction calculator."),
      h("table", { class: "fluid-table" }, h("thead", {}, h("tr", {}, h("th", {}, "Fluid"), h("th", {}, "mmol/L"))),
        h("tbody", {}, ...rows.map((m) => h("tr", {}, h("td", {}, m[1]), h("td", {}, m[2])))))] : []),
    h("p", {}, h("a", { href: "#/calcs", class: "tap" }, `All ${CALCULATORS.length} calculators`)),
    h("p", { class: "disclaimer" }, DISCLAIMER));
}
