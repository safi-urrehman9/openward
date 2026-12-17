/** Drug reference pages: shapes of the generated data (scripts/build-content.mjs). */
export interface DrugReview { status: "unreviewed" | "signed"; reviewer: string | null; date: string | null }
export interface DrugCitation { id: string; kind: string; title: string; publisher: string; edition: string; url: string; accessed: string }
/** One structured dose number as one source gives it. Any field may be absent. */
export interface DoseValue {
  amount?: number; amountLow?: number; amountHigh?: number; max?: number; maxDaily?: number;
  intervalHours?: number; durationDays?: number; unit?: string; per?: string; route?: string;
}
export interface FactSource { id: string; kind: string; role: string; publisher: string; version: string; url: string; retrieved: string; where: string; value: DoseValue | null }
/**
 * agree: two or more independent sources give the same number.
 * partial: the shared numbers match but one source gives a number the others leave out (stricter than the gate).
 * disagree / single-source / partial: HELD. No value is chosen; each source's number is shown with its name until a doctor decides.
 */
export type FactStatus = "agree" | "disagree" | "single-source" | "partial";
export interface DoseFact { id: string; population: string; status: FactStatus; diffs: string[]; independentSources: number; review: DrugReview; sources: FactSource[] }
export interface DrugPage {
  id: string; name: string; class: string; routes: string[]; review: DrugReview; disclaimer: string; sourceCheckedOn: string; wording: string;
  boxedWarning: string | null; adult: string[]; paediatric: string[]; maxDose: string; renal: string[]; hepatic: string;
  contraindications: string[]; keyWarnings: string[]; flags: string[]; citations: DrugCitation[]; facts: DoseFact[];
}
