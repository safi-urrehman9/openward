/**
 * Drug pages (Antibiotics tab), loaded when first opened: the list, one drug, compare up to three, and the
 * daily drug-group quiz. Rule on every screen: a dose the sources disagree on, or that only one source
 * gives, is shown as HELD with each source's own number. The app never picks one of them.
 */
import { DISCLAIMER } from "../../../src/calc.js";
import { DRUGS } from "../../../src/modules/clinical/drugs/data.js";
import { DRUG_NOTE, HELD_NOTE, FAMILY_ORDER, drugFamily, factCounts, formatDose, getDrug, isHeld, readAt, renderDrug, searchDrugs, statusLabel, type DoseFact, type DrugPage } from "../../../src/modules/clinical/drugs/index.js";
import { searchGuide } from "../../../src/modules/clinical/guides/antibiotics.js";
import { APP_NAME, type Ctx } from "../dom.js";
import { drugItemId } from "../study-items.js";
import { abxSegmented } from "./drugs-nav.js";
import { askAiBlock, drugPrompt } from "../ask-ai.js";

type DrugRoute = { mode: "list"; q: string } | { mode: "page"; id: string } | { mode: "compare"; ids: string[] } | { mode: "quiz"; id?: string };

export function drugsPage(ctx: Ctx, r: DrugRoute): HTMLElement {
  // The shell titles a drug page from its address before this loads; correct it here: the drug's own name, or the
  // list's title when the id is unknown (the list is shown then).
  if (r.mode === "page") { const d = getDrug(r.id); ctx.env.doc.title = `${d ? d.name : "Drugs"} · ${APP_NAME}`; if (d) return drugPage(ctx, d); return listPage(ctx, ""); }
  if (r.mode === "compare") return comparePage(ctx, r.ids);
  if (r.mode === "quiz") return quizPage(ctx, r.id);
  return listPage(ctx, r.q);
}

const SVG_NS = "http://www.w3.org/2000/svg";
/** Status icons, drawn here: a tick for agreed, two bars for held. Each always sits beside words. */
function statusIcon({ doc }: Ctx, held: boolean): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("class", "icon st-icon"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
  const path = doc.createElementNS(SVG_NS, "path");
  path.setAttribute("d", held ? "M9 5.5v13M15 5.5v13" : "M5 12.5l4.5 4.5L19 7");
  svg.append(path);
  return svg;
}

function drugRow(ctx: Ctx, d: DrugPage): HTMLElement {
  const { h } = ctx;
  const c = factCounts(d);
  const held = c.disagree + c["single-source"] + c.partial;
  return h("li", {}, h("a", { href: `#/drugs/${d.id}`, class: "calc-link drug-link", "data-drug-link": d.id, "data-cat": "abx" },
    h("span", { class: "name" }, d.name),
    h("span", { class: "sub" }, `${d.class} · ${d.routes.join(", ")}`),
    h("span", { class: "tally" },
      h("span", { class: "tally-item agree" }, statusIcon(ctx, false), `${c.agree} agree`),
      held ? h("span", { class: "tally-item held" }, statusIcon(ctx, true), `${held} held`) : null)));
}

