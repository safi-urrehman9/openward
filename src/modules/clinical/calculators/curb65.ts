import type { CalculatorSpec, Warning } from "../../../core/types.js";
import { K } from "../constants.js";
import { buildResult, num } from "../../../core/validate.js";

export interface Curb65Input {
  confusion: boolean;
  urea: number;
  ureaUnit: "mmol/L" | "mg/dL urea" | "mg/dL BUN";
  respiratoryRate: number;
  systolicBp: number;
  diastolicBp: number;
  age: number;
}

/** Convert any supported urea unit to mmol/L. Indian labs usually report blood urea in mg/dL; US labs report BUN. */
export function ureaToMmol(value: number, unit: Curb65Input["ureaUnit"]): number {
  if (unit === "mmol/L") return value;
  if (unit === "mg/dL urea") return value / K.units.ureaMgdlPerMmol.value;
  return value * K.units.bunMmolPerMgdl.value;
}

export const curb65: CalculatorSpec<Curb65Input> = {
  id: "curb65", version: "1.1.0", name: "CURB-65 pneumonia severity", category: "respiratory",
  summary: "Scores community-acquired pneumonia severity at presentation (0-5) with published 30-day mortality.",
  inputs: [
    { name: "confusion", label: "New confusion", type: "boolean", description: "New mental confusion (e.g. AMTS ≤8 or new disorientation)." },
    { name: "urea", label: "Urea", type: "number", min: 0, max: 400, description: "Serum or blood urea, in the unit given by ureaUnit." },
    { name: "ureaUnit", label: "Urea unit", type: "enum", options: ["mmol/L", "mg/dL urea", "mg/dL BUN"], description: "mmol/L (UK), mg/dL blood urea (India), or mg/dL urea nitrogen BUN (US)." },
    { name: "respiratoryRate", label: "Respiratory rate", type: "number", unit: "/min", min: 0, max: 80, description: "Breaths per minute." },
    { name: "systolicBp", label: "Systolic BP", type: "number", unit: "mmHg", min: 30, max: 300, description: "Systolic blood pressure." },
    { name: "diastolicBp", label: "Diastolic BP", type: "number", unit: "mmHg", min: 10, max: 200, description: "Diastolic blood pressure." },
    { name: "age", label: "Age", type: "number", unit: "years", min: 18, max: 120, description: "Age in years. Derived in adults only." },
  ],
  citations: ["lim-2003-curb65"], knowledgeBase: ["curb65", "units"],
  limitations: [
    "Validated in adults with community-acquired pneumonia; not for hospital-acquired or aspiration pneumonia, or children.",
    "Urea threshold is strictly greater than 7 mmol/L (≈ 42 mg/dL urea, ≈ 19.6 mg/dL BUN).",
  ],
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute(i) {
    const k = K.curb65;
    const ureaMmol = ureaToMmol(i.urea, i.ureaUnit);
    const crit = {
      confusion: i.confusion,
      urea: ureaMmol > k.ureaThresholdMmol.value,
      respiratoryRate: i.respiratoryRate >= k.respRateThreshold.value,
      bloodPressure: i.systolicBp < k.sbpThreshold.value || i.diastolicBp <= k.dbpThreshold.value,
      age: i.age >= k.ageThreshold.value,
    };
    // Display names for the criteria met (the same thresholds as above, read from the constants).
    const critLabel: Record<keyof typeof crit, string> = {
      confusion: "Confusion",
      urea: `Urea over ${k.ureaThresholdMmol.value} mmol/L`,
      respiratoryRate: `Respiratory rate ${k.respRateThreshold.value}/min or more`,
      bloodPressure: `Systolic under ${k.sbpThreshold.value} or diastolic ${k.dbpThreshold.value} mmHg or less`,
      age: `Age ${k.ageThreshold.value} or older`,
    };
    const score = Object.values(crit).filter(Boolean).length;
    const mortality = k.mortalityPct[score];
    const warnings: Warning[] = [];
    if (i.systolicBp <= i.diastolicBp) warnings.push({ severity: "caution", code: "bp-inverted", message: "Systolic is not above diastolic; check the blood pressure entry." });
    if (Math.abs(ureaMmol - k.ureaThresholdMmol.value) < 0.25)
      warnings.push({ severity: "info", code: "urea-near-threshold", message: `Urea ${ureaMmol.toFixed(2)} mmol/L is close to the 7 mmol/L cut-off; unit choice decides this point.` });
    if (score === 2) warnings.push({ severity: "caution", code: "mortality-score2-abstract",
      message: "The paper's abstract prints 3% for score 2, lower than its 3.2% for score 1. It is shown as published but has not been checked against the paper's full-text tables; treat it as unverified." });
    const band = score <= 1 ? "low" : score === 2 ? "moderate" : "high";
    return buildResult(this, {
      score: { label: "CURB-65 score", value: score, raw: score, citations: ["lim-2003-curb65"] },
      ureaMmol: num("Urea", ureaMmol, "mmol/L", ["si-units-urea"], 2),
      mortality30d: { label: "30-day mortality in derivation/validation cohorts", value: mortality, unit: "%", raw: mortality, citations: ["lim-2003-curb65"] },
      riskBand: { label: "Risk band", value: band, citations: ["lim-2003-curb65"] },
      criteriaMet: { label: "Criteria met", value: (Object.keys(crit) as Array<keyof typeof crit>).filter((n) => crit[n]).map((n) => critLabel[n]).join("; ") || "none", citations: ["lim-2003-curb65"] },
    }, [
      `CURB-65 = ${score}: published 30-day mortality ${mortality}%.`,
      "Lim 2003 grouped 0-1 as low risk, 2 as intermediate and 3-5 as high risk; management thresholds follow local guidelines.",
    ], warnings);
  },
};
