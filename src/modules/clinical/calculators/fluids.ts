/**
 * Fluids and electrolytes guide (Parity 2). Clean-room from NICE NG29/CG174, MSF Burns (2022),
 * ABA 2023 (abstract), Spasovski 2014, the MSD Manual calculators (Adrogue-Madias), and the
 * potassium chloride concentrate label. Every number is read from K.fluids.
 */
import type { CalculatorSpec, Output, Warning } from "../../../core/types.js";
import { ValidationError } from "../../../core/types.js";
import { K } from "../constants.js";
import { buildResult, num } from "../../../core/validate.js";

const F = K.fluids;
const REVIEW = { reviewer: null, date: null, status: "unreviewed" as const };
const txt = (label: string, value: string, citations: string[]): Output => ({ label, value, citations });

// ---------------------------------------------------------------- maintenance fluids
export interface MaintenanceInput {
  group: "term neonate (first 28 days)" | "child (29 days to under 16 years)" | "adult (16 years or over)";
  weightKg: number;
  dayOfLife?: number;
  sex?: "male" | "female";
  waterRetentionRisk?: boolean;
}

function hollidaySegar(kg: number): number {
  const m = F.maintenance;
  const a = Math.min(kg, 10), b = Math.min(Math.max(kg - 10, 0), 10), r = Math.max(kg - 20, 0);
  return a * m.childFirst10MlPerKgDay.value + b * m.childNext10MlPerKgDay.value + r * m.childOver20MlPerKgDay.value;
}