// ---------------- list ----------------
function listPage(ctx: Ctx, q: string): HTMLElement {
  const { h, env } = ctx;
  const list = h("div", { id: "drug-list" });
  let family = "";
  let query = q;
  const chipBox = h("ul", { class: "dchips", id: "drug-classes", "aria-label": "Filter by class" });
  const count = h("p", { class: "result-count", id: "drug-count", role: "status" });
  const fill = () => {
    list.replaceChildren();
    const pool = searchDrugs(query).filter((d) => !family || drugFamily(d) === family);
    count.textContent = `${pool.length} of ${DRUGS.length} drugs`;
    if (!pool.length) { list.append(h("p", { class: "empty" }, "No drug matches. Try a name or a group, for example vancomycin, carbapenem or oral.")); return; }
    if (query.trim()) { list.append(h("ul", { class: "calcs" }, ...pool.map((d) => drugRow(ctx, d)))); return; }
    for (const fam of FAMILY_ORDER) {
      const ds = pool.filter((d) => drugFamily(d) === fam).sort((a, b) => a.name.localeCompare(b.name));
      if (ds.length) list.append(h("h2", { class: "group-label", "data-family": fam }, `${fam} (${ds.length})`), h("ul", { class: "calcs" }, ...ds.map((d) => drugRow(ctx, d))));
    }
  };
  const drawChips = () => {
    const mk = (label: string, value: string) => {
      const b = h("button", { type: "button", class: "dchip", "data-family-filter": value, "aria-pressed": String(family === value) }, label);
      b.addEventListener("click", () => { family = value; drawChips(); fill(); });
      return h("li", {}, b);
    };
    chipBox.replaceChildren(mk("All", ""), ...FAMILY_ORDER.filter((f) => DRUGS.some((d) => drugFamily(d) === f)).map((f) => mk(f, f)));
  };
  const box = h("input", { type: "search", id: "drug-search", placeholder: "Drug or group: vancomycin, oral", "aria-label": "Filter drugs", enterkeyhint: "search", autocomplete: "off", autocapitalize: "off", spellcheck: "false", value: q,
    oninput: (e) => { const v = (e.target as HTMLInputElement).value; query = v; fill(); env.replaceHash(v ? `#/drugs?q=${encodeURIComponent(v)}` : "#/drugs"); } });
  drawChips(); fill();
  return h("main", { id: "main", class: "drugs" },
    h("h1", {}, "Antibiotics"),
    abxSegmented(ctx, "drugs"),
    h("div", { class: "filter-bar" }, box, chipBox),
    h("p", { class: "lede" }, `${DRUGS.length} antibacterials. Each page compares dose numbers across independent sources and holds any that do not agree.`),
    h("p", { class: "review" }, DRUG_NOTE),
    count, list,
    h("p", { class: "disclaimer" }, DISCLAIMER));
}

// ---------------- one drug ----------------
/** One population as a card: status in icon and words, then every source's own number. A held card never shows a chosen value. */
function factRow(ctx: Ctx, f: DoseFact): HTMLElement {
  const { h } = ctx;
  const held = isHeld(f);
  const primary = f.sources.find((s) => s.role === "primary") ?? f.sources[0];
  const sources = h("ul", { class: "fact-sources" }, ...f.sources.map((s) =>
    h("li", {}, h("span", { class: "who" }, `${s.publisher}: `), h("span", { class: "src-num" }, formatDose(s.value)), s.where ? h("span", { class: "sub" }, ` (read at: ${readAt(s.where)})`) : null)));
  return h("tr", { class: held ? "held" : "agree", "data-fact": f.id, "data-status": f.status },
    h("th", { scope: "row", class: "pop" }, f.population || f.id),
    h("td", { class: "state" }, h("span", { class: held ? "badge held" : "badge agree" }, statusIcon(ctx, held), statusLabel(f.status, f.independentSources))),
    h("td", { class: "nums" }, held
      ? h("div", {}, h("strong", { class: "nochoice" }, "No value chosen."), h("p", { class: "nochoice-sub" }, "Each source's own number:"), sources)
      : h("div", {}, h("span", { class: "value" }, formatDose(primary?.value ?? null)), sources)));
}

function section({ h }: Ctx, title: string, kids: Array<Node | string | null>, open = false): HTMLElement {
  return h("details", { class: "drug-sec", open }, h("summary", {}, title), ...kids);
}

