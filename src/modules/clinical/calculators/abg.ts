import type { CalculatorSpec, Warning } from "../../../core/types.js";
import { K } from "../constants.js";
import { buildResult, num } from "../../../core/validate.js";

export interface AbgInput {
  ph: number; pco2: number; hco3: number;
  sodium?: number; chloride?: number; albumin?: number;
  chronicity?: "acute" | "chronic" | "unknown";
}

/**
 * Implementation tolerances that are NOT clinical constants. Kept separate and named so reviewers can see them.
 * HH_TOLERANCE: max |measured pH − Henderson-Hasselbalch pH| before we flag the gas as internally inconsistent.
 * RESP_COMP_TOLERANCE: ± band (mmol/L) around the expected HCO3 for respiratory disorders (the source gives point estimates).
 */
export const IMPLEMENTATION_TOLERANCES = { HH_TOLERANCE: 0.05, RESP_COMP_TOLERANCE: 2 } as const;

export type Disorder = "metabolic acidosis" | "metabolic alkalosis" | "respiratory acidosis" | "respiratory alkalosis";

export const abg: CalculatorSpec<AbgInput> = {
  id: "abg", version: "1.0.0", name: "ABG interpretation (stepwise, with compensation and anion gap)", category: "acid-base",
  summary: "Primary disorder, expected compensation (Winter's and related rules), anion gap with albumin correction, delta ratio.",
  inputs: [
    { name: "ph", label: "pH", type: "number", min: 6.5, max: 8.0, description: "Arterial pH." },
    { name: "pco2", label: "pCO2", type: "number", unit: "mmHg", min: 5, max: 200, description: "Arterial pCO2 in mmHg (kPa × 7.50)." },
    { name: "hco3", label: "HCO3", type: "number", unit: "mmol/L", min: 1, max: 80, description: "Bicarbonate." },
    { name: "sodium", label: "Sodium", type: "number", unit: "mmol/L", min: 90, max: 200, optional: true, description: "For anion gap." },
    { name: "chloride", label: "Chloride", type: "number", unit: "mmol/L", min: 50, max: 160, optional: true, description: "For anion gap." },
    { name: "albumin", label: "Albumin", type: "number", unit: "g/dL", min: 0.5, max: 7, optional: true, description: "For albumin-corrected anion gap." },
    { name: "chronicity", label: "Respiratory chronicity", type: "enum", options: ["acute", "chronic", "unknown"], optional: true, description: "Acute (<3-5 days) or chronic, for respiratory disorders." },
  ],
  citations: ["ucsf-acid-base", "rastegar-2007-delta", "merck-henderson-hasselbalch", "msd-acid-base-page"], knowledgeBase: ["acidBase"],
  limitations: [
    "Teaching aid: interpretation must be correlated with history, examination and other labs.",
    "A normal pH can hide mixed disorders; the tool checks pCO2 and HCO3 independently.",
    "Uses arterial values; venous gases differ.",
  ],
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute(i) {
    const k = K.acidBase;
    const warnings: Warning[] = [];
    const interp: string[] = [];
    const outputs: Record<string, ReturnType<typeof num> | { label: string; value: string | boolean | number | null; citations: string[] }> = {};

    // 0. Internal consistency (Henderson-Hasselbalch).
    const hhPh = k.hhPka.value + Math.log10(i.hco3 / (k.hhCo2Solubility.value * i.pco2));
    outputs.hhPh = num("Henderson-Hasselbalch pH", hhPh, "", ["merck-henderson-hasselbalch"], 2);
    if (Math.abs(hhPh - i.ph) > IMPLEMENTATION_TOLERANCES.HH_TOLERANCE)
      warnings.push({ severity: "caution", code: "hh-inconsistent", message: `pH, pCO2 and HCO3 disagree (calculated pH ${hhPh.toFixed(2)}). Check for a transcription error or a mismatched sample.` });

    // 1. pH status and the abnormal components.
    const status = i.ph < k.acidemiaPh.value ? "acidemia" : i.ph > k.alkalemiaPh.value ? "alkalemia" : "normal pH";
    outputs.status = { label: "pH status", value: status, citations: ["ucsf-acid-base"] };
    const metAcid = i.hco3 < k.metAcidHco3.value, metAlk = i.hco3 > k.metAlkHco3.value;
    const respAcid = i.pco2 > k.respAcidPco2.value, respAlk = i.pco2 < k.respAlkPco2.value;
    // Sources draw the normal ranges differently (UCSF 7.38-7.42, HCO3 22-26, pCO2 38-42; MSD 7.35-7.45,
    // HCO3 24-28, pCO2 38-40). Say so when a value sits between the two sets of cut-offs.
    const between: string[] = [];
    if ((i.ph < k.acidemiaPh.value) !== (i.ph < k.msdAcidemiaPh.value) || (i.ph > k.alkalemiaPh.value) !== (i.ph > k.msdAlkalemiaPh.value)) between.push(`pH ${i.ph}`);
    if ((i.hco3 < k.metAcidHco3.value) !== (i.hco3 < k.msdMetAcidHco3.value) || (i.hco3 > k.metAlkHco3.value) !== (i.hco3 > k.msdMetAlkHco3.value)) between.push(`HCO3 ${i.hco3}`);
    if ((i.pco2 > k.respAcidPco2.value) !== (i.pco2 > k.msdRespAcidPco2.value)) between.push(`pCO2 ${i.pco2}`);
    if (between.length)
      warnings.push({ severity: "info", code: "cutoffs-differ", message: `${between.join(", ")}: sources draw the normal range differently. This calculator uses UCSF's (pH ${k.acidemiaPh.value}-${k.alkalemiaPh.value}, HCO3 ${k.metAcidHco3.value}-${k.metAlkHco3.value}, pCO2 ${k.respAlkPco2.value}-${k.respAcidPco2.value}); the MSD Manual uses pH ${k.msdAcidemiaPh.value}-${k.msdAlkalemiaPh.value}, HCO3 ${k.msdMetAcidHco3.value}-${k.msdMetAlkHco3.value}, pCO2 up to ${k.msdRespAcidPco2.value}. Read borderline values in context.` });

    const disorders: Disorder[] = [];
    let primary: Disorder | null = null;
    if (status === "acidemia") {
      if (metAcid && respAcid) disorders.push("metabolic acidosis", "respiratory acidosis");
      else if (metAcid) primary = "metabolic acidosis";
      else if (respAcid) primary = "respiratory acidosis";
    } else if (status === "alkalemia") {
      if (metAlk && respAlk) disorders.push("metabolic alkalosis", "respiratory alkalosis");
      else if (metAlk) primary = "metabolic alkalosis";
      else if (respAlk) primary = "respiratory alkalosis";
    } else {
      if (metAcid && respAlk) disorders.push("metabolic acidosis", "respiratory alkalosis");
      else if (metAlk && respAcid) disorders.push("metabolic alkalosis", "respiratory acidosis");
      else if (metAcid || metAlk || respAcid || respAlk) interp.push("pH is normal but pCO2 or HCO3 is abnormal: consider a mixed or fully compensated chronic disorder.");
    }
    if (status !== "normal pH" && !primary && disorders.length === 0)
      warnings.push({ severity: "caution", code: "no-primary", message: "pH is abnormal but neither pCO2 nor HCO3 crosses its threshold; recheck values." });
    if (disorders.length) interp.push(`Mixed disorder: ${disorders.join(" + ")}.`);

    // 2. Compensation for a single primary disorder.
    if (primary === "metabolic acidosis") {
      const exp = k.winterSlope.value * i.hco3 + k.winterIntercept.value, tol = k.winterTolerance.value;
      outputs.expectedPco2Low = num("Expected pCO2 (low)", exp - tol, "mmHg", ["ucsf-acid-base"], 1);
      outputs.expectedPco2High = num("Expected pCO2 (high)", exp + tol, "mmHg", ["ucsf-acid-base"], 1);
      disorders.push(primary);
      if (i.pco2 > exp + tol) { disorders.push("respiratory acidosis"); interp.push(`pCO2 ${i.pco2} is above Winter's range ${(exp - tol).toFixed(1)}-${(exp + tol).toFixed(1)}: concomitant respiratory acidosis.`); }
      else if (i.pco2 < exp - tol) { disorders.push("respiratory alkalosis"); interp.push(`pCO2 ${i.pco2} is below Winter's range ${(exp - tol).toFixed(1)}-${(exp + tol).toFixed(1)}: concomitant respiratory alkalosis.`); }
      else interp.push(`Appropriate respiratory compensation (Winter's range ${(exp - tol).toFixed(1)}-${(exp + tol).toFixed(1)} mmHg).`);
    } else if (primary === "metabolic alkalosis") {
      const exp = k.metAlkSlope.value * (i.hco3 - k.normalHco3.value) + k.normalPco2.value, tol = k.winterTolerance.value;
      outputs.expectedPco2Low = num("Expected pCO2 (low)", exp - tol, "mmHg", ["ucsf-acid-base"], 1);
      outputs.expectedPco2High = num("Expected pCO2 (high)", exp + tol, "mmHg", ["ucsf-acid-base"], 1);
      disorders.push(primary);
      if (i.pco2 > exp + tol) { disorders.push("respiratory acidosis"); interp.push("pCO2 above expected: concomitant respiratory acidosis."); }
      else if (i.pco2 < exp - tol) { disorders.push("respiratory alkalosis"); interp.push("pCO2 below expected: concomitant respiratory alkalosis."); }
      else interp.push(`Appropriate respiratory compensation (expected pCO2 ${(exp - tol).toFixed(1)}-${(exp + tol).toFixed(1)} mmHg).`);
    } else if (primary === "respiratory acidosis" || primary === "respiratory alkalosis") {
      const acid = primary === "respiratory acidosis";
      const d = i.pco2 - k.normalPco2.value; // positive in acidosis, negative in alkalosis
      const acute = k.normalHco3.value + (acid ? k.respAcidAcute.value : k.respAlkAcute.value) * d;
      const chronic = k.normalHco3.value + (acid ? k.respAcidChronic.value : k.respAlkChronic.value) * d;
      const t = IMPLEMENTATION_TOLERANCES.RESP_COMP_TOLERANCE;
      outputs.expectedHco3Acute = num("Expected HCO3 if acute", acute, "mmol/L", ["ucsf-acid-base"], 1);
      outputs.expectedHco3Chronic = num("Expected HCO3 if chronic", chronic, "mmol/L", ["ucsf-acid-base"], 1);
      disorders.push(primary);
      const ch = i.chronicity ?? "unknown";
      const lo = Math.min(acute, chronic), hi = Math.max(acute, chronic);
      const [bandLo, bandHi] = ch === "acute" ? [acute - t, acute + t] : ch === "chronic" ? [chronic - t, chronic + t] : [lo - t, hi + t];
      if (i.hco3 > bandHi) { disorders.push("metabolic alkalosis"); interp.push("HCO3 higher than expected compensation: concomitant metabolic alkalosis."); }
      else if (i.hco3 < bandLo) { disorders.push("metabolic acidosis"); interp.push("HCO3 lower than expected compensation: concomitant metabolic acidosis."); }
      else if (ch === "unknown") {
        const nearAcute = Math.abs(i.hco3 - acute) <= t, nearChronic = Math.abs(i.hco3 - chronic) <= t;
        interp.push(nearAcute && !nearChronic ? "HCO3 fits an acute process." : nearChronic && !nearAcute ? "HCO3 fits a chronic process." : "HCO3 lies between acute and chronic expectations (acute-on-chronic, or evolving).");
      } else interp.push(`HCO3 fits an ${ch} ${primary}.`);
    }

    // 3. Anion gap (only when Na and Cl are given).
    if (i.sodium !== undefined && i.chloride !== undefined) {
      const ag = i.sodium - i.chloride - i.hco3;
      outputs.anionGap = num("Anion gap", ag, "mmol/L", ["ucsf-acid-base"], 1);
      let agUsed = ag;
      if (i.albumin !== undefined) {
        agUsed = ag + k.albuminAgFactor.value * (4 - i.albumin);
        outputs.correctedAnionGap = num("Albumin-corrected anion gap", agUsed, "mmol/L", ["ucsf-acid-base"], 1);
      } else warnings.push({ severity: "info", code: "no-albumin", message: "Albumin not given; low albumin hides a raised anion gap." });
      const high = agUsed > k.normalAnionGap.value;
      outputs.highAnionGap = { label: "Raised anion gap", value: high, citations: ["ucsf-acid-base"] };
      if (high) {
        if (!disorders.includes("metabolic acidosis")) disorders.push("metabolic acidosis");
        interp.push(`Raised anion gap (${agUsed.toFixed(1)}): high anion gap metabolic acidosis is present.`);
        const dHco3 = k.normalHco3.value - i.hco3;
        if (dHco3 > 0) {
          const ratio = (agUsed - k.normalAnionGap.value) / dHco3;
          outputs.deltaRatio = num("Delta ratio (ΔAG/ΔHCO3)", ratio, "", ["rastegar-2007-delta"], 2);
          if (ratio < k.deltaRatioLow.value) interp.push("Delta ratio < 1: concurrent normal anion gap (hyperchloraemic) acidosis.");
          else if (ratio > k.deltaRatioHigh.value) { interp.push("Delta ratio > 2: concurrent metabolic alkalosis."); if (!disorders.includes("metabolic alkalosis")) disorders.push("metabolic alkalosis"); }
          else interp.push("Delta ratio 1-2: consistent with a pure high anion gap acidosis.");
        } else interp.push("HCO3 is not reduced despite a raised gap: concurrent metabolic alkalosis likely.");
      } else if (disorders.includes("metabolic acidosis")) interp.push("Normal anion gap metabolic acidosis.");
    }

    outputs.disorders = { label: "Disorders identified", value: disorders.length ? [...new Set(disorders)].join(" + ") : "none", citations: ["ucsf-acid-base"] };
    if (!disorders.length && status === "normal pH" && !interp.length) interp.push("No acid-base disorder identified from these values.");
    return buildResult(this, outputs as any, interp, warnings);
  },
};
