/**
 * Home's "Today's practice" cards and the extra search results (antibiotic guide and cases).
 * Loaded after the first paint, so the case, strip and guide data stay out of the start-up download.
 * The picks change at the user's midnight and are the same for everyone on the same day.
 */
import { ANTIBIOTIC_GUIDE, searchGuide } from "../../../src/modules/clinical/guides/antibiotics.js";
import { NEURO_CASES } from "../../../src/modules/clinical/cases/neuro.js";
import { ECG_CASES } from "../../../src/modules/clinical/ecg/cases.js";
import type { Ctx } from "../dom.js";
import { CALCULATORS } from "../../../src/calc.js";
import { readLast, progress } from "../study.js";
import { studyItems } from "../study-items.js";
import { DRUGS } from "../../../src/modules/clinical/drugs/data.js";
import { searchDrugs } from "../../../src/modules/clinical/drugs/index.js";

const pick = <T>(list: readonly T[], day: number, step: number): T => list[((day * step) % list.length + list.length) % list.length];
const levelWord = (l: string) => `${l[0].toUpperCase()}${l.slice(1)}`;

/** Search text for the guide: whole words, kept short enough for the guide's own search box. */
function guideQuery(text: string): string {
  const words = text.replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter(Boolean);
  let q = "";
  for (const w of words) { if ((q + " " + w).trim().length > 60) break; q = (q + " " + w).trim(); }
  return q;
}

export function practiceCards({ h, study }: Ctx): HTMLElement[] {
  const day = study.today();
  const items = studyItems();
  const known = new Set(items.map((x) => x.id));
  const due = study.due((id) => known.has(id)).length;
  const kase = pick(NEURO_CASES, day, 1);
  const stripIndex = ECG_CASES.indexOf(pick(ECG_CASES, day, 7));
  const strip = ECG_CASES[stripIndex];
  const rows = ANTIBIOTIC_GUIDE.filter((r) => r.firstLine.length > 0);
  const row = pick(rows, day, 13);
  const card = (area: string, href: string, kind: string, title: string, sub: string) =>
    h("li", {}, h("a", { href, class: "practice-card", "data-area": area }, h("span", { class: "kind" }, kind), h("span", { class: "title" }, title), h("span", { class: "sub" }, sub)));
  return [
    card("cases", `#/cases/${kase.id}`, "Case of the day", kase.title, `${levelWord(kase.level)} neurology case`),
    // The strip's own title names the rhythm, so the card gives only its number and level.
    card("ecg", `#/ecg/${strip.id}`, "Rhythm of the day", `Strip ${stripIndex + 1}`, `${levelWord(strip.level)}: name the rhythm`),
    card("abx", `#/abx?q=${encodeURIComponent(guideQuery(row.condition))}`, "Regimen of the day", shortCondition(row.condition), row.section),
    ...(DRUGS.length ? [card("abx", `#/drugs/${pick(DRUGS, day, 5).id}`, "Drug of the day", pick(DRUGS, day, 5).name, pick(DRUGS, day, 5).class),
      card("abx", "#/drugs/quiz", "Drug quiz", "Five drugs", "Name each drug's group")] : []),
    card("review", "#/study", "Review", due ? `${due} due today` : "Nothing due", due ? "Answer them again to keep them" : "Answer a case to start"),
  ];
}