export const maintenanceFluids: CalculatorSpec<MaintenanceInput> = {
  id: "maintenance-fluids", version: "1.0.0", name: "Maintenance IV fluids (NICE)", category: "electrolytes",
  summary: "Routine daily and hourly maintenance IV fluid for term neonates and children (NICE NG29) and adults (NICE CG174).",
  inputs: [
    { name: "group", label: "Patient group", type: "enum", options: ["term neonate (first 28 days)", "child (29 days to under 16 years)", "adult (16 years or over)"], description: "NG29 covers neonates and children; CG174 covers adults 16 or over." },
    { name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 0.5, max: 250, description: "Body weight in kg. For obese adults NICE CG174 uses ideal body weight." },
    { name: "dayOfLife", label: "Day of life", type: "number", min: 1, max: 28, optional: true, description: "Term neonates only: day of life, 1 = birth to day 1." },
    { name: "sex", label: "Sex", type: "enum", options: ["male", "female"], optional: true, description: "Children: used for NICE's daily ceiling (males rarely need more than 2,500 ml, females 2,000 ml)." },
    { name: "waterRetentionRisk", label: "Risk of water retention (non-osmotic ADH)", type: "boolean", optional: true, description: "Children: e.g. pain, nausea, post-operative, respiratory or CNS illness. NG29 1.4.9 restricts to 50-80%." },
  ],
  citations: ["nice-ng29-iv-fluids-children", "nice-cg174-iv-fluids-adults"], knowledgeBase: ["fluids"],
  limitations: [
    "Routine maintenance only: add replacement for deficits and ongoing losses separately, and reassess daily with weight, fluid balance and electrolytes.",
    "Children: NICE NG29 recommends isotonic crystalloid with sodium 131-154 mmol/L for routine maintenance.",
    "Adults: NICE CG174 1.4.3 suggests 20-25 ml/kg/day for some patients (see the guideline for which); use ideal body weight in obesity and seek help above BMI 40.",
    "Not for preterm neonates, burns, diabetic ketoacidosis or shock.",
  ],
  review: REVIEW,
  compute(i) {
    const m = F.maintenance;
    const out: Record<string, Output> = {};
    const warnings: Warning[] = [];
    const interp: string[] = [];
    if (i.group === "term neonate (first 28 days)") {
      if (i.dayOfLife === undefined) throw new ValidationError("dayOfLife", "required for term neonates");
      if (i.weightKg > 6) throw new ValidationError("weightKg", "over 6 kg is not a neonatal weight; check the group");
      const d = i.dayOfLife;
      const n = m.neonate;
      const [lo, hi] = d <= 1 ? [n.day1Low, n.day1High] : d === 2 ? [n.day2Low, n.day2High] : d === 3 ? [n.day3Low, n.day3High] : d === 4 ? [n.day4Low, n.day4High] : [n.day5to28Low, n.day5to28High];
      const cites = ["nice-ng29-iv-fluids-children"];
      out.mlPerKgDayLow = num("Rate, lower end", lo.value, "ml/kg/day", cites, 0);
      out.mlPerKgDayHigh = num("Rate, upper end", hi.value, "ml/kg/day", cites, 0);
      out.mlPerDayLow = num("Daily volume, lower end", lo.value * i.weightKg, "ml/day", cites, 0);
      out.mlPerDayHigh = num("Daily volume, upper end", hi.value * i.weightKg, "ml/day", cites, 0);
      out.mlPerHourLow = num("Hourly rate, lower end", (lo.value * i.weightKg) / 24, "ml/h", cites, 1);
      out.mlPerHourHigh = num("Hourly rate, upper end", (hi.value * i.weightKg) / 24, "ml/h", cites, 1);
      interp.push(`Term neonate, day ${d}: NICE NG29 gives ${lo.value}-${hi.value} ml/kg/day.`);
      if (i.waterRetentionRisk) warnings.push({ severity: "caution", code: "neonate-restriction", message: "NG29's 50-80% restriction (1.4.9) is written for children; for neonates follow local neonatal guidance." });
    } else if (i.group === "child (29 days to under 16 years)") {
      if (i.dayOfLife !== undefined) throw new ValidationError("dayOfLife", "only for term neonates");
      const day = hollidaySegar(i.weightKg);
      const cites = ["nice-ng29-iv-fluids-children"];
      out.mlPerDay = num("Holliday-Segar maintenance", day, "ml/day", cites, 0);
      out.mlPerHour = num("Hourly rate", day / 24, "ml/h", cites, 1);
      const ceiling = i.sex === "male" ? m.maleRarelyAboveMl.value : i.sex === "female" ? m.femaleRarelyAboveMl.value : null;
      if (ceiling !== null && day > ceiling)
        warnings.push({ severity: "caution", code: "above-usual-ceiling", message: `${Math.round(day)} ml/day is above the ${ceiling} ml that NICE says ${i.sex}s rarely need over 24 hours.` });
      if (i.sex === undefined && day > m.femaleRarelyAboveMl.value)
        warnings.push({ severity: "info", code: "sex-for-ceiling", message: "Give sex to compare with NICE's daily ceiling (2,500 ml males, 2,000 ml females)." });
      if (i.waterRetentionRisk) {
        out.restrictedLow = num("Restricted, 50%", (day * m.restrictLowFraction.value) / 100, "ml/day", cites, 0);
        out.restrictedHigh = num("Restricted, 80%", (day * m.restrictHighFraction.value) / 100, "ml/day", cites, 0);
        interp.push("At risk of water retention: NICE NG29 1.4.9 restricts to 50-80% of routine maintenance.");
      }
      interp.push(`Holliday-Segar (NICE NG29 1.4.1): ${Math.round(day)} ml/day, about ${(day / 24).toFixed(1)} ml/h.`);
    } else {
      if (i.dayOfLife !== undefined) throw new ValidationError("dayOfLife", "only for term neonates");
      const cites = ["nice-cg174-iv-fluids-adults"];
      out.mlPerDayLow = num("Water, lower end (25 ml/kg/day)", m.adultWaterLow.value * i.weightKg, "ml/day", cites, 0);
      out.mlPerDayHigh = num("Water, upper end (30 ml/kg/day)", m.adultWaterHigh.value * i.weightKg, "ml/day", cites, 0);
      out.mlPerHourLow = num("Hourly rate, lower end", (m.adultWaterLow.value * i.weightKg) / 24, "ml/h", cites, 0);
      out.mlPerHourHigh = num("Hourly rate, upper end", (m.adultWaterHigh.value * i.weightKg) / 24, "ml/h", cites, 0);
      out.potassiumMmol = num("Potassium, about", m.adultElectrolyteMmolPerKgDay.value * i.weightKg, "mmol/day", cites, 0);
      out.sodiumMmol = num("Sodium, about", m.adultElectrolyteMmolPerKgDay.value * i.weightKg, "mmol/day", cites, 0);
      out.chlorideMmol = num("Chloride, about", m.adultElectrolyteMmolPerKgDay.value * i.weightKg, "mmol/day", cites, 0);
      out.glucose = txt("Glucose", `${m.adultGlucoseLowG.value}-${m.adultGlucoseHighG.value} g/day (to limit starvation ketosis)`, cites);
      if (i.waterRetentionRisk || i.sex !== undefined) warnings.push({ severity: "info", code: "child-only-fields", message: "Sex and water-retention risk are used for children only; adult needs come from CG174 1.4.1." });
      interp.push(`Adult (NICE CG174 1.4.1): 25-30 ml/kg/day water, about 1 mmol/kg/day each of potassium, sodium and chloride, and 50-100 g/day glucose.`);
      if (i.weightKg > 100) warnings.push({ severity: "caution", code: "obesity-ibw", message: "For obese patients NICE CG174 uses ideal body weight and lower-range volumes (rarely over 3 litres a day)." });
    }
    return buildResult(this, out, interp, warnings);
  },
};

// ---------------------------------------------------------------- burns resuscitation (MSF)
export interface BurnsInput { weightKg: number; tbsaPercent: number; ageYears: number; injury: "thermal only" | "with inhalation injury" | "electrical burn" }