const SECTIONS: Array<[string, string]> = [["dose", "Dose check"], ["organs", "Kidney and liver"], ["safety", "Safety"], ["sources", "Sources"], ["practice", "Practice"]];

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
  const signed = d.review.status === "signed";
  const strip = h("nav", { class: "sec-strip", "aria-label": "Sections of this page" }, h("ul", {}, ...SECTIONS.map(([id, text]) => {
    const a = h("a", { href: `#/drugs/${d.id}`, "data-sec": id }, text);
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const target = ctx.doc.getElementById(`sec-${id}`);
      (target as (HTMLElement & { scrollIntoView?: (o?: unknown) => void }) | null)?.scrollIntoView?.({ block: "start" });
      for (const x of strip.querySelectorAll("a")) x.removeAttribute("aria-current");
      a.setAttribute("aria-current", "true");
    });
    return h("li", {}, a);
  })));
  const head = h("header", { class: "drug-head" },
    h("div", { class: "head-row" },
      h("a", { href: "#/drugs", class: "back", "aria-label": "Back to all drugs" }, h("span", { "aria-hidden": "true" }, "←")),
      h("h1", {}, d.name),
      h("span", { class: `dchip static status ${signed ? "signed" : "unrev"}`, id: "drug-status" }, statusIcon(ctx, !signed), signed ? "Signed off" : "Unreviewed")),
    strip);
  const meta = h("div", { class: "head-meta" },
    h("p", { class: "head-sub" }, `${d.class} · ${d.routes.join(", ")}`), mark);
  const sec = (id: string, title: string, ...kids: Array<Node | null>) => h("section", { id: `sec-${id}`, class: "dsec", "aria-labelledby": `h-${id}` }, h("h2", { id: `h-${id}` }, title), ...kids);
  const main = h("main", { id: "main", class: "drug-page", "data-drug": d.id },
    head, meta,
    h("p", { class: "review", id: "drug-review" }, `${signed ? `Signed off by ${d.review.reviewer} on ${d.review.date}. ` : /unreviewed/i.test(d.disclaimer) ? "" : "Unreviewed. "}${d.disclaimer} Sources read ${d.sourceCheckedOn}.`),
    d.boxedWarning ? h("div", { class: "warn danger", id: "boxed" }, h("strong", {}, "Boxed warning"), h("p", {}, d.boxedWarning)) : null,
    sec("dose", "Dose check",
      h("dl", { class: "drug-summary-dl" },
        h("div", {}, h("dt", {}, "Dose check"), h("dd", { id: "drug-counts" }, `${c.agree} agree${held ? `, ${held} held for a doctor (${c.disagree} disagree, ${c.partial} partial match, ${c["single-source"]} one source)` : ""}`)),
        h("div", {}, h("dt", {}, "Maximum (our summary)"), h("dd", {}, d.maxDose))),
      held ? h("p", { class: "warn caution", id: "held-note" }, HELD_NOTE) : null,
      h("div", { class: "table-wrap" }, h("table", { class: "dose-table dose-cards", id: "dose-table" },
        h("thead", {}, h("tr", {}, h("th", {}, "Who and what"), h("th", {}, "Check"), h("th", {}, "Number"))),
        h("tbody", {}, ...facts.map((f) => factRow(ctx, f))))),
      h("p", { class: "hint" }, "Numbers are compared exactly as each source states them. Labels from one company count as one source."),
      h("h3", {}, "What the sources say"),
      h("p", { class: "hint" }, "Our own summary of the cited labels and guideline. Where it gives a number from a held row above, that number is not checked."),
      section(ctx, "Adults", [ul(d.adult)], true),
      section(ctx, "Children", [ul(d.paediatric)])),
    sec("organs", "Kidney and liver",
      section(ctx, "Kidney", [ul(d.renal), h("ul", { class: "chips" },
        h("li", {}, h("a", { href: "#/c/cockcroft-gault", class: "chip" }, "Creatinine clearance")),
        h("li", {}, h("a", { href: "#/c/ckd-epi-2021", class: "chip" }, "eGFR")))], true),
      section(ctx, "Liver", [h("p", {}, d.hepatic)], true)),
    sec("safety", "Safety",
      section(ctx, "Do not use", [ul(d.contraindications)]),
      section(ctx, "Key warnings", [ul(d.keyWarnings)], true),
      section(ctx, "Flags for the reviewer", [ul(d.flags)])),
    sec("sources", "Sources",
      h("ul", { class: "sources" }, ...d.citations.map((x) => h("li", {},
        h("a", { href: x.url, target: "_blank", rel: "noopener noreferrer" }, x.title), `. ${x.publisher}${x.edition ? `, ${x.edition}` : ""}. Accessed ${x.accessed}.`))),
      h("p", { class: "hint" }, d.wording)),
    sec("practice", "Practice",
      h("ul", { class: "chips" },
        h("li", {}, h("a", { href: `#/drugs/quiz?id=${d.id}`, class: "chip" }, "Quiz me on this drug")),
        h("li", {}, h("a", { href: `#/drugs/compare?ids=${d.id}`, class: "chip" }, "Compare with another drug")),
        guideRows ? h("li", {}, h("a", { href: `#/abx?q=${encodeURIComponent(d.name.split(/[ -]/)[0])}`, class: "chip" }, "In the antibiotic guide")) : null),
      askAiBlock(ctx, () => drugPrompt(d.name, renderDrug(d), d.disclaimer, `${ctx.env.baseUrl}#/drugs/${d.id}`),
        "Ask your AI copies this page, held doses included, ready to paste into any AI app, so it explains the page instead of quoting doses from memory.")),
    h("p", { class: "disclaimer" }, DISCLAIMER));
  watchSections(ctx, main, strip);
  return main;
}

