/**
 * Drug pages (Antibiotics tab), loaded when first opened: the list, one drug, compare up to three, and the
 * daily drug-group quiz. Rule on every screen: a dose the sources disagree on, or that only one source
 * gives, is shown as HELD with each source's own number. The app never picks one of them.
 */
import { DISCLAIMER } from "../../../src/calc.js";
import { DRUGS } from "../../../src/modules/clinical/drugs/data.js";
import { DRUG_NOTE, HELD_NOTE, FAMILY_ORDER, drugFamily, factCounts, formatDose, getDrug, isHeld, searchDrugs, statusLabel, type DoseFact, type DrugPage } from "../../../src/modules/clinical/drugs/index.js";
import { searchGuide } from "../../../src/modules/clinical/guides/antibiotics.js";
import type { Ctx } from "../dom.js";
import { drugItemId } from "../study-items.js";

type DrugRoute = { mode: "list"; q: string } | { mode: "page"; id: string } | { mode: "compare"; ids: string[] } | { mode: "quiz"; id?: string };

export function drugsPage(ctx: Ctx, r: DrugRoute): HTMLElement {
  if (r.mode === "page") { const d = getDrug(r.id); if (d) return drugPage(ctx, d); return listPage(ctx, ""); }
  if (r.mode === "compare") return comparePage(ctx, r.ids);
  if (r.mode === "quiz") return quizPage(ctx, r.id);
  return listPage(ctx, r.q);
}

const crumb = ({ h }: Ctx, href: string, text: string) => h("p", { class: "crumb" }, h("a", { href }, text));

function drugRow({ h }: Ctx, d: DrugPage): HTMLElement {
  const c = factCounts(d);
  const held = c.disagree + c["single-source"] + c.partial;
  return h("li", {}, h("a", { href: `#/drugs/${d.id}`, class: "calc-link", "data-drug-link": d.id, "data-cat": "abx" },
    h("span", { class: "name" }, d.name),
    h("span", { class: "sub" }, `${d.class} · ${d.routes.join(", ")} · ${c.agree} dose${c.agree === 1 ? "" : "s"} agree${held ? `, ${held} held` : ""}`)));
}

// ---------------- list ----------------
function listPage(ctx: Ctx, q: string): HTMLElement {
  const { h, env } = ctx;
  const list = h("div", { id: "drug-list" });
  const fill = (query: string) => {
    list.replaceChildren();
    if (query.trim()) {
      const found = searchDrugs(query);
      list.append(h("h2", { class: "group-label" }, found.length ? `${found.length} match${found.length === 1 ? "" : "es"}` : "No matches"),
        found.length ? h("ul", { class: "calcs" }, ...found.map((d) => drugRow(ctx, d))) : h("p", {}, "Try a drug name or a group, for example vancomycin, carbapenem or oral."));
      return;
    }
    for (const fam of FAMILY_ORDER) {
      const ds = DRUGS.filter((d) => drugFamily(d) === fam).sort((a, b) => a.name.localeCompare(b.name));
      if (ds.length) list.append(h("h2", { class: "group-label", "data-family": fam }, fam), h("ul", { class: "calcs" }, ...ds.map((d) => drugRow(ctx, d))));
    }
  };
  const box = h("input", { type: "search", id: "drug-search", placeholder: "Search drugs: vancomycin, carbapenem, oral…", "aria-label": "Search drugs", autocomplete: "off", value: q,
    oninput: (e) => { const v = (e.target as HTMLInputElement).value; fill(v); env.replaceHash(v ? `#/drugs?q=${encodeURIComponent(v)}` : "#/drugs"); } });
  fill(q);
  return h("main", { id: "main", class: "drugs" },
    crumb(ctx, "#/abx", "← Antibiotics"),
    h("h1", {}, "Drugs"),
    h("p", { class: "lede" }, `${DRUGS.length} antibacterials. Each page compares the dose numbers across independent sources and holds any that do not agree.`),
    h("p", { class: "review" }, DRUG_NOTE),
    h("ul", { class: "chips" }, h("li", {}, h("a", { href: "#/drugs/compare", class: "chip" }, "Compare drugs")), h("li", {}, h("a", { href: "#/drugs/quiz", class: "chip" }, "Daily drug quiz"))),
    box, list,
    h("p", { class: "disclaimer" }, DISCLAIMER));
}