function msfMaintenanceMlPerHour(kg: number): number {
  const b = F.burns;
  const w = Math.min(kg, b.childMaintWeightCap.value);
  return Math.min(w, 10) * b.childMaintFirst10.value + Math.min(Math.max(w - 10, 0), 10) * b.childMaintNext10.value + Math.max(w - 20, 0) * b.childMaintOver20.value;
}

export const burnsFluids: CalculatorSpec<BurnsInput> = {
  id: "burns-fluids", version: "1.0.0", name: "Burns fluid resuscitation, first 48 h (MSF)", category: "critical-care",
  summary: "Ringer lactate for the first 48 hours after a burn (MSF 2022: 2 ml/kg × %BSA in 0-8 h and again in 8-24 h, plus maintenance under 12), with the ABA 2023 adult starting estimate beside it.",
  inputs: [
    { name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 1, max: 250, description: "Body weight in kg." },
    { name: "tbsaPercent", label: "Burned area", type: "number", unit: "% BSA", min: 0, max: 100, description: "Partial and full thickness burn, % body surface area (use the Lund-Browder calculator). Erythema alone is not counted." },
    { name: "ageYears", label: "Age", type: "number", unit: "years", min: 0, max: 120, description: "Age in years; under 12 adds maintenance fluid." },
    { name: "injury", label: "Injury type", type: "enum", options: ["thermal only", "with inhalation injury", "electrical burn"], description: "Inhalation or electrical burns raise the first 8 hours by 50%." },
  ],
  citations: ["msf-cg-burns", "cartotto-2023-aba-burn-resus"], knowledgeBase: ["fluids"],
  limitations: [
    "Time zero is the time of the burn, not arrival: give any fluid already missed and count fluid given before arrival.",
    "These are starting volumes. Titrate hourly to urine output and blood pressure, and avoid fluid overload.",
    "The MSF table gives the 50% increase for inhalation or electrical burns only for the first 8 hours; later hours are titrated to response.",
    "The ABA 2023 figure is from the guideline's abstract (adults with burns of 20% or more) and is shown for comparison only.",
  ],
  review: REVIEW,
  compute(i) {
    const b = F.burns;
    const msf = ["msf-cg-burns"];
    const warnings: Warning[] = [];
    const interp: string[] = [];
    const child = i.ageYears < b.childAgeCutoff.value;
    const pct = Math.min(i.tbsaPercent, b.bsaCalcCap.value);
    if (i.tbsaPercent > b.bsaCalcCap.value)
      warnings.push({ severity: "caution", code: "bsa-capped-50", message: `Burned area ${i.tbsaPercent}% is counted as ${b.bsaCalcCap.value}% (MSF: limit the calculation to 50% BSA).` });
    const special = i.injury !== "thermal only";
    const f8 = special ? b.inhalationElectricalFirst8h.value : b.rlMlPerKgPctPerPeriod.value;
    const rl0to8 = f8 * i.weightKg * pct;
    const rl8to24 = b.rlMlPerKgPctPerPeriod.value * i.weightKg * pct;
    const maintH = child ? msfMaintenanceMlPerHour(i.weightKg) : 0;
    const out: Record<string, Output> = {
      bsaUsed: num("Burned area used", pct, "% BSA", msf, 1, i.tbsaPercent > b.bsaCalcCap.value, i.tbsaPercent > b.bsaCalcCap.value ? i.tbsaPercent : undefined),
      rl0to8: num("Ringer lactate, hours 0-8", rl0to8, "ml", msf, 0),
      rl8to24: num("Ringer lactate, hours 8-24", rl8to24, "ml", msf, 0),
    };
    if (child) {
      out.maintenanceMlPerHour = num("Maintenance (RL alternating with 5% glucose)", maintH, "ml/h", msf, 0);
      out.maintenanceDay2 = num("Hours 24-48: daily maintenance, minus oral fluids", maintH * 24, "ml", msf, 0);
    } else {
      out.day2 = num("Hours 24-48: Ringer lactate 40 ml/kg, minus oral fluids", b.adultDay2MlPerKg.value * i.weightKg, "ml", msf, 0);
    }
    out.rate0to8 = num("Total rate, hours 0-8", rl0to8 / 8 + maintH, "ml/h", msf, 0);
    out.rate8to24 = num("Total rate, hours 8-24", rl8to24 / 16 + maintH, "ml/h", msf, 0);
    out.total24h = num("Total, first 24 h", rl0to8 + rl8to24 + maintH * 24, "ml", msf, 0);
    const urine = i.injury === "electrical burn" ? "1 to 2 ml/kg/h" : i.ageYears < 1 ? "1 to 2 ml/kg/h" : child ? "1 to 1.5 ml/kg/h" : "0.5 to 1 ml/kg/h";
    out.urineTarget = txt("Urine output target", urine, msf);
    const sbp = i.injury === "electrical burn" ? "normal for age" : i.ageYears < 1 ? "60 mmHg or more" : child ? `${70 + 2 * Math.floor(i.ageYears)} to ${90 + 2 * Math.floor(i.ageYears)} mmHg (70 to 90 + 2 × age)` : "100 mmHg or more";
    out.sbpTarget = txt("Systolic BP target", sbp, msf);
    if (!child && i.tbsaPercent >= b.abaThresholdPct.value)
      out.aba24h = num("ABA 2023 starting estimate, first 24 h (2 ml/kg/%TBSA)", b.abaStartMlPerKgPct.value * i.weightKg * i.tbsaPercent, "ml", ["cartotto-2023-aba-burn-resus"], 0);
    const severeCut = child ? b.severeChildPct.value : b.severeAdultPct.value;
    if (i.tbsaPercent > severeCut || special)
      warnings.push({ severity: "danger", code: "severe-burn", message: `Severe burn by MSF criteria (${special ? i.injury : `over ${severeCut}% BSA`}): resuscitate and refer as for a major burn.` });
    if (i.tbsaPercent === 0) warnings.push({ severity: "info", code: "no-burn-area", message: "Burned area is 0%: no resuscitation volume." });
    if (child && i.weightKg > b.childMaintWeightCap.value) warnings.push({ severity: "info", code: "maintenance-weight-capped", message: `Maintenance is counted up to ${b.childMaintWeightCap.value} kg, as MSF's formula states.` });
    interp.push(`MSF 2022: ${Math.round(rl0to8)} ml Ringer lactate over hours 0-8 and ${Math.round(rl8to24)} ml over hours 8-24${child ? `, plus maintenance ${Math.round(maintH)} ml/h` : ""}.`);
    if (out.aba24h) interp.push(`ABA 2023 suggests starting adults at 2 ml/kg/%TBSA for the first 24 h (${Math.round(out.aba24h.raw!)} ml), half the MSF volume; both are then titrated to urine output.`);
    return buildResult(this, out, interp, warnings);
  },
};