/** Keeps the current section lit in the strip while the page scrolls, and slides the strip so it stays in view. */
function watchSections({ doc }: Ctx, main: HTMLElement, strip: HTMLElement): void {
  const win = doc.defaultView;
  if (!win) return;
  const links = [...strip.querySelectorAll("a")];
  const mark = () => {
    if (!main.isConnected) { win.removeEventListener("scroll", onScroll); return; }
    const line = (doc.querySelector(".drug-head")?.getBoundingClientRect().bottom ?? 0) + 16;
    let cur = links[0];
    for (const a of links) { const el = doc.getElementById(`sec-${a.getAttribute("data-sec")}`); if (el && el.getBoundingClientRect().top <= line) cur = a; }
    if (win.innerHeight + win.scrollY >= doc.documentElement.scrollHeight - 4) cur = links[links.length - 1];
    if (cur.getAttribute("aria-current") === "true") return;
    for (const x of links) x.removeAttribute("aria-current");
    cur.setAttribute("aria-current", "true");
    const ul = cur.closest("ul") as HTMLElement | null;
    if (ul && ul.scrollWidth > ul.clientWidth) ul.scrollLeft = cur.offsetLeft - (ul.clientWidth - cur.offsetWidth) / 2;
  };
  let queued = false;
  const onScroll = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; mark(); }); };
  win.addEventListener("scroll", onScroll, { passive: true });
  links[0]?.setAttribute("aria-current", "true");
}

