/** Antibiotic guide page, loaded when first opened. */
import { CITATIONS, DISCLAIMER } from "../../../src/calc.js";
import { ANTIBIOTIC_GUIDE, GUIDE_CITATION, GUIDE_VERSION, NOT_CHECKED_WARNING, CHECKED_NOTE, searchGuide, type GuideRow, type Option as GuideOption } from "../../../src/modules/clinical/guides/antibiotics.js";
import type { Ctx } from "../dom.js";
import { DRUGS } from "../../../src/modules/clinical/drugs/data.js";

export function abxPage({ h, env }: Ctx, q: string): HTMLElement {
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
      r.verification !== "checked" ? h("p", { class: "warn info" }, NOT_CHECKED_WARNING) : null);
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
    const box = h("input", { type: "search", id: "abx-search", placeholder: "Search: pyelonephritis, meningitis, nitrofurantoin…", "aria-label": "Search the antibiotic guide", autocomplete: "off", value: q,
      oninput: (e) => { const v = (e.target as HTMLInputElement).value; fill(v); env.replaceHash(v ? `#/abx?q=${encodeURIComponent(v)}` : "#/abx"); } });
    fill(q);
    return h("main", { id: "main" },
      h("h1", {}, "Empirical antibiotic guide"),
      h("p", { class: "lede" }, "Adult empirical choices by syndrome, as printed in India's national guideline. Narrow the drug once cultures are back, and follow your local antibiogram."),
      h("ul", { class: "abx-tiles", id: "abx-tiles" },
        h("li", {}, h("a", { href: "#/abx", class: "practice-card", "data-area": "abx", onclick: (e) => { e.preventDefault(); (list as HTMLElement & { scrollIntoView?: () => void }).scrollIntoView?.(); } }, h("span", { class: "kind" }, "Syndromes"), h("span", { class: "title" }, String(ANTIBIOTIC_GUIDE.length)), h("span", { class: "sub" }, "Empirical choices, below"))),
        h("li", {}, h("a", { href: "#/drugs", class: "practice-card", "data-area": "abx" }, h("span", { class: "kind" }, "Drugs"), h("span", { class: "title" }, String(DRUGS.length)), h("span", { class: "sub" }, "Doses checked across sources"))),
        h("li", {}, h("a", { href: "#/drugs/quiz", class: "practice-card", "data-area": "abx" }, h("span", { class: "kind" }, "Daily quiz"), h("span", { class: "title" }, "5"), h("span", { class: "sub" }, "Name the drug group"))),
        h("li", {}, h("a", { href: "#/drugs/compare", class: "practice-card", "data-area": "abx" }, h("span", { class: "kind" }, "Compare"), h("span", { class: "title" }, "Up to 3"), h("span", { class: "sub" }, "Side by side")))),
      h("p", { class: "warn info" }, ANTIBIOTIC_GUIDE.every((r) => r.verification === "checked") ? CHECKED_NOTE : NOT_CHECKED_WARNING),
      box, list,
      h("h2", {}, "Source"),
      h("p", {}, h("a", { href: src.url, target: "_blank", rel: "noopener noreferrer" }, src.title), `. ${src.publisher}, ${GUIDE_VERSION}.`),
      h("p", { class: "disclaimer" }, DISCLAIMER));
  }