// ---------------------------------------------------------------- Lund-Browder (MSF table)
const AGE_BANDS = ["under 1 year", "1 to 4 years", "5 to 9 years", "10 to 15 years", "adult"] as const;
type Region = { name: string; label: string; value: (band: number) => number };
const L = F.lundBrowder;
const REGIONS: Region[] = [
  { name: "head", label: "Head", value: (b) => L.head[b].value },
  { name: "neck", label: "Neck", value: () => L.neck.value },
  { name: "anteriorTrunk", label: "Anterior trunk", value: () => L.anteriorTrunk.value },
  { name: "posteriorTrunk", label: "Posterior trunk", value: () => L.posteriorTrunk.value },
  { name: "rightButtock", label: "Right buttock", value: () => L.buttock.value },
  { name: "leftButtock", label: "Left buttock", value: () => L.buttock.value },
  { name: "perineum", label: "Perineum and genitalia", value: () => L.perineum.value },
  { name: "rightUpperArm", label: "Right upper arm", value: () => L.upperArm.value },
  { name: "leftUpperArm", label: "Left upper arm", value: () => L.upperArm.value },
  { name: "rightLowerArm", label: "Right lower arm", value: () => L.lowerArm.value },
  { name: "leftLowerArm", label: "Left lower arm", value: () => L.lowerArm.value },
  { name: "rightHand", label: "Right hand", value: () => L.hand.value },
  { name: "leftHand", label: "Left hand", value: () => L.hand.value },
  { name: "rightThigh", label: "Right thigh", value: (b) => L.thigh[b].value },
  { name: "leftThigh", label: "Left thigh", value: (b) => L.thigh[b].value },
  { name: "rightLeg", label: "Right leg", value: (b) => L.leg[b].value },
  { name: "leftLeg", label: "Left leg", value: (b) => L.leg[b].value },
  { name: "rightFoot", label: "Right foot", value: () => L.foot.value },
  { name: "leftFoot", label: "Left foot", value: () => L.foot.value },
];
/** Sum of the whole-body column, for the table-sum warning. */
export function lundBrowderColumnTotal(band: number): number { return REGIONS.reduce((s, r) => s + r.value(band), 0); }