// ---------------- compare ----------------
function comparePage(ctx: Ctx, ids: string[]): HTMLElement {
  const { h, env } = ctx;
  const chosen = ids.map(getDrug).filter((d): d is DrugPage => !!d);
  const table = h("div", { id: "compare-table", class: "table-wrap" });
  const sel = [0, 1, 2].map((i) => {
    const s = h("select", { id: `cmp-${i}`, "aria-label": `Drug ${i + 1}`, "data-slot": String(i) },
      h("option", { value: "" }, i === 0 ? "Choose a drug" : "Add a drug (optional)"),
      ...[...DRUGS].sort((a, b) => a.name.localeCompare(b.name)).map((d) => h("option", { value: d.id, selected: chosen[i]?.id === d.id }, d.name)));
    s.addEventListener("change", draw);
    return h("div", { class: "pick" }, h("label", { for: `cmp-${i}` }, `Drug ${i + 1}`), s);
  });
  const slots = sel.map((w) => w.querySelector("select") as HTMLSelectElement);
  function draw() {
    const ds = slots.map((s) => getDrug(s.value)).filter((d): d is DrugPage => !!d);
    env.replaceHash(ds.length ? `#/drugs/compare?ids=${ds.map((d) => d.id).join(",")}` : "#/drugs/compare");
    if (!ds.length) { table.replaceChildren(h("p", {}, "Choose up to three drugs to see them side by side.")); return; }
    const row = (label: string, f: (d: DrugPage) => Node | string) => h("tr", {}, h("th", { scope: "row" }, label), ...ds.map((d) => h("td", { "data-drug": d.name }, f(d))));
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
    h("h1", {}, "Antibiotics"),
    abxSegmented(ctx, "compare"),
    h("h2", {}, "Compare drugs"),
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
  let done = 0, right = 0, at = 0;
  const score = h("p", { class: "copy-status", role: "status", id: "quiz-score" });
  const progress = h("p", { class: "quiz-progress", id: "quiz-progress" });
  const bar = h("div", { class: "quiz-bar", "aria-hidden": "true" }, h("span", {}));
  const next = h("button", { type: "button", class: "quiz-next primary", id: "quiz-next", hidden: true }, "Next question");
  const items: HTMLElement[] = [];
  const show = (i: number) => {
    at = i;
    items.forEach((el, k) => { el.hidden = k !== i; });
    progress.textContent = `Question ${i + 1} of ${qs.length}`;
    (bar.firstElementChild as HTMLElement).style.setProperty("width", `${Math.round((i / qs.length) * 100)}%`);
    next.hidden = true;
  };
  const answered = (i: number) => {
    const last = i === qs.length - 1;
    next.textContent = last ? "See score" : "Next question";
    next.hidden = false;
    next.focus();
  };
  qs.forEach(({ drug, options, answer }, i) => {
    const out = h("p", { class: "quiz-result", "aria-live": "polite" });
    const buttons = options.map((o) => h("button", { type: "button", class: "quiz-opt", "data-option": o }, o));
    for (const b of buttons) b.addEventListener("click", () => {
      const ok = b.getAttribute("data-option") === answer;
      study.record(drugItemId(drug.id), ok);
      for (const x of buttons) { x.setAttribute("disabled", ""); if (x.getAttribute("data-option") === answer) x.classList.add("right"); }
      if (!ok) b.classList.add("wrong");
      out.replaceChildren(h("strong", {}, ok ? "Right. " : "Not quite. "), ok ? `${drug.name} is in ${answer}. ` : `${drug.name} is in ${answer}. `, h("a", { href: `#/drugs/${drug.id}` }, `Open ${drug.name}`));
      done++; if (ok) right++;
      score.textContent = done === qs.length ? `${right} of ${qs.length} right. Missed ones come back in Study tomorrow.` : `${done} of ${qs.length} answered`;
      if (i === at) answered(i);
    });
    items.push(h("li", { class: "quiz-q", "data-quiz": drug.id, hidden: i > 0 }, h("p", { class: "quiz-ask" }, `Which group is ${drug.name} in?`), h("div", { class: "quiz-opts" }, ...buttons), out));
  });
  next.addEventListener("click", () => {
    if (at < qs.length - 1) { show(at + 1); return; }
    for (const el of items) el.hidden = true;
    next.hidden = true; progress.textContent = "Finished";
    (bar.firstElementChild as HTMLElement).style.setProperty("width", "100%");
    score.classList.add("quiz-final");
  });
  show(0);
  return h("main", { id: "main", class: "drugs quiz-page" },
    h("h1", {}, "Antibiotics"),
    abxSegmented(ctx, "quiz"),
    h("h2", {}, only ? "Drug question" : "Daily drug quiz"),
    h("p", { class: "lede" }, only ? "One question from your review list." : "Five drugs, new at midnight. Name each one's group. Answers go into Study so missed ones come back."),
    progress, bar,
    h("ol", { class: "quiz", id: "quiz" }, ...items), score,
    h("div", { class: "quiz-dock" }, next),
    only ? h("p", {}, h("a", { href: "#/study", class: "tap" }, "Back to Study")) : h("p", {}, h("a", { href: "#/drugs", class: "tap" }, "Browse all drugs")),
    h("p", { class: "disclaimer" }, DISCLAIMER));
}
