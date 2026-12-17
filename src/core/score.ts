/**
 * Declarative points-based scores. A score is a list of items (yes/no, one-of choices, or a number that
 * falls into bands), a total, and optional strata on the total. The engine holds no clinical content:
 * each module supplies its definitions with their sources, and tests re-type every points table by hand
 * from the source (test/score-pins.ts) so a typo in either copy fails CI.
 */
import type { CalculatorSpec, InputField, Output, PointsRow, Warning } from "./types.js";
import { buildResult } from "./validate.js";

/** A numeric band. First matching band wins; a value that matches none scores 0. */
export interface Band { points: number; min?: number; minIncl?: boolean; max?: number; maxIncl?: boolean; label: string }
export interface ChoiceOption { value: string; points: number | null }

export type ScoreItem =
  | { kind: "bool"; name: string; label: string; points: number; description: string }
  | { kind: "choice"; name: string; label: string; options: ChoiceOption[]; description: string }
  | { kind: "number"; name: string; label: string; unit: string; min: number; max: number; bands: Band[]; description: string };

export interface Stratum { min: number; max: number; label: string; detail?: string }

export interface ExtraResult { outputs?: Record<string, Output>; interpretation?: string[]; warnings?: Warning[] }

export interface ScoreDef {
  id: string; version: string; name: string; category: CalculatorSpec["category"]; summary: string;
  citations: string[];
  source: NonNullable<CalculatorSpec["sourceCheck"]>;
  items: ScoreItem[];
  scoreLabel: string;
  /** Strata on the total, checked in order (inclusive bounds). */
  strata: Stratum[];
  stratumLabel?: string;
  limitations: string[];
  /** Replaces the generated input fields (e.g. one urea field with a unit, mapped to an item in prepare). */
  inputs?: InputField[];
  /** Maps validated input to item values; may add outputs (unit conversions) and warnings. */
  prepare?: (input: Record<string, unknown>) => { values: Record<string, unknown>; outputs?: Record<string, Output>; warnings?: Warning[]; interpretation?: string[] };
  /** Turns the sum into the reported value (e.g. a grade that cannot exceed V). */
  finalize?: (sum: number) => number;
  /** Score-specific extras (alternative strata, near-threshold warnings) computed from the same input. */
  extra?: (input: Record<string, unknown>, total: number, points: Record<string, number | null>) => ExtraResult;
}

export function bandOf(bands: Band[], x: number): Band | undefined {
  return bands.find((b) =>
    (b.min === undefined || (b.minIncl === false ? x > b.min : x >= b.min)) &&
    (b.max === undefined || (b.maxIncl === false ? x < b.max : x <= b.max)));
}

export function itemPoints(item: ScoreItem, v: unknown): number | null {
  if (item.kind === "bool") return v === true ? item.points : 0;
  if (item.kind === "choice") {
    const o = item.options.find((x) => x.value === v);
    if (!o) throw new Error(`${item.name}: unknown option ${String(v)}`);
    return o.points;
  }
  return bandOf(item.bands, v as number)?.points ?? 0;
}

function field(item: ScoreItem): InputField {
  if (item.kind === "bool") return { name: item.name, label: item.label, type: "boolean", description: `${item.description} (+${item.points})` };
  if (item.kind === "choice") return { name: item.name, label: item.label, type: "enum", options: item.options.map((o) => o.value), description: item.description };
  return { name: item.name, label: item.label, type: "number", unit: item.unit, min: item.min, max: item.max, description: item.description };
}

export function pointsTable(def: Pick<ScoreDef, "items" | "source">): PointsRow[] {
  const c = def.source.citation;
  return def.items.flatMap((it): PointsRow[] => {
    if (it.kind === "bool") return [{ item: it.label, choice: "Yes", points: it.points, citation: c }];
    if (it.kind === "choice") return it.options.map((o) => ({ item: it.label, choice: o.value, points: o.points, citation: c }));
    return it.bands.map((b) => ({ item: it.label, choice: `${b.label} ${it.unit}`.trim(), points: b.points, citation: c }));
  });
}

export function stratumOf(strata: Stratum[], total: number): Stratum | undefined {
  return strata.find((s) => total >= s.min && total <= s.max);
}

export const SOURCE_NOTE: Record<"abstract" | "secondary", string> = {
  abstract: "The points were checked against the original paper's abstract only; the full text was not available to us.",
  secondary: "The points were checked against a published reproduction of the original, not the original itself.",
};

export function makeScore(def: ScoreDef): CalculatorSpec {
  const primary = def.source.citation;
  return {
    id: def.id, version: def.version, name: def.name, category: def.category, summary: def.summary,
    inputs: def.inputs ?? def.items.map(field), citations: def.citations, knowledgeBase: [],
    pointsTable: pointsTable(def), sourceCheck: def.source,
    limitations: def.limitations,
    review: { reviewer: null, date: null, status: "unreviewed" },
    // Exposed for tests (band-edge pins); not part of the public spec.
    ...({ __items: def.items } as object),
    compute(raw: Record<string, unknown>) {
      const prep = def.prepare ? def.prepare(raw) : { values: raw };
      const input = prep.values;
      const pts: Record<string, number | null> = {};
      for (const it of def.items) if (input[it.name] !== undefined) pts[it.name] = itemPoints(it, input[it.name]);
      const sum = Object.values(pts).reduce<number>((a, p) => a + (p ?? 0), 0);
      const total = def.finalize ? def.finalize(sum) : sum;
      const untestable = def.items.filter((it) => pts[it.name] === null).map((it) => it.label);
      const parts = def.items.filter((it) => it.name in pts)
        .map((it) => `${it.label} ${pts[it.name] === null ? "untestable" : pts[it.name]}`);
      const outputs: Record<string, Output> = {
        score: { label: def.scoreLabel, value: total, raw: total, citations: [primary] },
        breakdown: { label: "Points by item", value: parts.join("; "), citations: [primary] },
      };
      if (prep.outputs) Object.assign(outputs, prep.outputs);
      const interpretation = [`${def.scoreLabel} = ${total}.`, ...(prep.interpretation ?? [])];
      const s = stratumOf(def.strata, total);
      if (s) {
        outputs.stratum = { label: def.stratumLabel ?? "Category", value: s.label, citations: [primary] };
        if (s.detail) interpretation.push(s.detail);
      }
      const warnings: Warning[] = [];
      if (untestable.length) warnings.push({ severity: "caution", code: "untestable-items",
        message: `${untestable.join(", ")} recorded as untestable and not added; the total understates what a fully testable patient would score.` });
      if (def.source.check !== "read") warnings.push({ severity: "info", code: "source-not-full-text",
        message: `${SOURCE_NOTE[def.source.check]}${def.source.note ? " " + def.source.note : ""}` });
      if (prep.warnings) warnings.unshift(...prep.warnings);
      const x = def.extra?.(raw, total, pts);
      if (x?.outputs) Object.assign(outputs, x.outputs);
      if (x?.interpretation) interpretation.push(...x.interpretation);
      if (x?.warnings) warnings.unshift(...x.warnings);
      return buildResult({ id: def.id, version: def.version, citations: def.citations }, outputs, interpretation, warnings);
    },
  };
}