export const lundBrowder: CalculatorSpec<Record<string, unknown> & { ageBand: (typeof AGE_BANDS)[number] }> = {
  id: "lund-browder", version: "1.0.0", name: "Burned area, Lund-Browder chart", category: "critical-care",
  summary: "Burned % body surface area by region and age, from the Lund-Browder table in MSF's Burns guideline. Enter how much of each region is burned.",
  inputs: [
    { name: "ageBand", label: "Age", type: "enum", options: AGE_BANDS, description: "Age column of the table; the head and lower limbs change with age." },
    ...REGIONS.map((r) => ({ name: r.name, label: r.label, type: "number" as const, unit: "% of region", min: 0, max: 100, optional: true,
      description: `Percent of the ${r.label.toLowerCase()} that has partial or full thickness burn (0-100). Leave blank if not burned.` })),
  ],
  citations: ["msf-cg-burns"], knowledgeBase: ["fluids"],
  limitations: [
    "Count partial and full thickness burns only; do not count simple erythema.",
    "MSF's printed columns for 5-9 years and 10-15 years add up to 101% and 99% across the whole body, so whole-body totals in those bands can differ by 1% from 100%.",
  ],
  review: REVIEW,
  compute(i) {
    const band = AGE_BANDS.indexOf(i.ageBand);
    const msf = ["msf-cg-burns"];
    let total = 0;
    const parts: string[] = [];
    for (const r of REGIONS) {
      const frac = (i[r.name] as number | undefined) ?? 0;
      if (frac > 0) { const v = (r.value(band) * frac) / 100; total += v; parts.push(`${r.label} ${frac}% of ${r.value(band)} = ${+v.toFixed(2)}`); }
    }
    const warnings: Warning[] = [];
    const col = lundBrowderColumnTotal(band);
    if (col !== 100) warnings.push({ severity: "info", code: "table-column-not-100", message: `The ${i.ageBand} column in MSF's table adds up to ${col}%, not 100%.` });
    const shown = Math.min(total, 100);
    if (total === 0) warnings.push({ severity: "info", code: "no-burn-entered", message: "No burned area entered." });
    return buildResult(this, {
      tbsa: num("Burned area", shown, "% BSA", msf, 1, total > 100, total > 100 ? total : undefined),
      breakdown: txt("Working", parts.join("; ") || "none", msf),
    }, [`Burned area ${+shown.toFixed(1)}% of body surface (Lund-Browder, ${i.ageBand} column).`, "Use this figure in the burns fluid calculator."], warnings);
  },
};

// ---------------------------------------------------------------- sodium correction (Adrogue-Madias)
const INFUSATES = ["3% sodium chloride (513)", "5% sodium chloride (855)", "0.9% sodium chloride (154)", "Ringer lactate (134)", "0.45% sodium chloride (77)", "5% dextrose (0)"] as const;
const GROUPS = ["child", "adult male", "adult female", "elderly male", "elderly female"] as const;
export interface SodiumInput {
  serumNa: number; weightKg: number; patientGroup: (typeof GROUPS)[number]; infusate: (typeof INFUSATES)[number];
  addedPotassium?: number; targetChange24h?: number; severeSymptoms?: boolean;
}

function infusateCations(x: SodiumInput["infusate"]): number {
  const s = F.sodium;
  return { "3% sodium chloride (513)": s.nacl3, "5% sodium chloride (855)": s.nacl5, "0.9% sodium chloride (154)": s.nacl09,
    "Ringer lactate (134)": s.ringerLactateCations, "0.45% sodium chloride (77)": s.nacl045, "5% dextrose (0)": s.dextrose5 }[x].value;
}
function tbwFraction(g: SodiumInput["patientGroup"]): number {
  const s = F.sodium;
  return { child: s.tbwChild, "adult male": s.tbwAdultMale, "adult female": s.tbwAdultFemale, "elderly male": s.tbwElderlyMale, "elderly female": s.tbwElderlyFemale }[g].value;
}

