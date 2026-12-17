import { ValidationError, type InputField, type Result, type Output, type Warning, type CalculatorSpec, DISCLAIMER } from "./types.js";
import { citationIn, moduleOf } from "./registry.js";

/** Greek small mu (U+03BC) and the micro sign (U+00B5) look identical; units are stored with the micro sign. */
export function normaliseMicro(s: string): string { return s.replace(/\u03bc/g, "\u00b5"); }

/** Validates a raw input object against the spec's field list. Rejects unknown fields, NaN, Infinity and out-of-range values. */
export function validateInput(fields: InputField[], raw: unknown): Record<string, unknown> {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new ValidationError("input", "must be an object");
  const obj = raw as Record<string, unknown>;
  const known = new Set(fields.map((f) => f.name));
  for (const k of Object.keys(obj)) if (!known.has(k)) throw new ValidationError(k, "unknown field");
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = obj[f.name];
    if (v === undefined || v === null) {
      if (f.optional) continue;
      throw new ValidationError(f.name, "is required");
    }
    if (f.type === "number") {
      if (typeof v !== "number" || !Number.isFinite(v)) throw new ValidationError(f.name, "must be a finite number");
      if (f.min !== undefined && v < f.min) throw new ValidationError(f.name, `must be ≥ ${f.min}${f.unit ? " " + f.unit : ""}`);
      if (f.max !== undefined && v > f.max) throw new ValidationError(f.name, `must be ≤ ${f.max}${f.unit ? " " + f.unit : ""}`);
    } else if (f.type === "boolean") {
      if (typeof v !== "boolean") throw new ValidationError(f.name, "must be true or false");
    } else if (f.type === "enum") {
      if (typeof v === "string") { const n = normaliseMicro(v); if (n !== v && f.options?.includes(n)) { out[f.name] = n; continue; } }
      if (typeof v !== "string" || !f.options?.includes(v)) throw new ValidationError(f.name, `must be one of: ${f.options?.join(", ")}`);
    }
    out[f.name] = v;
  }
  return out;
}

/** Round half away from zero to a fixed number of decimals (avoids binary float surprises such as 1.005). */
export function round(x: number, dp = 0): number {
  // Shift via the decimal exponent string so 1.005 is treated as written, not as 1.00499999...
  const shifted = Math.round(Number(`${Math.abs(x)}e${dp}`));
  return Math.sign(x) * Number(`${shifted}e${-dp}`);
}

export function num(label: string, raw: number, unit: string, citations: string[], dp = 1, capped?: boolean, uncapped?: number): Output {
  return {
    label, value: round(raw, dp), raw, unit, citations,
    ...(capped !== undefined ? { capped } : {}),
    ...(capped && uncapped !== undefined ? { uncapped: round(uncapped, dp) } : {}),
  };
}

export function buildResult(
  spec: Pick<CalculatorSpec, "id" | "version" | "citations">,
  outputs: Record<string, Output>, interpretation: string[], warnings: Warning[],
): Result {
  const m = moduleOf(spec.id);
  const ids = new Set<string>(spec.citations);
  for (const o of Object.values(outputs)) o.citations.forEach((c) => ids.add(c));
  return {
    calculator: spec.id, calculatorVersion: spec.version, dataVersion: m.dataVersion,
    outputs, interpretation, warnings, citations: [...ids].map((id) => citationIn(m, id)), disclaimer: DISCLAIMER,
  };
}

/** Run a spec end to end: validate, then compute. This is the only entry point the app and MCP server use. */
export function run(spec: CalculatorSpec, raw: unknown): Result {
  const input = validateInput(spec.inputs, raw);
  return spec.compute(input);
}
