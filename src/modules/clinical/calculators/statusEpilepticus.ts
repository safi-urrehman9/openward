import type { CalculatorSpec, Output, Warning } from "../../../core/types.js";
import { K } from "../constants.js";
import { buildResult, num } from "../../../core/validate.js";

export interface SeInput { weightKg: number; ageYears: number; cardiacDisease?: boolean }

const capped = (label: string, perKg: number, w: number, max: number, unit: string, cite: string): Output =>
  num(label, Math.min(perKg * w, max), unit, [cite], 0, perKg * w > max, perKg * w);

export const statusEpilepticus: CalculatorSpec<SeInput> = {
  id: "status-epilepticus", version: "1.1.0", name: "Status epilepticus drug doses (AES 2016)", category: "neurology",
  summary: "Weight-based first- and second-line doses from the AES 2016 algorithm, every dose capped at its published maximum; phenytoin with its 2 g cap and rate limit.",
  inputs: [
    { name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 3, max: 250, description: "Actual body weight." },
    { name: "ageYears", label: "Age", type: "number", unit: "years", min: 0, max: 120, description: "Used for the phenytoin rate limit (≥65 years)." },
    { name: "cardiacDisease", label: "Cardiac disease", type: "boolean", optional: true, description: "Slows the maximum phenytoin rate to 25 mg/min." },
  ],
  citations: ["aes-2016-cse", "msf-phenytoin-inj", "phenytoin-inj-label-hikma-2025", "silbergleit-2011-rampart"], knowledgeBase: ["statusEpilepticus"],
  limitations: [
    "Give ONE first-line benzodiazepine option and ONE second-line option; these are alternatives, not a sequence of all drugs.",
    "Benzodiazepine dose may be repeated once (lorazepam, diazepam IV) per AES 2016; midazolam IM is a single dose.",
    "Third-line (refractory) therapy is anaesthetic-level care and is not calculated here.",
    "Doses from the US AES algorithm; check against the Indian/local protocol and available formulations.",
  ],
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute({ weightKg: w, ageYears, cardiacDisease }) {
    const k = K.statusEpilepticus;
    const warnings: Warning[] = [];
    const o: Record<string, Output> = {};

    // Phase 1 (5-20 min): benzodiazepines.
    if (w > k.midazolamImAdultMinKg.value) o.midazolamIm = num("Midazolam IM (single dose)", k.midazolamImAdultMg.value, "mg", ["aes-2016-cse"], 0);
    else if (w >= k.midazolamImChildMinKg.value) o.midazolamIm = num("Midazolam IM (single dose)", k.midazolamImChildMg.value, "mg", ["aes-2016-cse"], 0);
    else {
      o.midazolamIm = { label: "Midazolam IM (single dose)", value: null, citations: ["aes-2016-cse"] };
      warnings.push({ severity: "caution", code: "midazolam-under-13kg", message: "AES 2016 gives no IM midazolam dose under 13 kg; use the local paediatric protocol." });
    }
    const lzExact = k.lorazepamMgPerKg.value * w;
    o.lorazepamIv = num("Lorazepam IV (may repeat once)", Math.min(lzExact, k.lorazepamMaxMg.value), "mg", ["aes-2016-cse"], 1, lzExact > k.lorazepamMaxMg.value, lzExact);
    const dzLo = Math.min(k.diazepamMgPerKgLow.value * w, k.diazepamMaxMg.value);
    const dzHi = Math.min(k.diazepamMgPerKgHigh.value * w, k.diazepamMaxMg.value);
    o.diazepamIvLow = num("Diazepam IV, low end (0.15 mg/kg)", dzLo, "mg", ["aes-2016-cse"], 1, k.diazepamMgPerKgLow.value * w > k.diazepamMaxMg.value, k.diazepamMgPerKgLow.value * w);
    o.diazepamIvHigh = num("Diazepam IV, high end (0.2 mg/kg)", dzHi, "mg", ["aes-2016-cse"], 1, k.diazepamMgPerKgHigh.value * w > k.diazepamMaxMg.value, k.diazepamMgPerKgHigh.value * w);
    const pb = k.phenobarbitalMgPerKg.value * w;
    o.phenobarbitalFirstLine = num("Phenobarbital IV if no benzodiazepine available (single dose)", pb, "mg", ["aes-2016-cse"], 0);

    // Phase 2 (20-40 min): one of these, single dose.
    o.fosphenytoin = capped("Fosphenytoin IV", k.fosphenytoinMgPePerKg.value, w, k.fosphenytoinMaxMgPe.value, "mg PE", "aes-2016-cse");
    o.valproate = capped("Valproic acid IV", k.valproateMgPerKg.value, w, k.valproateMaxMg.value, "mg", "aes-2016-cse");
    o.levetiracetam = capped("Levetiracetam IV", k.levetiracetamMgPerKg.value, w, k.levetiracetamMaxMg.value, "mg", "aes-2016-cse");
    o.phenobarbitalSecondLine = num("Phenobarbital IV if no other second-line option (single dose)", pb, "mg", ["aes-2016-cse"], 0);
    o.phenytoin = capped("Phenytoin IV (if fosphenytoin unavailable)", k.phenytoinMgPerKg.value, w, k.phenytoinMaxMg.value, "mg", "msf-phenytoin-inj");

    // Phenytoin minimum infusion time from the rate limit.
    const pht = Math.min(k.phenytoinMgPerKg.value * w, k.phenytoinMaxMg.value);
    let minMinutes: number, rateNote: string;
    if (w <= k.phenytoinChildRateMaxKg.value) {
      minMinutes = pht / (k.phenytoinChildRateMgKgMin.value * w);
      rateNote = "≤25 kg: max 1 mg/kg/min";
    } else if (ageYears >= 65 || cardiacDisease) {
      minMinutes = pht / k.phenytoinMaxRateElderlyMgMin.value;
      rateNote = "≥65 years or cardiac disease: max 25 mg/min";
    } else {
      minMinutes = pht / k.phenytoinMaxRateMgMin.value;
      rateNote = "max 50 mg/min";
    }
    o.phenytoinMinInfusionMinutes = num(`Phenytoin minimum infusion time (${rateNote})`, minMinutes, "min", ["msf-phenytoin-inj"], 0);
    o.phenytoinMinInfusionMinutes.value = Math.ceil(minMinutes - 1e-9);

    const cappedNames = Object.values(o).filter((x) => x.capped).map((x) => x.label);
    if (cappedNames.length) warnings.push({ severity: "info", code: "capped", message: `Capped at published maximum: ${cappedNames.join("; ")}.` });
    warnings.push({ severity: "caution", code: "phenobarbital-no-max", message: `Phenobarbital ${Math.round(pb)} mg: AES 2016 gives 15 mg/kg with no maximum dose, so this is not capped. Check the local protocol, especially in obesity, and watch for respiratory depression and hypotension.` });
    warnings.push({ severity: "caution", code: "phenytoin-dose-sources-differ", message: "Phenytoin loading dose: MSF gives 20 mg/kg (max 2 g); the US phenytoin labels give 10-15 mg/kg for adults and 15-20 mg/kg for children, with no total cap. Check the local protocol." });
    if (w === k.midazolamImAdultMinKg.value) warnings.push({ severity: "info", code: "midazolam-40kg-boundary", message: "At exactly 40 kg AES 2016 gives 5 mg IM midazolam (10 mg is for over 40 kg); the RAMPART trial gave 10 mg from 40 kg." });
    warnings.push({ severity: "danger", code: "phenytoin-saline-only", message: "Phenytoin: dilute in 0.9% saline only, never glucose; monitor ECG and BP during infusion." });

    return buildResult(this, o, [
      "0-5 min: stabilise (ABC, glucose). 5-20 min: one benzodiazepine option. 20-40 min: one second-line option. >40 min: refractory care.",
    ], warnings);
  },
};