export const sodiumCorrection: CalculatorSpec<SodiumInput> = {
  id: "sodium-correction", version: "1.0.0", name: "Sodium correction by infusate (Adrogué-Madias)", category: "electrolytes",
  summary: "Expected change in serum sodium per litre of a chosen infusate, and the volume and rate for a planned 24-hour change, with the hyponatraemia safety limits.",
  inputs: [
    { name: "serumNa", label: "Serum sodium", type: "number", unit: "mmol/L", min: 95, max: 190, description: "Measured serum sodium (correct for hyperglycaemia first)." },
    { name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 2, max: 250, description: "Body weight in kg." },
    { name: "patientGroup", label: "Patient group", type: "enum", options: GROUPS, description: "Sets the total body water fraction (child 0.6, adult male 0.6, adult female 0.5, elderly male 0.5, elderly female 0.45)." },
    { name: "infusate", label: "Infusate", type: "enum", options: INFUSATES, description: "Fluid to be given; the number is its sodium plus potassium in mmol/L." },
    { name: "addedPotassium", label: "Potassium added to the bag", type: "number", unit: "mmol/L", min: 0, max: 80, optional: true, description: "Potassium added per litre, which raises serum sodium like sodium does." },
    { name: "targetChange24h", label: "Planned change in 24 h", type: "number", unit: "mmol/L", min: 0.5, max: 20, optional: true, description: "Planned rise (hyponatraemia) or fall (hypernatraemia) over 24 hours, as a positive number." },
    { name: "severeSymptoms", label: "Severe symptoms", type: "boolean", optional: true, description: "Hyponatraemia with severe symptoms (vomiting, seizures, reduced consciousness)." },
  ],
  citations: ["msd-hyponatremia-calc", "adrogue-2000-hyponatremia", "spasovski-2014-hyponatraemia", "msd-hyponatremia-page"], knowledgeBase: ["fluids"],
  limitations: [
    "The formula ignores urine and other ongoing losses, so recheck sodium often: a water diuresis can raise it much faster than predicted.",
    "Overly rapid correction of chronic hyponatraemia can cause osmotic demyelination; MSD notes higher risk with alcohol use, undernutrition or other chronic illness.",
    "Not for hyperglycaemia-related or pseudohyponatraemia.",
  ],
  review: REVIEW,
  compute(i) {
    const s = F.sodium;
    const tbw = tbwFraction(i.patientGroup) * i.weightKg;
    const cations = infusateCations(i.infusate) + (i.addedPotassium ?? 0);
    const perL = (cations - i.serumNa) / (tbw + 1);
    const cites = ["msd-hyponatremia-calc", "adrogue-2000-hyponatremia"];
    const out: Record<string, Output> = {
      tbw: num("Total body water", tbw, "L", cites, 1),
      changePerLitre: num("Change in serum sodium per litre", perL, "mmol/L", cites, 2),
    };
    const warnings: Warning[] = [];
    const interp: string[] = [`1 litre of ${i.infusate.replace(/ \(.*\)/, "")}${i.addedPotassium ? ` with ${i.addedPotassium} mmol/L potassium` : ""} is expected to ${perL >= 0 ? "raise" : "lower"} serum sodium by ${Math.abs(perL).toFixed(2)} mmol/L.`];
    const hypo = i.serumNa < s.upperNormal.value;
    if (hypo) {
      const sev = i.serumNa >= s.mildLow.value ? "mild" : i.serumNa >= s.moderateLow.value ? "moderate" : "profound";
      out.severity = txt("Hyponatraemia (biochemical)", sev, ["spasovski-2014-hyponatraemia"]);
      out.limit24h = txt("Limit on rise", `${s.firstDayLimit.value} mmol/L in the first 24 h, then ${s.laterDayLimit.value} mmol/L every 24 h until 130 (ESE 2014); MSD advises no more than ${s.msdFirstDayLimit.value} in the first 24 h`, ["spasovski-2014-hyponatraemia", "msd-hyponatremia-page"]);
      if (perL <= 0) warnings.push({ severity: "danger", code: "infusate-will-not-raise", message: `This infusate does not raise serum sodium of ${i.serumNa} (its cations ${cations} mmol/L are not above it).` });
    }
    if (i.targetChange24h !== undefined && Math.abs(perL) > 0) {
      const litres = i.targetChange24h / Math.abs(perL);
      out.volume = num("Volume for the planned change", litres * 1000, "ml", cites, 0);
      out.rate = num("Rate over 24 h", (litres * 1000) / 24, "ml/h", cites, 0);
      if (hypo && perL > 0) {
        if (i.targetChange24h > s.firstDayLimit.value)
          warnings.push({ severity: "danger", code: "above-first-day-limit", message: `A ${i.targetChange24h} mmol/L rise in 24 h is above the 10 mmol/L limit (ESE 2014) and risks osmotic demyelination.` });
        else if (i.targetChange24h > s.msdFirstDayLimit.value)
          warnings.push({ severity: "caution", code: "above-8-per-day", message: `A ${i.targetChange24h} mmol/L rise in 24 h is above the 8 mmol/L that MSD advises and that ESE uses after day 1; keep to 8 if risk factors for demyelination are present.` });
      }
      interp.push(`For a ${i.targetChange24h} mmol/L change: about ${Math.round(litres * 1000)} ml over 24 h (${Math.round((litres * 1000) / 24)} ml/h), before counting losses.`);
    }
    if (i.severeSymptoms && hypo) {
      out.bolus = txt("Severe symptoms", `${s.bolus3pctMl.value} ml of 3% saline over ${s.bolus3pctMin.value} minutes, repeat after checking sodium until it has risen by ${s.bolusTargetRise.value} mmol/L (ESE 2014). MSD gives ${s.msdBolusMl.value} ml over ${s.msdBolusMin.value} minutes, repeated once if symptoms persist`, ["spasovski-2014-hyponatraemia", "msd-hyponatremia-page"]);
      warnings.push({ severity: "danger", code: "severe-hyponatraemia-symptoms", message: "Severe symptoms: give hypertonic saline boluses first (see output), in a monitored setting." });
    }
    if (!hypo && perL > 0) warnings.push({ severity: "caution", code: "will-raise-sodium", message: `Serum sodium ${i.serumNa} is not low and this infusate raises it further.` });
    return buildResult(this, out, interp, warnings);
  },
};

