/** Antibiotic guide page, loaded when first opened. */
import { CITATIONS, DISCLAIMER } from "../../../src/calc.js";
import { ANTIBIOTIC_GUIDE, GUIDE_CITATION, GUIDE_VERSION, NOT_CHECKED_WARNING, CHECKED_NOTE, renderRow, searchGuide, type GuideRow, type Option as GuideOption } from "../../../src/modules/clinical/guides/antibiotics.js";
import type { Ctx } from "../dom.js";
import { abxSegmented } from "./drugs-nav.js";
import { askAiBlock, abxPrompt } from "../ask-ai.js";

export function abxPage(ctx: Ctx, q: string): HTMLElement {
  const { h, env } = ctx;
  function abxRow(r: GuideRow): HTMLElement {
    const opt = (o: GuideOption) => h("li", {}, o.when ? h("em", {}, `${o.when}: `) : null,
      ...o.together.flatMap((x, i) => [i ? " + " : "", h("span", { class: "drug" }, x.text)]));
    return h("details", { class: "abx-row", "data-abx": r.id },
      h("summary", {}, h("span", { class: "name" }, r.condition), h("span", { class: "sub" }, ` ${r.section}`)),
      r.none ? h("p", { class: "none" }, `No antimicrobial: ${r.none}`) : null,
      r.regimenText ? h("p", {}, h("strong", {}, "Regimen as printed: "), r.regimenText) : null,
      r.firstLine.length ? h("div", {}, h("h3", {}, "First line (choose one)"), h("ul", {}, ...r.firstLine.map(opt))) : null,
      r.alternative.length ? h("div", {}, h("h3", {}, "Alternative (choose one)"), h("ul", {}, ...r.alternative.map(opt))) : null,
      r.duration ? h("p", {}, /^duration/i.test(r.duration) ? null : h("strong", {}, "Duration: "), r.duration) : null,
      r.notes.length ? h("ul", { class: "notes" }, ...r.notes.map((n) => h("li", {}, "Guideline note: ", n))) : null,
      r.comments?.length ? h("ul", { class: "notes" }, ...r.comments.map((c) => h("li", {}, "Guideline comment (our summary): ", c))) : null,
      r.flags.length ? h("div", { class: "warn caution" }, h("strong", {}, "Check"), h("ul", {}, ...r.flags.map((f) => h("li", {}, f)))) : null,
      r.page ? h("p", { class: "sub" }, `Printed page ${r.page}`) : null,
      r.verification !== "checked" ? h("p", { class: "warn info" }, NOT_CHECKED_WARNING) : null,
      askAiBlock(ctx, () => abxPrompt(r.condition, renderRow(r), `${env.baseUrl}#/abx?q=${encodeURIComponent(r.condition)}`),
        "Copies this regimen as printed, ready to paste into any AI app for an explanation."));
  }

    const src = CITATIONS[GUIDE_CITATION];
    const list = h("div", { id: "abx-list" });
    const fill = (query: string) => {
      const rows = searchGuide(query);
      list.replaceChildren(h("h2", {}, query.trim() ? (rows.length ? `${rows.length} match${rows.length === 1 ? "" : "es"}` : "No matches") : `${ANTIBIOTIC_GUIDE.length} syndromes`));
      let chapter = "";
      for (const r of rows) {
        if (r.chapter !== chapter) { chapter = r.chapter; list.append(h("h3", { class: "chapter" }, chapter)); }
        list.append(abxRow(r));
      }
    };
    const box = h("input", { type: "search", id: "abx-search", placeholder: "Condition or drug: meningitis, nitrofurantoin", "aria-label": "Search the antibiotic guide", enterkeyhint: "search", autocomplete: "off", autocapitalize: "off", spellcheck: "false", value: q,
      oninput: (e) => { const v = (e.target as HTMLInputElement).value; fill(v); env.replaceHash(v ? `#/abx?q=${encodeURIComponent(v)}` : "#/abx"); } });
    fill(q);
    return h("main", { id: "main" },
      h("h1", {}, "Antibiotics"),
      abxSegmented(ctx, "regimens"),
      h("p", { class: "lede" }, "Regimens: adult empirical choices by syndrome, as printed in India's national guideline. Narrow the drug once cultures are back, and follow your local antibiogram."),
      h("p", { class: "warn info" }, ANTIBIOTIC_GUIDE.every((r) => r.verification === "checked") ? CHECKED_NOTE : NOT_CHECKED_WARNING),
      box, list,
      h("h2", {}, "Source"),
      h("p", {}, h("a", { href: src.url, target: "_blank", rel: "noopener noreferrer" }, src.title), `. ${src.publisher}, ${GUIDE_VERSION}.`),
      h("p", { class: "disclaimer" }, DISCLAIMER));
  }
