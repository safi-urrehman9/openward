import { ValidationError, type CalculatorSpec, type Warning } from "../../../core/types.js";
import { K } from "../constants.js";
import { buildResult, num } from "../../../core/validate.js";

type CreatUnit = "mg/dL" | "µmol/L";
export const creatField = [
  { name: "creatinine", label: "Serum creatinine", type: "number" as const, min: 0.1, max: 2000, description: "Standardised (IDMS-traceable) serum creatinine, in creatinineUnit." },
  { name: "creatinineUnit", label: "Creatinine unit", type: "enum" as const, options: ["mg/dL", "µmol/L"] as const, description: "mg/dL (India, US) or µmol/L (UK, EU)." },
];

export function creatinineToMgdl(v: number, unit: CreatUnit): number {
  return unit === "mg/dL" ? v : v / K.units.creatUmolPerMgdl.value;
}

export function checkCreat(scr: number, _w: Warning[]) {
  if (scr < 0.2 || scr > 20) throw new ValidationError("creatinine", "converts to an implausible value (<0.2 or >20 mg/dL); check the unit");
}

export interface CgInput { age: number; weightKg: number; sex: "female" | "male"; creatinine: number; creatinineUnit: CreatUnit }

export const cockcroftGault: CalculatorSpec<CgInput> = {
  id: "cockcroft-gault", version: "1.0.0", name: "Creatinine clearance (Cockcroft-Gault)", category: "renal",
  summary: "CrCl = (140 − age) × weight / (72 × Scr), × 0.85 if female. mL/min, not indexed to body surface area.",
  inputs: [
    { name: "age", label: "Age", type: "number", unit: "years", min: 18, max: 120, description: "Adults only." },
    { name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 25, max: 300, description: "Body weight. The 1976 paper used actual weight; drug labels may specify otherwise." },
    { name: "sex", label: "Sex", type: "enum", options: ["female", "male"], description: "Sex used in the equation." },
    ...creatField,
  ],
  citations: ["cockcroft-gault-1976"], knowledgeBase: ["cockcroftGault", "units"],
  limitations: [
    "Adults with stable creatinine only; unreliable in acute kidney injury.",
    "Derived in 249 men; the 0.85 female factor was an assumption in the original paper.",
    "In obesity, actual weight overestimates CrCl; follow the drug label's weight convention for dosing.",
  ],
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute(i) {
    const scr = creatinineToMgdl(i.creatinine, i.creatinineUnit);
    const warnings: Warning[] = [];
    checkCreat(scr, warnings);
    const k = K.cockcroftGault;
    let crcl = ((140 - i.age) * i.weightKg) / (k.constant.value * scr);
    if (i.sex === "female") crcl *= k.femaleFactor.value;
    return buildResult(this, {
      crcl: num("Creatinine clearance", crcl, "mL/min", ["cockcroft-gault-1976"], 1),
      creatinineMgdl: num("Creatinine used", scr, "mg/dL", ["si-units-urea"], 2),
    }, [`Estimated CrCl ${crcl.toFixed(1)} mL/min (not BSA-indexed).`], warnings);
  },
};

export interface CkdEpiInput { age: number; sex: "female" | "male"; creatinine: number; creatinineUnit: CreatUnit }

export function kdigoCategory(egfr: number): string {
  for (const [cat, lower] of K.ckdEpi2021.categories) if (egfr >= lower) return cat;
  return "G5";
}

export const ckdEpi2021: CalculatorSpec<CkdEpiInput> = {
  id: "ckd-epi-2021", version: "1.0.0", name: "eGFR (CKD-EPI 2021 creatinine, race-free)", category: "renal",
  summary: "eGFR = 142 × min(Scr/κ,1)^α × max(Scr/κ,1)^−1.200 × 0.9938^age × 1.012 [female].",
  inputs: [
    { name: "age", label: "Age", type: "number", unit: "years", min: 18, max: 120, description: "Adults only." },
    { name: "sex", label: "Sex", type: "enum", options: ["female", "male"], description: "Sex used in the equation." },
    ...creatField,
  ],
  citations: ["ckd-epi-2021", "kdigo-2024-ckd"], knowledgeBase: ["ckdEpi2021", "units"],
  limitations: [
    "Adults with stable creatinine; not valid in AKI, pregnancy, extremes of muscle mass, or amputation.",
    "Result is indexed to 1.73 m²; de-index for drug dosing where the label requires.",
    "GFR category alone does not diagnose CKD; KDIGO requires abnormality for >3 months.",
  ],
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute(i) {
    const k = K.ckdEpi2021;
    const scr = creatinineToMgdl(i.creatinine, i.creatinineUnit);
    const warnings: Warning[] = [];
    checkCreat(scr, warnings);
    const f = i.sex === "female";
    const kappa = f ? k.kappaFemale.value : k.kappaMale.value;
    const alpha = f ? k.alphaFemale.value : k.alphaMale.value;
    const r = scr / kappa;
    let egfr = k.multiplier.value * Math.min(r, 1) ** alpha * Math.max(r, 1) ** k.maxExponent.value * k.ageBase.value ** i.age;
    if (f) egfr *= k.femaleFactor.value;
    const cat = kdigoCategory(egfr);
    return buildResult(this, {
      egfr: num("eGFR", egfr, "mL/min/1.73m²", ["ckd-epi-2021"], 1),
      category: { label: "KDIGO GFR category", value: cat, citations: ["kdigo-2024-ckd"] },
      creatinineMgdl: num("Creatinine used", scr, "mg/dL", ["si-units-urea"], 2),
    }, [`eGFR ${egfr.toFixed(1)} mL/min/1.73m², category ${cat}.`], warnings);
  },
};