// ---------------- one drug ----------------
function factRow({ h }: Ctx, f: DoseFact): HTMLElement {
  const held = isHeld(f);
  const primary = f.sources.find((s) => s.role === "primary") ?? f.sources[0];
  return h("tr", { class: held ? "held" : "agree", "data-fact": f.id, "data-status": f.status },
    h("th", { scope: "row" }, f.population || f.id),
    h("td", {}, held
      ? h("div", {}, h("strong", {}, "No value chosen."), h("ul", { class: "fact-sources" }, ...f.sources.map((s) =>
        h("li", {}, h("span", { class: "who" }, `${s.publisher}: `), formatDose(s.value), s.where ? h("span", { class: "sub" }, ` (read at: ${s.where})`) : null))))
      : h("div", {}, formatDose(primary?.value ?? null), h("span", { class: "sub" }, ` · ${f.sources.map((s) => s.publisher).join(", ")}`))),
    h("td", {}, h("span", { class: held ? "badge held" : "badge agree" }, statusLabel(f.status, f.independentSources))));
}

function section({ h }: Ctx, title: string, kids: Array<Node | string | null>, open = false): HTMLElement {
  return h("details", { class: "drug-sec", open }, h("summary", {}, title), ...kids);
}

function drugPage(ctx: Ctx, d: DrugPage): HTMLElement {
  const { h, study } = ctx;
  const c = factCounts(d);
  const held = c.disagree + c["single-source"] + c.partial;
  const mid = drugItemId(d.id);
  const label = (on: boolean) => (on ? "★ Bookmarked" : "☆ Bookmark");
  const mark = h("button", { type: "button", class: "fav", id: "bookmark", "aria-pressed": String(study.isMarked(mid)) }, label(study.isMarked(mid)));
  mark.addEventListener("click", () => { const on = study.toggleMark(mid); mark.setAttribute("aria-pressed", String(on)); mark.textContent = label(on); });
  const ul = (xs: string[]) => (xs.length ? h("ul", {}, ...xs.map((x) => h("li", {}, x))) : h("p", {}, "Nothing given in the sources read."));
  const guideRows = searchGuide(d.name.split(/[ -]/)[0]).length;
  const facts = [...d.facts].sort((a, b) => Number(isHeld(b)) - Number(isHeld(a)));
  return h("main", { id: "main", class: "drug-page", "data-drug": d.id },
    crumb(ctx, "#/drugs", "← Drugs"),
    h("div", { class: "title-row" }, h("h1", {}, d.name), mark),
    h("ul", { class: "chips" }, drugFamily(d).toLowerCase().startsWith(d.class.toLowerCase()) ? null : h("li", { class: "chip" }, drugFamily(d)), h("li", { class: "chip" }, d.class), ...d.routes.map((x) => h("li", { class: "chip" }, x))),
    h("p", { class: "review", id: "drug-review" }, `${d.review.status === "signed" ? `Signed off by ${d.review.reviewer} on ${d.review.date}. ` : /unreviewed/i.test(d.disclaimer) ? "" : "Unreviewed. "}${d.disclaimer} Sources read ${d.sourceCheckedOn}.`),
    h("section", { class: "drug-summary", "aria-label": "Summary" },
      h("dl", {},
        h("div", {}, h("dt", {}, "Dose check"), h("dd", { id: "drug-counts" }, `${c.agree} agree${held ? `, ${held} held for a doctor (${c.disagree} disagree, ${c.partial} partial match, ${c["single-source"]} one source)` : ""}`)),
        h("div", {}, h("dt", {}, "Maximum (our summary)"), h("dd", {}, d.maxDose)),
        d.keyWarnings.length ? h("div", {}, h("dt", {}, "Watch for"), h("dd", {}, d.keyWarnings.slice(0, 3).join("; "))) : null)),
    d.boxedWarning ? h("div", { class: "warn danger", id: "boxed" }, h("strong", {}, "Boxed warning"), h("p", {}, d.boxedWarning)) : null,
    h("h2", {}, "Dose check"),
    held ? h("p", { class: "warn caution", id: "held-note" }, HELD_NOTE) : null,
    h("div", { class: "table-wrap" }, h("table", { class: "dose-table", id: "dose-table" },
      h("thead", {}, h("tr", {}, h("th", {}, "Who and what"), h("th", {}, "Number"), h("th", {}, "Check"))),
      h("tbody", {}, ...facts.map((f) => factRow(ctx, f))))),
    h("p", { class: "hint" }, "Numbers are compared exactly as each source states them. Labels from one company count as one source."),
    h("h2", {}, "What the sources say"),
    h("p", { class: "hint" }, "Our own summary of the cited labels and guideline. Where it gives a number from a held row above, that number is not checked."),
    section(ctx, "Adults", [ul(d.adult)], true),
    section(ctx, "Children", [ul(d.paediatric)]),
    section(ctx, "Kidney", [ul(d.renal), h("ul", { class: "chips" },
      h("li", {}, h("a", { href: "#/c/cockcroft-gault", class: "chip" }, "Creatinine clearance")),
      h("li", {}, h("a", { href: "#/c/ckd-epi-2021", class: "chip" }, "eGFR")))]),
    section(ctx, "Liver", [h("p", {}, d.hepatic)]),
    section(ctx, "Do not use", [ul(d.contraindications)]),
    section(ctx, "Key warnings", [ul(d.keyWarnings)]),
    section(ctx, "Flags for the reviewer", [ul(d.flags)]),
    h("ul", { class: "chips" },
      guideRows ? h("li", {}, h("a", { href: `#/abx?q=${encodeURIComponent(d.name.split(/[ -]/)[0])}`, class: "chip" }, "In the antibiotic guide")) : null,
      h("li", {}, h("a", { href: `#/drugs/compare?ids=${d.id}`, class: "chip" }, "Compare with another drug"))),
    h("h2", {}, "Sources"),
    h("ul", { class: "sources" }, ...d.citations.map((x) => h("li", {},
      h("a", { href: x.url, target: "_blank", rel: "noopener noreferrer" }, x.title), `. ${x.publisher}${x.edition ? `, ${x.edition}` : ""}. Accessed ${x.accessed}.`))),
    h("p", { class: "hint" }, d.wording),
    h("p", { class: "disclaimer" }, DISCLAIMER));
}

