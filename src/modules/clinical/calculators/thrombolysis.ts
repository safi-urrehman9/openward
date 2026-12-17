import type { CalculatorSpec, Warning } from "../../../core/types.js";
import { K } from "../constants.js";
import { buildResult, num } from "../../../core/validate.js";

const STROKE_LIMITS = [
  "Dose only. Eligibility, contraindications, blood pressure targets and timing must come from the current stroke guideline.",
  "Use measured or best-estimated actual body weight.",
];

export const alteplaseStroke: CalculatorSpec<{ weightKg: number }> = {
  id: "alteplase-stroke", version: "1.0.0", name: "Alteplase dose (acute ischaemic stroke)", category: "stroke",
  summary: "0.9 mg/kg, max 90 mg; 10% bolus over 1 minute, remainder over 60 minutes.",
  inputs: [{ name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 30, max: 300, description: "Actual body weight." }],
  citations: ["activase-label-2022"], knowledgeBase: ["alteplase"], limitations: STROKE_LIMITS,
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute({ weightKg }) {
    const k = K.alteplase;
    const uncapped = k.mgPerKg.value * weightKg;
    const total = Math.min(uncapped, k.maxTotalMg.value);
    const capped = uncapped > k.maxTotalMg.value;
    const bolus = total * k.bolusFraction.value;
    const infusion = total - bolus;
    const warnings: Warning[] = capped ? [{ severity: "caution", code: "capped", message: `Weight-based dose ${uncapped.toFixed(1)} mg exceeds the 90 mg maximum; capped at 90 mg.` }] : [];
    return buildResult(this, {
      totalMg: num("Total dose", total, "mg", ["activase-label-2022"], 1, capped, uncapped),
      bolusMg: num("IV bolus over 1 min", bolus, "mg", ["activase-label-2022"], 1),
      infusionMg: num("Infusion over 60 min", infusion, "mg", ["activase-label-2022"], 1),
      infusionRateMgPerHr: num("Infusion rate", infusion / (k.infusionMinutes.value / 60), "mg/h", ["activase-label-2022"], 1),
    }, [`Total ${total.toFixed(1)} mg: bolus ${bolus.toFixed(1)} mg over 1 minute, then ${infusion.toFixed(1)} mg over 60 minutes.`], warnings);
  },
};

/** Label Table 1 dose for a weight: the row whose [fromKg, toKg) contains it. */
export function tenecteplaseBandMg(weightKg: number): number {
  const row = K.tenecteplase.bands.find((b) => weightKg >= b.fromKg && weightKg < b.toKg);
  if (!row) throw new Error(`No tenecteplase band for ${weightKg} kg`);
  return row.mg.value;
}

const TNK = "tnkase-label-2025";

export const tenecteplaseStroke: CalculatorSpec<{ weightKg: number }> = {
  id: "tenecteplase-stroke", version: "2.0.0", name: "Tenecteplase dose (acute ischaemic stroke)", category: "stroke",
  summary: "0.25 mg/kg single IV bolus over 5 seconds, max 25 mg; dosed by the label's five weight bands (Table 1).",
  inputs: [{ name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 30, max: 300, description: "Actual body weight." }],
  citations: [TNK], knowledgeBase: ["tenecteplase"],
  limitations: [...STROKE_LIMITS,
    "Stroke dose differs from the myocardial-infarction dose (up to 50 mg). Never use the MI table for stroke.",
    "Some hospital charts use narrower weight bands than the label; this tool follows the US label (Revised 02/2025)."],
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute({ weightKg }) {
    const k = K.tenecteplase;
    const exact = Math.min(k.mgPerKg.value * weightKg, k.maxMg.value);
    const band = tenecteplaseBandMg(weightKg);
    const capped = k.mgPerKg.value * weightKg > k.maxMg.value;
    const ml = band / k.concentrationMgPerMl.value;
    const warnings: Warning[] = [];
    if (capped) warnings.push({ severity: "caution", code: "capped", message: "Weight-based dose exceeds 25 mg; capped at 25 mg." });
    warnings.push({ severity: "danger", code: "mi-dose-confusion", message: "Stroke dose only (max 25 mg). The MI regimen is different." });
    return buildResult(this, {
      doseMg: num("Dose (label Table 1 weight band)", band, "mg", [TNK], 1, capped, k.mgPerKg.value * weightKg),
      volumeMl: num("Volume at 5 mg/mL", ml, "mL", [TNK], 1),
      bolusSeconds: num("Give as a single IV bolus over", k.bolusSeconds.value, "s", [TNK], 0),
      exactMg: num("Exact 0.25 mg/kg (for reference)", exact, "mg", [TNK], 2, capped, k.mgPerKg.value * weightKg),
    }, [`Give ${band} mg (${ml.toFixed(1)} mL) as a single IV bolus over 5 seconds.`], warnings);
  },
};