// ---------------------------------------------------------------- free water deficit
export interface WaterDeficitInput { serumNa: number; desiredNa: number; weightKg: number; sex: "male" | "female"; ageYears: number; onset: "acute (under 24 h)" | "chronic or unknown" }

export const waterDeficit: CalculatorSpec<WaterDeficitInput> = {
  id: "free-water-deficit", version: "1.0.0", name: "Free water deficit in hypernatraemia", category: "electrolytes",
  summary: "Water deficit from serum sodium (Adrogué-Madias via MSD) and the hourly rate to replace it over 24 h (acute) or 48 h (chronic).",
  inputs: [
    { name: "serumNa", label: "Serum sodium", type: "number", unit: "mmol/L", min: 140, max: 200, description: "Measured serum sodium." },
    { name: "desiredNa", label: "Target sodium", type: "number", unit: "mmol/L", min: 130, max: 150, description: "Sodium to aim for, e.g. 140 or 145; the source sets no default." },
    { name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 2, max: 250, description: "Usual (normal) body weight in kg." },
    { name: "sex", label: "Sex", type: "enum", options: ["male", "female"], description: "With age, sets the total body water fraction." },
    { name: "ageYears", label: "Age", type: "number", unit: "years", min: 0, max: 120, description: "Age in years." },
    { name: "onset", label: "Onset", type: "enum", options: ["acute (under 24 h)", "chronic or unknown"], description: "Acute is corrected over 24 h, chronic or unknown over 48 h." },
  ],
  citations: ["msd-water-deficit-calc", "adrogue-2000-hypernatremia", "msd-hypernatremia-page"], knowledgeBase: ["fluids"],
  limitations: [
    "Assumes total body sodium is unchanged; with volume depletion the true deficit is larger, and ongoing losses (urine, fever, drains) must be added.",
    "Recheck sodium every few hours and adjust; MSD advises lowering serum osmolality by no more than 0.5 mOsm/L per hour.",
  ],
  review: REVIEW,
  compute(i) {
    if (i.desiredNa >= i.serumNa) throw new ValidationError("desiredNa", "target must be below the measured sodium");
    const w = F.waterDeficit;
    const fr = i.sex === "male" ? (i.ageYears < 65 ? w.maleUnder65 : w.male65Plus)
      : i.ageYears < 18 ? w.femaleUnder18 : i.ageYears < 65 ? w.female18to65 : w.female65Plus;
    const tbw = fr.value * i.weightKg;
    const deficitL = (tbw * (i.serumNa - i.desiredNa)) / i.desiredNa;
    const hours = i.onset === "acute (under 24 h)" ? w.acuteHours.value : w.chronicHours.value;
    const cites = ["msd-water-deficit-calc", "adrogue-2000-hypernatremia"];
    const fallPerH = (i.serumNa - i.desiredNa) / hours;
    const osmFall = fallPerH * K.osmolality.sodiumFactor.value;
    const warnings: Warning[] = [];
    if (osmFall > w.maxOsmolalityFallPerHour.value)
      warnings.push({ severity: "caution", code: "osmolality-fall-fast", message: `Planned sodium fall ${fallPerH.toFixed(2)} mmol/L/h is about ${osmFall.toFixed(2)} mOsm/L/h of osmolality (2 × Na), above MSD's 0.5 mOsm/L/h; consider a smaller first-day target or a longer time.` });
    return buildResult(this, {
      tbwFraction: num("Total body water fraction", fr.value, "", ["msd-water-deficit-calc"], 2),
      tbw: num("Total body water", tbw, "L", cites, 1),
      deficit: num("Free water deficit", deficitL, "L", cites, 2),
      hours: num("Correction time", hours, "h", ["msd-hypernatremia-page"], 0),
      rate: num("Replacement rate, deficit only", (deficitL * 1000) / hours, "ml/h", cites, 0),
      naFallPerHour: num("Planned sodium fall", fallPerH, "mmol/L/h", cites, 2),
    }, [
      `Free water deficit ${deficitL.toFixed(1)} L; replace over ${hours} h (${Math.round((deficitL * 1000) / hours)} ml/h) plus ongoing losses.`,
      "Use the sodium correction calculator to see how much a chosen fluid (5% dextrose or 0.45% saline) changes sodium per litre.",
    ], warnings);
  },
};

// ---------------------------------------------------------------- potassium infusion check
export interface PotassiumInput { serumK: number; potassiumMmol: number; bagVolumeMl: number; durationHours: number; ecgChangesOrParalysis: boolean; otherKToday?: number }

