/**
 * Core types. Every number a calculator uses must be traceable to a Citation.
 * Calculators are pure functions: (validated input) -> Result. No I/O, no clock, no randomness.
 */

export type CitationKind = "guideline" | "drug-label" | "original-paper" | "review" | "formulary" | "institutional-protocol" | "reference-calculator";

export interface Citation {
  /** Stable id used by constants, results and tests, e.g. "lim-2003-curb65". */
  id: string;
  kind: CitationKind;
  title: string;
  publisher: string;
  /** Year or edition string as printed by the source. */
  edition: string;
  url: string;
  /** ISO date the source was last read by a maintainer. */
  accessed: string;
  /** Optional DOI / PMID for papers. */
  doi?: string;
  pmid?: string;
}

/** A clinical constant (dose, cap, threshold, coefficient) and where it comes from. */
export interface SourcedConstant {
  value: number;
  unit: string;
  citation: string; // Citation.id
  /** Where in the source, e.g. "Section 2.1" or "Figure 1". */
  locator: string;
  note?: string;
}

export type Severity = "info" | "caution" | "danger";

export interface Warning {
  severity: Severity;
  code: string;
  message: string;
}

export interface Output {
  label: string;
  value: number | string | boolean | null;
  unit?: string;
  /** Unrounded value for numeric outputs, kept for audit and tests. */
  raw?: number;
  /** True when a maximum (cap) changed the value. */
  capped?: boolean;
  /** When capped: the weight-based value before the maximum was applied, so it can be shown beside the cap. */
  uncapped?: number;
  citations: string[];
}

export interface Result {
  calculator: string;
  calculatorVersion: string;
  /** Knowledge-base version the constants were read from. */
  dataVersion: string;
  outputs: Record<string, Output>;
  interpretation: string[];
  warnings: Warning[];
  citations: Citation[];
  disclaimer: string;
}

export interface InputField {
  name: string;
  label: string;
  type: "number" | "boolean" | "enum";
  unit?: string;
  /** Hard physiological limits; values outside are rejected. */
  min?: number;
  max?: number;
  options?: readonly string[];
  optional?: boolean;
  description: string;
}

export interface CalculatorSpec<I = any> {
  id: string;
  version: string;
  name: string;
  category: "renal" | "cardiology" | "respiratory" | "neurology" | "toxicology" | "acid-base" | "stroke" | "critical-care" | "hepatology" | "gastroenterology" | "electrolytes" | "infectious-disease" | "general";
  summary: string;
  inputs: InputField[];
  citations: string[];
  /** Knowledge-base subtrees (keys of K) this calculator reads, for the "show working" view and audits. */
  knowledgeBase: string[];
  /** For points-based scores: the full points table, shown under "Show working". */
  pointsTable?: PointsRow[];
  /** How the numbers were checked against their source; anything but "read" is flagged on every result. */
  sourceCheck?: { citation: string; locator: string; check: "read" | "abstract" | "secondary"; note?: string };
  /** Plain-language limits of use shown with every result. */
  limitations: string[];
  /** Who last reviewed the clinical content and when. Empty until a clinician signs off. */
  review: { reviewer: string | null; date: string | null; status: "unreviewed" | "reviewed" };
  compute: (input: I) => Result;
}

export interface PointsRow { item: string; choice: string; points: number | null; citation: string }

export class ValidationError extends Error {
  constructor(public field: string, message: string) {
    super(`${field}: ${message}`);
    this.name = "ValidationError";
  }
}

export const DISCLAIMER =
  "Educational reference only. Not a medical device and not for diagnosis or treatment decisions. " +
  "Check every dose against the current local protocol and product label, and use clinical judgement.";

/**
 * A module is one domain's content on the shared engine: its sources, its sourced numbers and its tools.
 * Modules never share citations or constants, and each gets its own connector tool prefix, so an AI app
 * that adds one module never mixes in answers from another.
 */
export interface ModuleManifest {
  id: string;
  name: string;
  audience: string;
  /** Shown on every page and result of this module, e.g. an evidence statement. Empty for none. */
  banner: string;
  /** Version of this module's knowledge base; changes whenever any of its numbers changes. */
  dataVersion: string;
  citations: Record<string, Citation>;
  /** The module's knowledge base: nested objects whose leaves are SourcedConstants. */
  knowledgeBase: object;
  calculators: readonly CalculatorSpec[];
}