// ---------------- compare ----------------
function comparePage(ctx: Ctx, ids: string[]): HTMLElement {
  const { h, env } = ctx;
  const chosen = ids.map(getDrug).filter((d): d is DrugPage => !!d);
  const table = h("div", { id: "compare-table", class: "table-wrap" });
  const sel = [0, 1, 2].map((i) => {
    const s = h("select", { "aria-label": `Drug ${i + 1}`, "data-slot": String(i) },
      h("option", { value: "" }, i === 0 ? "Choose a drug" : "Add a drug (optional)"),
      ...[...DRUGS].sort((a, b) => a.name.localeCompare(b.name)).map((d) => h("option", { value: d.id, selected: chosen[i]?.id === d.id }, d.name)));
    s.addEventListener("change", draw);
    return s;
  });
  function draw() {
    const ds = sel.map((s) => getDrug(s.value)).filter((d): d is DrugPage => !!d);
    env.replaceHash(ds.length ? `#/drugs/compare?ids=${ds.map((d) => d.id).join(",")}` : "#/drugs/compare");
    if (!ds.length) { table.replaceChildren(h("p", {}, "Choose up to three drugs to see them side by side.")); return; }
    const row = (label: string, f: (d: DrugPage) => Node | string) => h("tr", {}, h("th", { scope: "row" }, label), ...ds.map((d) => h("td", {}, f(d))));
    const list = (xs: string[]) => (xs.length ? h("ul", {}, ...xs.map((x) => h("li", {}, x))) : "None given");
    table.replaceChildren(h("table", { class: "compare" },
      h("thead", {}, h("tr", {}, h("th", {}, ""), ...ds.map((d) => h("th", { scope: "col" }, h("a", { href: `#/drugs/${d.id}` }, d.name))))),
      h("tbody", {},
        row("Group", drugFamily), row("Class", (d) => d.class), row("Routes", (d) => d.routes.join(", ")),
        row("Boxed warning", (d) => (d.boxedWarning ? "Yes" : "No")),
        row("Dose check", (d) => { const c = factCounts(d); return `${c.agree} agree, ${c.disagree + c["single-source"] + c.partial} held`; }),
        row("Maximum (our summary)", (d) => d.maxDose),
        row("Kidney", (d) => list(d.renal)), row("Liver", (d) => d.hepatic),
        row("Key warnings", (d) => list(d.keyWarnings)))));
  }
  draw();
  return h("main", { id: "main", class: "drugs compare-page" },
    crumb(ctx, "#/drugs", "← Drugs"),
    h("h1", {}, "Compare drugs"),
    h("p", { class: "review" }, DRUG_NOTE),
    h("p", { class: "lede" }, "Doses are not compared here: open each drug for its dose check, where held numbers are shown per source."),
    h("div", { class: "compare-pick" }, ...sel), table,
    h("p", { class: "disclaimer" }, DISCLAIMER));
}

