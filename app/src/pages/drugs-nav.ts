/** The Antibiotics tab's segmented control, shared by the four views. Routes are the 0.9 routes, unchanged. */
import type { Ctx } from "../dom.js";

export type AbxView = "drugs" | "regimens" | "compare" | "quiz";
const VIEWS: Array<[AbxView, string, string]> = [["drugs", "#/drugs", "Drugs"], ["regimens", "#/abx", "Regimens"], ["compare", "#/drugs/compare", "Compare"], ["quiz", "#/drugs/quiz", "Quiz"]];

export function abxSegmented({ h }: Ctx, active: AbxView): HTMLElement {
  return h("nav", { class: "seg", id: "abx-seg", "aria-label": "Antibiotics views" },
    h("ul", {}, ...VIEWS.map(([id, href, label]) =>
      h("li", {}, h("a", { href, "data-view": id, ...(id === active ? { "aria-current": "page" } : {}) }, label)))));
}
