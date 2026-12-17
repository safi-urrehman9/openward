/**
 * Drug reference pages (antibacterials, batch 1). Content lives in content/drugs as JSON with its
 * evidence in verification/evidence/doses; scripts/build-content.mjs turns both into ./data.ts.
 * Rule kept here: a dose that sources disagree on, or that only one source gives, is HELD. These helpers
 * never pick one source's number over another's; they list every source's number with its name.
 */
import { DRUGS } from "./data.js";
import type { DoseFact, DoseValue, DrugPage, FactStatus } from "./types.js";
export type { DoseFact, DoseValue, DrugPage, FactStatus, FactSource, DrugCitation, DrugReview } from "./types.js";
export { DRUGS };

export const DRUG_NOTE = "Unreviewed educational drafts written in our own words from the cited labels and guideline. Not checked by a doctor. Check the current product label and your local protocol before any use.";
export const HELD_NOTE = "Held: the sources do not agree, one source gives detail the others leave out, or only one source gives this number. No value is chosen here; a doctor must decide. Each source's own number is listed.";

/** Families for the drug list, from each page's own class line. */
const FAMILIES: Array<[string, RegExp]> = [
  ["Penicillins", /penicillin|amoxicillin|ampicillin|piperacillin|aminopenicillin|ureidopenicillin/i],
  ["Cephalosporins", /cephalosporin/i],
  ["Carbapenems and monobactams", /carbapenem|monobactam/i],
  ["Aminoglycosides", /aminoglycoside/i],
  ["Fluoroquinolones", /quinolone/i],
  ["Macrolides and lincosamides", /macrolide|lincosamide/i],
  ["Tetracyclines", /tetracycline|glycylcycline/i],
  ["Anti-MRSA agents", /glycopeptide|lipopeptide|oxazolidinone/i],
  ["Polymyxins", /polymyxin/i],
];
export function drugFamily(d: Pick<DrugPage, "class">): string {
  for (const [name, re] of FAMILIES) if (re.test(d.class)) return name;
  return "Other antibacterials";
}
export const FAMILY_ORDER = [...FAMILIES.map(([n]) => n), "Other antibacterials"];

export function getDrug(id: string): DrugPage | undefined { return DRUGS.find((d) => d.id === id); }

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();
/** Every word must match the name, class, routes or warnings; name matches rank first. */
export function searchDrugs(query: string, list: readonly DrugPage[] = DRUGS): DrugPage[] {
  const q = norm(query);
  if (!q) return [...list];
  const terms = q.split(" ");
  return list.map((d) => {
    const name = norm(`${d.name} ${d.id}`), body = norm(`${d.class} ${drugFamily(d)} ${d.routes.join(" ")} ${d.keyWarnings.join(" ")}`);
    let score = 0;
    for (const t of terms) { if (name.includes(t)) score += 3; else if (body.includes(t)) score += 1; else return { d, score: -1 }; }
    return { d, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.d.name.localeCompare(b.d.name)).map((x) => x.d);
}

const n = (x: number) => (Number.isInteger(x) ? String(x) : String(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** A source's structured number as plain words. Shows only what the source record holds; adds nothing. */
export function formatDose(v: DoseValue | null): string {
  if (!v || !Object.keys(v).length) return "no number given";
  const unit = v.unit ?? "";
  const per = v.per === "kg" ? "/kg" : v.per === "dose" ? " per dose" : v.per ? ` per ${v.per}` : "";
  const parts: string[] = [];
  let amt = "";
  if (v.amountLow !== undefined && v.amountHigh !== undefined) amt = v.amountLow === v.amountHigh ? n(v.amountLow) : `${n(v.amountLow)} to ${n(v.amountHigh)}`;
  else if (v.amount !== undefined) amt = n(v.amount);
  else if (v.amountHigh !== undefined) amt = `up to ${n(v.amountHigh)}`;
  else if (v.amountLow !== undefined) amt = `from ${n(v.amountLow)}`;
  if (amt) parts.push(`${amt} ${unit}${per}`.replace(/\s+/g, " ").trim());
  if (v.route) parts.push(v.route);
  if (v.intervalHours !== undefined) parts.push(`every ${n(v.intervalHours)} h`);
  if (v.durationDays !== undefined) parts.push(`for ${n(v.durationDays)} days`);
  if (v.max !== undefined) parts.push(`maximum ${n(v.max)}${amt ? "" : ` ${unit}${per}`}`.trim());
  if (v.maxDaily !== undefined) parts.push(`maximum ${n(v.maxDaily)}${amt ? "" : ` ${unit}${per}`} a day`.replace(/\s+/g, " "));
  return parts.join(", ") || "no number given";
}

/**
 * A source's "read at" note for display. UK SmPC notes start with the section number ("4.2 3-5 mg/kg/day");
 * the number is dropped here only. The stored evidence string is never changed. "4.5g IV q6h" is a dose, not a section.
 */
export function readAt(where: string): string {
  const m = /^\s*\d+(?:\.\d+)+\s*:?\s+(?!(?:mg|g|mcg|µg|ml|mL|units?|IU|million)\b)(?=\S)/.exec(where);
  return m ? where.slice(m[0].length) : where.trim();
}

export const isHeld = (f: Pick<DoseFact, "status">) => f.status !== "agree";
export function statusLabel(s: FactStatus, sources = 0): string {
  return s === "agree" ? `Agrees in ${sources} independent sources` : s === "disagree" ? "Held: sources disagree" : s === "partial" ? "Held: sources give different detail" : "Held: one source only";
}

/** Counts for a page's dose check. */
export function factCounts(d: DrugPage): Record<FactStatus, number> {
  const c: Record<FactStatus, number> = { agree: 0, disagree: 0, "single-source": 0, partial: 0 };
  for (const f of d.facts) c[f.status]++;
  return c;
}

/** Plain text of one page for the AI connector: held numbers listed per source, never merged. */
export function renderDrug(d: DrugPage): string {
  const L: string[] = [`${d.name} (${d.class}). Routes: ${d.routes.join(", ")}.`, `Status: ${d.review.status}. ${d.disclaimer}`];
  if (d.boxedWarning) L.push("", `Boxed warning: ${d.boxedWarning}`);
  L.push("", "Dose check (structured numbers compared across independent sources):");
  for (const f of d.facts) {
    if (f.status === "agree") L.push(`- ${f.population} [${f.id}]: ${formatDose(f.sources.find((s) => s.role === "primary")?.value ?? f.sources[0]?.value ?? null)} (agrees in ${f.independentSources} sources)`);
    else {
      L.push(`- ${f.population} [${f.id}]: ${statusLabel(f.status)}. No value chosen.`);
      for (const s of f.sources) L.push(`    - ${s.publisher}: ${formatDose(s.value)}${s.where ? ` (read at: ${readAt(s.where)})` : ""}`);
    }
  }
  const sec = (t: string, xs: string[]) => { if (xs.length) L.push("", `${t} (our summary of the sources):`, ...xs.map((x) => `- ${x}`)); };
  sec("Adults", d.adult); sec("Children", d.paediatric);
  L.push("", `Maximum: ${d.maxDose}`);
  sec("Kidney", d.renal); L.push("", `Liver: ${d.hepatic}`);
  sec("Do not use", d.contraindications); sec("Key warnings", d.keyWarnings); sec("Flags for the reviewer", d.flags);
  L.push("", "Sources:", ...d.citations.map((c) => `- ${c.title}. ${c.publisher}, ${c.edition}. ${c.url} (accessed ${c.accessed})`));
  return L.join("\n");
}