// ---------------- daily drug-group quiz ----------------
/** Five drugs a day, the same for everyone on the same local day; options are drug groups from our own data. */
export function quizFor(day: number, only?: string): Array<{ drug: DrugPage; options: string[]; answer: string }> {
  const fams = [...new Set(DRUGS.map(drugFamily))];
  const n = DRUGS.length;
  const picks = only ? DRUGS.filter((d) => d.id === only) : Array.from({ length: Math.min(5, n) }, (_, i) => DRUGS[((day * 7 + i * 11) % n + n) % n]);
  const seen = new Set<string>();
  return picks.filter((d) => !seen.has(d.id) && seen.add(d.id)).map((drug, k) => {
    const answer = drugFamily(drug);
    const others = fams.filter((f) => f !== answer);
    const wrong = [0, 1, 2].map((j) => others[((day + k * 3 + j * 5) % others.length + others.length) % others.length]);
    const opts = [...new Set([answer, ...wrong])];
    for (let j = 0; opts.length < Math.min(4, fams.length); j++) if (!opts.includes(others[j])) opts.push(others[j]);
    const rot = (day + k) % opts.length;
    return { drug, options: [...opts.slice(rot), ...opts.slice(0, rot)], answer };
  });
}

function quizPage(ctx: Ctx, only?: string): HTMLElement {
  const { h, study } = ctx;
  const qs = quizFor(study.today(), only && getDrug(only) ? only : undefined);
  let done = 0, right = 0;
  const score = h("p", { class: "copy-status", role: "status", id: "quiz-score" });
  const items = qs.map(({ drug, options, answer }, i) => {
    const out = h("p", { class: "quiz-result", "aria-live": "polite" });
    const buttons = options.map((o) => h("button", { type: "button", class: "quiz-opt", "data-option": o }, o));
    for (const b of buttons) b.addEventListener("click", () => {
      const ok = b.getAttribute("data-option") === answer;
      study.record(drugItemId(drug.id), ok);
      for (const x of buttons) { x.setAttribute("disabled", ""); if (x.getAttribute("data-option") === answer) x.classList.add("right"); }
      if (!ok) b.classList.add("wrong");
      out.replaceChildren(ok ? "Right. " : `Not quite: ${drug.name} is in ${answer}. `, h("a", { href: `#/drugs/${drug.id}` }, `Open ${drug.name}`));
      done++; if (ok) right++;
      score.textContent = done === qs.length ? `${right} of ${qs.length} right. Missed ones come back in Study tomorrow.` : `${done} of ${qs.length} answered`;
    });
    return h("li", { class: "quiz-q", "data-quiz": drug.id }, h("p", {}, h("strong", {}, `${i + 1}. `), `Which group is ${drug.name} in?`), h("div", { class: "quiz-opts" }, ...buttons), out);
  });
  return h("main", { id: "main", class: "drugs quiz-page" },
    crumb(ctx, "#/abx", "← Antibiotics"),
    h("h1", {}, only ? "Drug question" : "Daily drug quiz"),
    h("p", { class: "lede" }, only ? "One question from your review list." : "Five drugs, new at midnight. Name each one's group. Answers go into Study so missed ones come back."),
    h("ol", { class: "quiz", id: "quiz" }, ...items), score,
    only ? h("p", {}, h("a", { href: "#/study" }, "Back to Study")) : h("p", {}, h("a", { href: "#/drugs" }, "Browse all drugs")),
    h("p", { class: "disclaimer" }, DISCLAIMER));
}