export const potassiumInfusion: CalculatorSpec<PotassiumInput> = {
  id: "potassium-infusion", version: "1.0.0", name: "IV potassium infusion safety check", category: "electrolytes",
  summary: "Checks a planned IV potassium chloride infusion's rate, concentration and 24-hour total against the US product label limits.",
  inputs: [
    { name: "serumK", label: "Serum potassium", type: "number", unit: "mmol/L", min: 1, max: 8, description: "Current serum potassium (mmol/L = mEq/L)." },
    { name: "potassiumMmol", label: "Potassium in the bag", type: "number", unit: "mmol", min: 1, max: 200, description: "Total potassium chloride in the bag, mmol (= mEq)." },
    { name: "bagVolumeMl", label: "Bag volume", type: "number", unit: "ml", min: 50, max: 3000, description: "Final volume of the bag after mixing." },
    { name: "durationHours", label: "Infusion time", type: "number", unit: "h", min: 0.25, max: 48, description: "Hours over which the bag runs." },
    { name: "ecgChangesOrParalysis", label: "ECG changes or muscle paralysis", type: "boolean", description: "Urgent treatment per the label applies only below 2.0 mmol/L with ECG changes and/or paralysis." },
    { name: "otherKToday", label: "Other IV potassium in 24 h", type: "number", unit: "mmol", min: 0, max: 600, optional: true, description: "Potassium already given or planned in the same 24 hours." },
  ],
  citations: ["pfizer-kcl-concentrate"], knowledgeBase: ["fluids"],
  limitations: [
    "Concentrate must always be diluted before use and mixed thoroughly; never give it as a bolus or undiluted.",
    "The label sets one schedule for potassium above 2.5 mmol/L and an urgent one below 2.0 with ECG changes or paralysis; it gives no separate figure for 2.0-2.5 or for children.",
    "Many hospitals set stricter peripheral and central line limits; follow the local policy where it is lower.",
  ],
  review: REVIEW,
  compute(i) {
    const p = F.potassium;
    const rate = i.potassiumMmol / i.durationHours;
    const conc = (i.potassiumMmol / i.bagVolumeMl) * 1000;
    const day = i.potassiumMmol * Math.min(24 / i.durationHours, 1) + (i.otherKToday ?? 0);
    const urgent = i.serumK < p.urgentThreshold.value && i.ecgChangesOrParalysis;
    const maxRate = urgent ? p.urgentMaxRate.value : p.routineMaxRate.value;
    const maxDay = urgent ? p.urgentMaxDay.value : p.routineMaxDay.value;
    const cites = ["pfizer-kcl-concentrate"];
    const warnings: Warning[] = [];
    if (rate > p.urgentMaxRate.value) warnings.push({ severity: "danger", code: "rate-above-urgent-max", message: `${rate.toFixed(1)} mmol/h is above the label's 40 mmol/h urgent maximum.` });
    else if (rate > maxRate) warnings.push({ severity: "danger", code: "rate-above-limit", message: `${rate.toFixed(1)} mmol/h is above the label's ${maxRate} mmol/h for this situation.` });
    if (!urgent && conc > p.routineMaxConc.value) warnings.push({ severity: "caution", code: "concentration-above-40", message: `${conc.toFixed(0)} mmol/L is above the label's 40 mmol/L for routine replacement.` });
    if (day > maxDay) warnings.push({ severity: "danger", code: "day-total-above-limit", message: `About ${Math.round(day)} mmol in 24 h is above the label's ${maxDay} mmol.` });
    if (urgent) warnings.push({ severity: "danger", code: "urgent-monitoring", message: "Urgent replacement: the label says continuous cardiac monitoring is essential." });
    if (!urgent && i.serumK <= p.routineThreshold.value) warnings.push({ severity: "caution", code: "k-not-covered", message: `Potassium ${i.serumK} mmol/L is at or below 2.5 without meeting the urgent criteria; the label's routine limits are for levels above 2.5. Seek senior advice.` });
    return buildResult(this, {
      rate: num("Infusion rate", rate, "mmol/h", cites, 1),
      concentration: num("Concentration", conc, "mmol/L", cites, 0),
      day24h: num("Potassium in 24 h", day, "mmol", cites, 0),
      schedule: txt("Label schedule used", urgent ? "urgent (below 2.0 with ECG changes or paralysis): up to 40 mmol/h, 400 mmol/24 h" : "routine (above 2.5): up to 10 mmol/h, 40 mmol/L, 200 mmol/24 h", cites),
    }, [`${rate.toFixed(1)} mmol/h at ${conc.toFixed(0)} mmol/L; ${warnings.some((w) => w.severity === "danger") ? "outside" : "within"} the label limits for this situation.`], warnings);
  },
};

export const FLUID_CALCS = [maintenanceFluids, burnsFluids, lundBrowder, sodiumCorrection, waterDeficit, potassiumInfusion];