/** Card title: the condition without the guide's bracketed qualifier or footnote mark. */
export function shortCondition(condition: string): string {
  const cut = condition.replace(/\s*\(.*$/s, "").replace(/\*+$/, "").trim();
  return cut || condition;
}

export function searchMore({ h }: Ctx, q: string): HTMLElement[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const out: HTMLElement[] = [];
  const drugs = searchDrugs(q);
  if (drugs.length) {
    out.push(h("h2", {}, `${drugs.length} drug${drugs.length === 1 ? "" : "s"}`),
      h("ul", { class: "calcs" }, ...drugs.slice(0, 4).map((d) => h("li", {}, h("a", { href: `#/drugs/${d.id}`, class: "calc-link", "data-cat": "abx" },
        h("span", { class: "name" }, d.name), h("span", { class: "sub" }, d.class))))),
      ...(drugs.length > 4 ? [h("p", {}, h("a", { href: `#/drugs?q=${encodeURIComponent(q.slice(0, 100))}` }, `See all ${drugs.length} drugs`))] : []));
  }
  const guide = searchGuide(q);
  if (guide.length) {
    out.push(h("h2", {}, `${guide.length} antibiotic regimen${guide.length === 1 ? "" : "s"}`),
      h("ul", { class: "calcs" }, ...guide.slice(0, 4).map((r) =>
        h("li", {}, h("a", { href: `#/abx?q=${encodeURIComponent(guideQuery(r.condition))}`, class: "calc-link", "data-cat": "abx" },
          h("span", { class: "name" }, r.condition), h("span", { class: "sub" }, r.section))))),
      ...(guide.length > 4 ? [h("p", {}, h("a", { href: `#/abx?q=${encodeURIComponent(q.slice(0, 100))}` }, `See all ${guide.length} in the antibiotic guide`))] : []));
  }
  const cases = NEURO_CASES.filter((c) => words.every((w) => `${c.title} ${c.stem.join(" ")}`.toLowerCase().includes(w)));
  if (cases.length) {
    out.push(h("h2", {}, `${cases.length} case${cases.length === 1 ? "" : "s"}`),
      h("ul", { class: "calcs" }, ...cases.map((c) => h("li", {}, h("a", { href: `#/cases/${c.id}`, class: "calc-link", "data-cat": "cases" },
        h("span", { class: "name" }, c.title), h("span", { class: "sub" }, `${levelWord(c.level)} neurology case`))))));
  }
  return out;
}

const AREA_LABEL: Record<string, string> = { calcs: "Calculators", fluids: "Fluids", abx: "Antibiotic guide", ecg: "ECG simulator", cases: "Neurology cases", drugs: "Drugs", study: "Study" };

/** The last opened page as one card, or nothing on a first visit. Home itself is never recorded. */
export function continueCard({ h, env }: Ctx): HTMLElement[] {
  const path = readLast(env.storage);
  if (!path) return [];
  const [area, id] = path.slice(2).split("/");
  let title: string | undefined, sub = AREA_LABEL[area] ?? "";
  if (area === "c") { const c = CALCULATORS.find((x) => x.id === id); title = c?.name; sub = "Calculator"; }
  else if (area === "cases" && id) { title = NEURO_CASES.find((x) => x.id === id)?.title; sub = "Neurology case"; }
  else if (area === "ecg" && id) { const i = ECG_CASES.findIndex((x) => x.id === id); title = i >= 0 ? `Strip ${i + 1}` : undefined; sub = "ECG simulator"; }
  else if (area === "drugs" && id) { title = id === "quiz" ? "Drug quiz" : DRUGS.find((x) => x.id === id)?.name; sub = "Drug"; }
  else title = AREA_LABEL[area];
  if (!title) return [];
  return [h("h2", {}, "Continue"), h("a", { href: path, class: "continue-card", id: "continue-card" }, h("span", { class: "title" }, title), h("span", { class: "sub" }, `${sub}. Open where you left off`))];
}

/** Rows for cases, rhythms and drugs: items tried out of the total, from the Study store. */
export function progressRows({ h, study }: Ctx): HTMLElement[] {
  const items = studyItems();
  const cards = study.load().cards;
  const row = (key: string, label: string, group: string, unit: string) => {
    const parents = new Map<string, string[]>();
    for (const it of items) if (it.group === group) parents.set(it.parent, [...(parents.get(it.parent) ?? []), it.id]);
    const tried = [...parents.values()].filter((ids) => ids.some((id) => cards[id])).length;
    const total = parents.size;
    const p = progress(cards, items.filter((x) => x.group === group).map((x) => x.id));
    return h("li", { "data-progress": key },
      h("span", { class: "label" }, label),
      h("progress", { max: String(total || 1), value: String(tried), "aria-label": `${label}: ${tried} of ${total} ${unit} tried` }),
      h("span", { class: "count" }, `${tried} of ${total}`),
      h("span", { class: "visually-hidden" }, `${unit} tried, ${p.learned} learned`));
  };
  return [
    h("div", { class: "section-head" }, h("h2", { id: "learn-progress-h" }, "Learning progress"), h("a", { href: "#/study", class: "hint-link tap" }, "Study")),
    h("ul", { class: "progress-rows" }, row("cases", "Cases", "case", "cases"), row("ecg", "Rhythms", "ecg", "rhythms"), row("drugs", "Drugs", "drug", "drugs"))];
}
