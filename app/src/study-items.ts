/**
 * The items the study layer tracks, built from the case and strip lists. Imported only by pages that
 * load on demand, so the case data stays out of the start-up download.
 */
import { NEURO_CASES, type NeuroCase } from "../../src/modules/clinical/cases/neuro.js";
import { ECG_CASES } from "../../src/modules/clinical/ecg/cases.js";
import { DRUGS } from "../../src/modules/clinical/drugs/data.js";

export interface StudyItem { id: string; group: "case" | "ecg" | "drug"; parent: string; href: string; title: string; detail: string }

/** One item per answerable question; "show answer" steps are not marked, so they are not tracked. */
export const caseQuestionIds = (c: NeuroCase): string[] =>
  c.steps.flatMap((s, i) => (s.kind === "reveal" ? [] : [`case:${c.id}:${i}`]));

export const ecgItemId = (id: string) => `ecg:${id}`;
export const caseMarkId = (id: string) => `case:${id}`;
export const drugItemId = (id: string) => `drug:${id}`;

export function studyItems(): StudyItem[] {
  const out: StudyItem[] = [];
  for (const c of NEURO_CASES) c.steps.forEach((s, i) => {
    if (s.kind !== "reveal") out.push({ id: `case:${c.id}:${i}`, group: "case", parent: c.id, href: `#/cases/${c.id}`, title: c.title, detail: s.question });
  });
  ECG_CASES.forEach((c, i) => out.push({ id: ecgItemId(c.id), group: "ecg", parent: c.id, href: `#/ecg/${c.id}`, title: `Strip ${i + 1}`, detail: `${c.level[0].toUpperCase()}${c.level.slice(1)} strip` }));
  for (const d of DRUGS) out.push({ id: drugItemId(d.id), group: "drug", parent: d.id, href: `#/drugs/quiz?id=${d.id}`, title: d.name, detail: "Drug group question" });
  return out;
}
