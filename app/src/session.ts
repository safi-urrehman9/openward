/**
 * The "Patient" strip's values. They live in this module's memory only: never in localStorage, the
 * address bar or a share link, and a reload clears them. Weight and age are the only things held.
 */
import type { CalculatorSpec, InputField } from "../../src/calc.js";

export interface PatientValues { weightKg: string; ageYears: string }
const empty = (): PatientValues => ({ weightKg: "", ageYears: "" });
let values: PatientValues = empty();
const listeners = new Set<() => void>();

export const patient = {
  get: (): Readonly<PatientValues> => values,
  set(key: keyof PatientValues, value: string): void {
    const v = value.trim();
    values = { ...values, [key]: v === "" || (Number.isFinite(Number(v)) && Number(v) > 0) ? v : values[key] };
    listeners.forEach((f) => f());
  },
  clear(): void { values = empty(); listeners.forEach((f) => f()); },
  /** Returns a function that stops listening. */
  subscribe(f: () => void): () => void { listeners.add(f); return () => void listeners.delete(f); },
};

/** Which patient value a calculator field takes: a number in kg, or an age in years. Anything else is left alone. */
export function patientKey(f: InputField): keyof PatientValues | null {
  if (f.type !== "number") return null;
  if (f.name === "weightKg" && f.unit === "kg") return "weightKg";
  if ((f.name === "ageYears" || f.name === "age") && f.unit === "years") return "ageYears";
  return null;
}

export const patientFields = (spec: CalculatorSpec): { name: string; key: keyof PatientValues }[] =>
  spec.inputs.flatMap((f) => { const key = patientKey(f); return key ? [{ name: f.name, key }] : []; });

/** Calculators where the answer is a dose or has to be read fast. They get the larger answer and 56 px rows. */
export const URGENT_CALCS: ReadonlySet<string> = new Set([
  "alteplase-stroke", "tenecteplase-stroke", "thrombolysis-checklist", "status-epilepticus", "snakebite-asv", "icp-osmotherapy",
  "potassium-infusion", "sodium-correction", "free-water-deficit", "burns-fluids", "maintenance-fluids",
  "gcs", "four-score", "nihss", "news2", "qsofa",
]);

// Back link: count in-app moves so "back" only uses history when there is an in-app page behind this one.
let moves = 0;
const watched = new WeakSet<object>();
export function watchNavigation(win: (Window & typeof globalThis) | null | undefined): void {
  if (!win || watched.has(win)) return;
  watched.add(win);
  win.addEventListener("hashchange", () => { moves++; });
}
export const cameFromApp = (): boolean => moves > 0;
if (typeof window !== "undefined") watchNavigation(window);
