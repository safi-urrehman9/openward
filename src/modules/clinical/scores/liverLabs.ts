/** Liver, gastrointestinal and bedside laboratory formulas. Scores re-typed in test/score-pins.ts; constants pinned in test/source-pins.ts. */
import type { CalculatorSpec, Output, Warning } from "../../../core/types.js";
import { ValidationError } from "../../../core/types.js";
import { makeScore } from "../../../core/score.js";
import { buildResult, num, round } from "../../../core/validate.js";
import { K } from "../constants.js";
import { ureaToMmol } from "../calculators/curb65.js";
import { creatField, creatinineToMgdl, checkCreat } from "../calculators/renal.js";

const U = { reviewer: null, date: null, status: "unreviewed" as const };
const ureaFields = [
  { name: "urea", label: "Urea", type: "number" as const, min: 0, max: 400, description: "Blood urea, in the unit given by ureaUnit." },
  { name: "ureaUnit", label: "Urea unit", type: "enum" as const, options: ["mg/dL urea", "mg/dL BUN", "mmol/L"], description: "mg/dL blood urea (India), mg/dL urea nitrogen BUN (US), or mmol/L (UK)." },
];
type UreaUnit = "mmol/L" | "mg/dL urea" | "mg/dL BUN";
const edge = (x: number, edges: number[]) => edges.includes(x);

// ---------------- Child-Pugh ----------------
export const childPugh = makeScore({
  id: "child-pugh", version: "1.0.0", name: "Child-Pugh score (cirrhosis)", category: "hepatology",
  summary: "Pugh's modification of the Child grading (5-15, class A, B or C) from bilirubin, albumin, INR, ascites and encephalopathy.",
  citations: ["pugh-1973", "parsons-2009-pugh"],
  source: { citation: "parsons-2009-pugh", locator: "Table 7 (reproduces Pugh 1973)", check: "secondary",
    note: "Pugh 1973 scored prothrombin time in seconds prolonged; the INR bands (<1.7, 1.7-2.3, >2.3) are the widely used substitute." },
  items: [
    { kind: "number", name: "bilirubin", label: "Bilirubin", unit: "mg/dL", min: 0.1, max: 50, description: "Total bilirubin in mg/dL (Indian labs report mg/dL; µmol/L ÷ 17.1).", bands: [
      { points: 1, max: 2, maxIncl: false, label: "Under 2" }, { points: 2, min: 2, max: 3, label: "2-3" }, { points: 3, min: 3, minIncl: false, label: "Over 3" }] },
    { kind: "number", name: "albumin", label: "Albumin", unit: "g/dL", min: 0.5, max: 7, description: "Serum albumin in g/dL.", bands: [
      { points: 1, min: 3.5, minIncl: false, label: "Over 3.5" }, { points: 2, min: 2.8, max: 3.5, label: "2.8-3.5" }, { points: 3, max: 2.8, maxIncl: false, label: "Under 2.8" }] },
    { kind: "number", name: "inr", label: "INR", unit: "", min: 0.5, max: 15, description: "International normalised ratio.", bands: [
      { points: 1, max: 1.7, maxIncl: false, label: "Under 1.7" }, { points: 2, min: 1.7, max: 2.3, label: "1.7-2.3" }, { points: 3, min: 2.3, minIncl: false, label: "Over 2.3" }] },
    { kind: "choice", name: "ascites", label: "Ascites", description: "Clinical or ultrasound ascites.", options: [
      { value: "1 None", points: 1 }, { value: "2 Slight (controlled with diuretics)", points: 2 }, { value: "3 Moderate or severe (refractory)", points: 3 }] },
    { kind: "choice", name: "encephalopathy", label: "Encephalopathy", description: "Hepatic encephalopathy grade.", options: [
      { value: "1 None", points: 1 }, { value: "2 Grade 1-2", points: 2 }, { value: "3 Grade 3-4", points: 3 }] },
  ],
  scoreLabel: "Child-Pugh score", stratumLabel: "Class",
  strata: [{ min: 5, max: 6, label: "A (5-6)" }, { min: 7, max: 9, label: "B (7-9)" }, { min: 10, max: 15, label: "C (10-15)" }],
  extra: (i) => ({ warnings: (edge(i.bilirubin as number, [2, 3]) || edge(i.albumin as number, [2.8, 3.5]) || edge(i.inr as number, [1.7, 2.3]))
    ? [{ severity: "info", code: "child-pugh-edge", message: "A value sits exactly on a band edge. Edges count in the middle band (bilirubin 2 and 3, albumin 2.8 and 3.5, INR 1.7 and 2.3 score 2); reproductions differ on this." }] : [] }),
  limitations: ["Ascites and encephalopathy are graded by judgement; observers disagree.",
    "For transplant listing, MELD-Na or MELD 3.0 is used instead."],
});

// ---------------- MELD-Na (OPTN 2016-2023) ----------------
export interface MeldNaInput { creatinine: number; creatinineUnit: "mg/dL" | "µmol/L"; bilirubin: number; inr: number; sodium: number; dialysis: boolean }
export const meldNa: CalculatorSpec<MeldNaInput> = {
  id: "meld-na", version: "1.0.0", name: "MELD-Na (OPTN 2016)", category: "hepatology",
  summary: "Model for End-stage Liver Disease with sodium, computed exactly as OPTN policy 9.1.D (in force January 2016 to July 2023), with its rounding, bounds and 40 maximum.",
  inputs: [
    ...creatField,
    { name: "bilirubin", label: "Bilirubin", type: "number", unit: "mg/dL", min: 0.1, max: 80, description: "Total bilirubin, mg/dL." },
    { name: "inr", label: "INR", type: "number", min: 0.5, max: 20, description: "International normalised ratio." },
    { name: "sodium", label: "Sodium", type: "number", unit: "mmol/L", min: 100, max: 180, description: "Serum sodium." },
    { name: "dialysis", label: "Dialysis in the past week", type: "boolean", description: "Two or more dialysis treatments, or 24 hours of CVVHD, in the 7 days before the creatinine." },
  ],
  citations: ["optn-2017-meldna", "kim-2008-meldna"], knowledgeBase: ["meldNa"],
  limitations: ["OPTN replaced MELD-Na with MELD 3.0 for US liver allocation on 13 July 2023; MELD-Na is still widely reported.",
    "Adults 12 years and over; PELD is used below 12."],
  review: U,
  compute(i) {
    const k = K.meldNa; const c = ["optn-2017-meldna"];
    const scr0 = creatinineToMgdl(i.creatinine, i.creatinineUnit); checkCreat(scr0, []);
    const f = (x: number) => Math.max(x, k.labFloor.value);
    const cr = i.dialysis || scr0 > k.creatinineCap.value ? k.creatinineCap.value : f(scr0);
    const bili = f(i.bilirubin), inr = f(i.inr);
    const meldI = round(10 * round(k.coefCreatinine.value * Math.log(cr) + k.coefBilirubin.value * Math.log(bili) + k.coefInr.value * Math.log(inr) + k.constant.value, 1));
    const na = Math.min(k.sodiumHigh.value, Math.max(k.sodiumLow.value, i.sodium));
    const withNa = meldI > k.sodiumThreshold.value;
    const rawNa = withNa ? meldI + k.coefSodium.value * (k.sodiumHigh.value - na) - k.coefInteraction.value * meldI * (k.sodiumHigh.value - na) : meldI;
    const capped = rawNa > k.max.value;
    const final = Math.min(round(rawNa), k.max.value);
    const warnings: Warning[] = [];
    if (i.dialysis || scr0 > k.creatinineCap.value) warnings.push({ severity: "info", code: "meld-creatinine-set", message: `Creatinine set to ${k.creatinineCap.value} mg/dL (dialysis or above ${k.creatinineCap.value}), as the policy requires.` });
    if (!withNa) warnings.push({ severity: "info", code: "meld-no-sodium-step", message: `MELD(i) is ${meldI}, not above ${k.sodiumThreshold.value}, so the policy adds no sodium term.` });
    return buildResult(this, {
      score: { label: "MELD-Na", value: final, raw: rawNa, ...(capped ? { capped: true, uncapped: round(rawNa) } : {}), citations: c },
      meldI: { label: "MELD(i) before sodium", value: meldI, raw: meldI, citations: c },
      values: { label: "Values used", value: `creatinine ${round(cr, 2)} mg/dL, bilirubin ${bili}, INR ${inr}, sodium ${na}`, citations: c },
    }, [`MELD-Na = ${final}${capped ? " (capped at 40)" : ""}.`], warnings);
  },
};

// ---------------- MELD 3.0 ----------------
export interface Meld3Input extends MeldNaInput { sex: "female" | "male"; age: number; albumin: number }
export const meld3: CalculatorSpec<Meld3Input> = {
  id: "meld-3", version: "1.0.0", name: "MELD 3.0", category: "hepatology",
  summary: "MELD 3.0 (Kim 2021) as written in OPTN policy from 13 July 2023: adds sex and albumin, with bounds, a 6-40 range and the adolescent constant.",
  inputs: [
    { name: "sex", label: "Sex", type: "enum", options: ["female", "male"], description: "Sex used in the equation (adults only)." },
    { name: "age", label: "Age", type: "number", unit: "years", min: 12, max: 120, description: "Age in years (12 and over)." },
    ...creatField,
    { name: "bilirubin", label: "Bilirubin", type: "number", unit: "mg/dL", min: 0.1, max: 80, description: "Total bilirubin, mg/dL." },
    { name: "inr", label: "INR", type: "number", min: 0.5, max: 20, description: "International normalised ratio." },
    { name: "sodium", label: "Sodium", type: "number", unit: "mmol/L", min: 100, max: 180, description: "Serum sodium." },
    { name: "albumin", label: "Albumin", type: "number", unit: "g/dL", min: 0.5, max: 7, description: "Serum albumin, g/dL." },
    { name: "dialysis", label: "Dialysis in the past week", type: "boolean", description: "Two or more dialysis treatments, or 24 hours of CVVHD, within 7 days." },
  ],
  citations: ["optn-2022-meld3", "kim-2021-meld3"], knowledgeBase: ["meld3"],
  limitations: ["Under 12 years, PELD is used instead.", "Derived for US liver-transplant allocation; Indian centres may use MELD-Na."],
  review: U,
  compute(i) {
    const k = K.meld3; const c = ["optn-2022-meld3"];
    const scr0 = creatinineToMgdl(i.creatinine, i.creatinineUnit); checkCreat(scr0, []);
    const f = (x: number) => Math.max(x, k.labFloor.value);
    const cr = i.dialysis || scr0 > k.creatinineCap.value ? k.creatinineCap.value : f(scr0);
    const bili = f(i.bilirubin), inr = f(i.inr);
    const na = Math.min(k.sodiumRef.value, Math.max(k.sodiumLow.value, i.sodium));
    const alb = Math.min(k.albuminHigh.value, Math.max(k.albuminLow.value, i.albumin));
    const adult = i.age >= 18;
    const dNa = k.sodiumRef.value - na, dAlb = k.albuminHigh.value - alb, lb = Math.log(bili), lc = Math.log(cr);
    const raw = (adult && i.sex === "female" ? k.female.value : 0) + k.bilirubin.value * lb + k.sodium.value * dNa - k.sodiumBilirubin.value * dNa * lb
      + k.inr.value * Math.log(inr) + k.creatinine.value * lc + k.albumin.value * dAlb - k.albuminCreatinine.value * dAlb * lc
      + (adult ? k.constantAdult.value : k.constantAdolescent.value);
    const r = round(raw);
    const final = Math.min(k.max.value, Math.max(k.min.value, r));
    const warnings: Warning[] = [];
    if (!adult) warnings.push({ severity: "info", code: "meld3-adolescent", message: "Age 12-17: the policy uses the constant 7.33 and no sex term." });
    if (i.dialysis || scr0 > k.creatinineCap.value) warnings.push({ severity: "info", code: "meld-creatinine-set", message: `Creatinine set to ${k.creatinineCap.value} mg/dL (dialysis or above ${k.creatinineCap.value}), as the policy requires.` });
    return buildResult(this, {
      score: { label: "MELD 3.0", value: final, raw, ...(r > k.max.value ? { capped: true, uncapped: r } : {}), citations: c },
      values: { label: "Values used", value: `creatinine ${round(cr, 2)} mg/dL, bilirubin ${bili}, INR ${inr}, sodium ${na}, albumin ${alb}`, citations: c },
    }, [`MELD 3.0 = ${final}.`], warnings);
  },
};

// ---------------- Glasgow-Blatchford ----------------
export const gbs = makeScore({
  id: "glasgow-blatchford", version: "1.0.0", name: "Glasgow-Blatchford score (upper GI bleeding)", category: "gastroenterology",
  summary: "Pre-endoscopy score (0-23) for upper GI bleeding; 0-1 identifies very low-risk patients who may be managed as outpatients.",
  citations: ["blatchford-2000", "dakik-2017-gbs", "barkun-2019-ugib", "si-units-urea"],
  source: { citation: "dakik-2017-gbs", locator: "Table reproducing Blatchford 2000", check: "secondary",
    note: "Urea bands are in mmol/L as in the original; mg/dL urea is converted with ÷ 6.006 and BUN with × 0.357." },
  inputs: [
    ...ureaFields,
    { name: "sex", label: "Sex", type: "enum", options: ["male", "female"], description: "Haemoglobin bands differ by sex." },
    { name: "haemoglobin", label: "Haemoglobin", type: "number", unit: "g/dL", min: 2, max: 25, description: "Haemoglobin, g/dL." },
    { name: "systolicBp", label: "Systolic BP", type: "number", unit: "mmHg", min: 30, max: 300, description: "Systolic blood pressure." },
    { name: "pulse", label: "Pulse", type: "number", unit: "/min", min: 20, max: 250, description: "Heart rate." },
    { name: "melaena", label: "Melaena", type: "boolean", description: "Presentation with melaena. (+1)" },
    { name: "syncope", label: "Syncope", type: "boolean", description: "Presentation with syncope. (+2)" },
    { name: "hepatic", label: "Hepatic disease", type: "boolean", description: "Known history, or clinical and laboratory evidence. (+2)" },
    { name: "cardiacFailure", label: "Cardiac failure", type: "boolean", description: "Known history, or clinical and laboratory evidence. (+2)" },
  ],
  items: [
    { kind: "number", name: "ureaMmol", label: "Urea", unit: "mmol/L", min: 0, max: 200, description: "", bands: [
      { points: 0, max: 6.5, maxIncl: false, label: "Under 6.5" }, { points: 2, min: 6.5, max: 8, maxIncl: false, label: "6.5 to under 8" },
      { points: 3, min: 8, max: 10, maxIncl: false, label: "8 to under 10" }, { points: 4, min: 10, max: 25, maxIncl: false, label: "10 to under 25" }, { points: 6, min: 25, label: "25 or more" }] },
    { kind: "number", name: "hbMen", label: "Haemoglobin (men)", unit: "g/dL", min: 0, max: 30, description: "", bands: [
      { points: 0, min: 13, label: "13 or more" }, { points: 1, min: 12, max: 13, maxIncl: false, label: "12 to under 13" },
      { points: 3, min: 10, max: 12, maxIncl: false, label: "10 to under 12" }, { points: 6, max: 10, maxIncl: false, label: "Under 10" }] },
    { kind: "number", name: "hbWomen", label: "Haemoglobin (women)", unit: "g/dL", min: 0, max: 30, description: "", bands: [
      { points: 0, min: 12, label: "12 or more" }, { points: 1, min: 10, max: 12, maxIncl: false, label: "10 to under 12" }, { points: 6, max: 10, maxIncl: false, label: "Under 10" }] },
    { kind: "number", name: "systolicBp", label: "Systolic BP", unit: "mmHg", min: 30, max: 300, description: "", bands: [
      { points: 0, min: 110, label: "110 or more" }, { points: 1, min: 100, max: 110, maxIncl: false, label: "100-109" },
      { points: 2, min: 90, max: 100, maxIncl: false, label: "90-99" }, { points: 3, max: 90, maxIncl: false, label: "Under 90" }] },
    { kind: "number", name: "pulse", label: "Pulse", unit: "/min", min: 20, max: 250, description: "", bands: [{ points: 1, min: 100, label: "100 or more" }, { points: 0, max: 100, maxIncl: false, label: "Under 100" }] },
    { kind: "bool", name: "melaena", label: "Melaena", points: 1, description: "" },
    { kind: "bool", name: "syncope", label: "Syncope", points: 2, description: "" },
    { kind: "bool", name: "hepatic", label: "Hepatic disease", points: 2, description: "" },
    { kind: "bool", name: "cardiacFailure", label: "Cardiac failure", points: 2, description: "" },
  ],
  prepare(i) {
    const mmol = ureaToMmol(i.urea as number, i.ureaUnit as UreaUnit);
    const { urea: _u, ureaUnit: _uu, sex, haemoglobin, ...rest } = i;
    const values: Record<string, unknown> = { ...rest, ureaMmol: mmol, [sex === "female" ? "hbWomen" : "hbMen"]: haemoglobin };
    const warnings: Warning[] = Math.abs(mmol - 25) < 0.05 ? [{ severity: "info", code: "gbs-urea-25", message: "Urea is at 25 mmol/L; reproductions differ on whether exactly 25 scores 4 or 6 (this calculator scores 6)." }] : [];
    return { values, warnings, outputs: { ureaMmol: num("Urea", mmol, "mmol/L", ["si-units-urea"], 1) } };
  },
  scoreLabel: "Glasgow-Blatchford score", stratumLabel: "Risk (Barkun 2019)",
  strata: [{ min: 0, max: 1, label: "Very low risk (0-1)", detail: "International consensus 2019: a score of 0-1 identifies very low-risk patients who may not need hospital admission or early endoscopy." },
    { min: 2, max: 23, label: "Not very low risk (2 or more)" }],
  limitations: ["Predicts the need for intervention (transfusion, endoscopic therapy, surgery), not the source of bleeding.",
    "Not validated for lower GI bleeding."],
});

// ---------------- Alvarado ----------------
export const alvarado = makeScore({
  id: "alvarado", version: "1.0.0", name: "Alvarado score (acute appendicitis)", category: "gastroenterology",
  summary: "MANTRELS score (0-10) for suspected acute appendicitis from symptoms, signs and the white cell count.",
  citations: ["alvarado-1986"],
  source: { citation: "alvarado-1986", locator: "Table and Discussion", check: "read" },
  items: [
    { kind: "bool", name: "migration", label: "Migration of pain to the right iliac fossa", points: 1, description: "Pain moved to the right lower quadrant." },
    { kind: "bool", name: "anorexia", label: "Anorexia", points: 1, description: "Anorexia, or acetone in the urine." },
    { kind: "bool", name: "nausea", label: "Nausea or vomiting", points: 1, description: "Nausea or vomiting." },
    { kind: "bool", name: "tenderness", label: "Tenderness in the right lower quadrant", points: 2, description: "Right lower quadrant tenderness." },
    { kind: "bool", name: "rebound", label: "Rebound pain", points: 1, description: "Rebound tenderness." },
    { kind: "number", name: "temperature", label: "Temperature", unit: "°C", min: 30, max: 45, description: "Oral temperature.", bands: [{ points: 1, min: 37.3, label: "37.3 or higher" }, { points: 0, max: 37.3, maxIncl: false, label: "Under 37.3" }] },
    { kind: "number", name: "wbc", label: "White cell count", unit: "×10³/µL", min: 0.5, max: 100, description: "Total leucocyte count in thousands per µL (10,000/mm³ = 10).", bands: [{ points: 2, min: 10, minIncl: false, label: "Over 10" }, { points: 0, max: 10, label: "10 or under" }] },
    { kind: "number", name: "neutrophils", label: "Neutrophils", unit: "%", min: 0, max: 100, description: "Shift to the left: neutrophils above 75%.", bands: [{ points: 1, min: 75, minIncl: false, label: "Over 75" }, { points: 0, max: 75, label: "75 or under" }] },
  ],
  scoreLabel: "Alvarado score", stratumLabel: "Alvarado 1986",
  strata: [{ min: 0, max: 4, label: "Below the paper's bands (0-4)" }, { min: 5, max: 6, label: "Compatible with appendicitis (5-6)" },
    { min: 7, max: 8, label: "Probable appendicitis (7-8)" }, { min: 9, max: 10, label: "Very probable appendicitis (9-10)" }],
  limitations: ["Derived in 305 adults in 1986; it performs less well in children, women of reproductive age and older people.",
    "A low score lowers, but does not remove, the probability of appendicitis."],
});

// ---------------- BISAP ----------------
export const bisap = makeScore({
  id: "bisap", version: "1.0.0", name: "BISAP score (acute pancreatitis)", category: "gastroenterology",
  summary: "Bedside Index for Severity in Acute Pancreatitis (0-5) from the first 24 hours.",
  citations: ["wu-2008-bisap", "si-units-urea"],
  source: { citation: "wu-2008-bisap", locator: "Abstract", check: "abstract" },
  inputs: [
    ...ureaFields,
    { name: "impairedMental", label: "Impaired mental status", type: "boolean", description: "Disorientation, lethargy, coma or stupor. (+1)" },
    { name: "sirs", label: "SIRS", type: "boolean", description: "Two or more SIRS criteria. (+1)" },
    { name: "age", label: "Age", type: "number", unit: "years", min: 18, max: 120, description: "Age in years." },
    { name: "pleuralEffusion", label: "Pleural effusion", type: "boolean", description: "On imaging. (+1)" },
  ],
  items: [
    { kind: "number", name: "bun", label: "BUN", unit: "mg/dL", min: 0, max: 400, description: "", bands: [{ points: 1, min: 25, minIncl: false, label: "Over 25" }, { points: 0, max: 25, label: "25 or under" }] },
    { kind: "bool", name: "impairedMental", label: "Impaired mental status", points: 1, description: "" },
    { kind: "bool", name: "sirs", label: "SIRS", points: 1, description: "" },
    { kind: "number", name: "age", label: "Age", unit: "years", min: 0, max: 120, description: "", bands: [{ points: 1, min: 60, minIncl: false, label: "Over 60" }, { points: 0, max: 60, label: "60 or under" }] },
    { kind: "bool", name: "pleuralEffusion", label: "Pleural effusion", points: 1, description: "" },
  ],
  prepare(i) {
    const mmol = ureaToMmol(i.urea as number, i.ureaUnit as UreaUnit);
    const bun = mmol / K.units.bunMmolPerMgdl.value;
    const { urea: _u, ureaUnit: _uu, ...rest } = i;
    return { values: { ...rest, bun }, outputs: { bun: num("BUN", bun, "mg/dL", ["si-units-urea"], 1) } };
  },
  scoreLabel: "BISAP", stratumLabel: "Wu 2008",
  strata: [{ min: 0, max: 0, label: "Lowest risk group (mortality under 1%)" }, { min: 1, max: 4, label: "Intermediate" }, { min: 5, max: 5, label: "Highest risk group (mortality over 20%)" }],
  limitations: ["Mortality by individual score is in the full paper, which we did not read; only the extremes from the abstract are shown.",
    "Indian labs report blood urea: BUN 25 mg/dL ≈ urea 53.6 mg/dL."],
});

// ---------------- Corrected sodium ----------------
const glucoseFields = [
  { name: "glucose", label: "Glucose", type: "number" as const, min: 0.5, max: 3000, description: "Plasma glucose, in the unit given by glucoseUnit (mg/dL 10-3000, mmol/L 0.5-170)." },
  { name: "glucoseUnit", label: "Glucose unit", type: "enum" as const, options: ["mg/dL", "mmol/L"], description: "mg/dL (India, US) or mmol/L (UK)." },
];
const glucoseMgdl = (v: number, u: string) => {
  const g = u === "mmol/L" ? v * K.units.glucoseMgdlPerMmol.value : v;
  if (g < 10 || g > 3000) throw new ValidationError("glucose", u === "mmol/L" ? "must be 0.5 to 170 mmol/L" : "must be 10 to 3000 mg/dL (did you mean mmol/L?)");
  return g;
};
export const correctedSodium: CalculatorSpec<{ sodium: number; glucose: number; glucoseUnit: string }> = {
  id: "corrected-sodium", version: "1.0.0", name: "Sodium corrected for hyperglycaemia", category: "electrolytes",
  summary: "Sodium corrected for high glucose with both the Katz factor (1.6 per 100 mg/dL) and the Hillier factor (2.4 per 100 mg/dL).",
  inputs: [{ name: "sodium", label: "Measured sodium", type: "number", unit: "mmol/L", min: 90, max: 200, description: "Serum sodium." }, ...glucoseFields],
  citations: ["hillier-1999-na", "katz-1973-na", "si-units-urea"], knowledgeBase: ["correctedNa"],
  limitations: ["Both factors are empirical; Hillier found 2.4 fits better overall and 1.6 fits up to about 400 mg/dL.",
    "Corrects only for the dilution by glucose; it says nothing about the patient's water balance."],
  review: U,
  compute(i) {
    const k = K.correctedNa;
    const g = glucoseMgdl(i.glucose, i.glucoseUnit);
    const excess = Math.max(0, g - k.glucoseBase.value) / k.glucoseBase.value;
    const katz = i.sodium + k.katzFactor.value * excess, hillier = i.sodium + k.hillierFactor.value * excess;
    const w: Warning[] = [];
    if (g > k.highGlucose.value) w.push({ severity: "info", code: "glucose-over-400", message: "Glucose is above 400 mg/dL: Hillier found the 2.4 factor (or 4.0 above 400) fits better than 1.6 here." });
    if (g <= k.glucoseBase.value) w.push({ severity: "info", code: "glucose-not-raised", message: "Glucose is not above 100 mg/dL, so no correction applies." });
    return buildResult(this, {
      hillier: num("Corrected sodium (Hillier, 2.4)", hillier, "mmol/L", ["hillier-1999-na"], 1),
      katz: num("Corrected sodium (Katz, 1.6)", katz, "mmol/L", ["hillier-1999-na"], 1),
      glucoseMgdl: num("Glucose", g, "mg/dL", ["si-units-urea"], 0),
    }, [`Corrected sodium ${round(hillier, 1)} mmol/L (2.4 factor) or ${round(katz, 1)} mmol/L (1.6 factor).`], w);
  },
};

// ---------------- Corrected calcium ----------------
export const correctedCalcium: CalculatorSpec<{ calcium: number; albumin: number }> = {
  id: "corrected-calcium", version: "1.0.0", name: "Albumin-adjusted calcium", category: "electrolytes",
  summary: "Payne's adjustment of total calcium for albumin: calcium (mg/dL) − albumin (g/dL) + 4.0.",
  inputs: [
    { name: "calcium", label: "Total calcium", type: "number", unit: "mg/dL", min: 2, max: 25, description: "Total serum calcium, mg/dL (mmol/L × 4.008)." },
    { name: "albumin", label: "Albumin", type: "number", unit: "g/dL", min: 0.5, max: 7, description: "Serum albumin, g/dL." },
  ],
  citations: ["payne-1973-ca", "smith-2018-ca", "si-units-urea"], knowledgeBase: ["correctedCa", "units"],
  limitations: ["The adjustment misclassifies many patients; measure ionised calcium when it matters, especially in critical illness, kidney disease or low albumin."],
  review: U,
  compute(i) {
    const k = K.correctedCa;
    const adj = i.calcium - i.albumin + k.reference.value;
    const w: Warning[] = i.albumin < k.lowAlbumin.value ? [{ severity: "caution", code: "low-albumin", message: "Albumin is below 3.0 g/dL: Smith 2018 found the adjusted calcium overestimates calcium here, especially with impaired kidney function. Check ionised calcium." }] : [];
    return buildResult(this, { adjusted: num("Adjusted calcium", adj, "mg/dL", ["payne-1973-ca"], 1) },
      [`Adjusted calcium ${round(adj, 1)} mg/dL (${round(adj / K.units.calciumMgdlPerMmol.value, 2)} mmol/L).`], w);
  },
};

// ---------------- Osmolality and osmolal gap ----------------
export const osmolalGap: CalculatorSpec<{ sodium: number; glucose: number; glucoseUnit: string; urea: number; ureaUnit: UreaUnit; measured?: number }> = {
  id: "osmolal-gap", version: "1.0.1", name: "Calculated osmolality and osmolal gap", category: "toxicology",
  summary: "Calculated serum osmolality (2 Na + glucose + urea, in mmol/L) and the gap from a measured osmolality.",
  inputs: [
    { name: "sodium", label: "Sodium", type: "number", unit: "mmol/L", min: 90, max: 200, description: "Serum sodium." },
    ...glucoseFields, ...ureaFields,
    { name: "measured", label: "Measured osmolality", type: "number", unit: "mOsm/kg", min: 200, max: 500, optional: true, description: "Freezing-point osmolality from the lab, if done." },
  ],
  citations: ["smithline-1976-gaps", "lynd-2008-osmgap", "si-units-urea"], knowledgeBase: ["osmolality", "units"],
  limitations: ["Ethanol raises the gap; subtract its contribution before reading the gap as toxic alcohol.",
    "A normal gap does not exclude toxic alcohol poisoning late after ingestion, when the parent alcohol has been metabolised."],
  review: U,
  compute(i) {
    const k = K.osmolality;
    const g = i.glucoseUnit === "mmol/L" ? i.glucose : i.glucose / K.units.glucoseMgdlPerMmol.value; // 18.016, same molar-mass constant as every other glucose conversion (0.8.1)
    const u = ureaToMmol(i.urea, i.ureaUnit);
    const calc = k.sodiumFactor.value * i.sodium + g + u;
    const out: Record<string, Output> = { calculated: num("Calculated osmolality", calc, "mOsm/kg", ["smithline-1976-gaps"], 0) };
    const interp = [`Calculated osmolality ${round(calc)} mOsm/kg.`];
    const w: Warning[] = [];
    if (i.measured !== undefined) {
      const gap = i.measured - calc;
      out.gap = num("Osmolal gap", gap, "mOsm/kg", ["smithline-1976-gaps"], 0);
      interp.push(`Osmolal gap ${round(gap)} mOsm/kg.`);
      if (gap > k.gapThreshold.value) w.push({ severity: "caution", code: "osmolal-gap-raised", message: "Gap above 10: consider toxic alcohols (methanol, ethylene glycol), ethanol, mannitol or lab error. Lynd 2008 found a threshold of 10 caught every patient for whom dialysis was recommended." });
    }
    return buildResult(this, out, interp, w);
  },
};

// ---------------- A-a gradient and P/F ratio ----------------
export const aaGradient: CalculatorSpec<{ fio2: number; pao2: number; paco2: number; patm: number; peep5?: boolean }> = {
  id: "aa-gradient", version: "1.0.0", name: "A-a oxygen gradient and P/F ratio", category: "respiratory",
  summary: "Alveolar gas equation, alveolar-arterial gradient, and PaO₂/FiO₂ ratio with the Berlin ARDS grade.",
  inputs: [
    { name: "fio2", label: "FiO₂", type: "number", unit: "%", min: 21, max: 100, description: "Inspired oxygen, % (21 on room air)." },
    { name: "pao2", label: "PaO₂", type: "number", unit: "mmHg", min: 10, max: 700, description: "Arterial oxygen tension." },
    { name: "paco2", label: "PaCO₂", type: "number", unit: "mmHg", min: 5, max: 200, description: "Arterial carbon dioxide tension." },
    { name: "patm", label: "Barometric pressure", type: "number", unit: "mmHg", min: 400, max: 800, description: "760 at sea level; lower at altitude." },
    { name: "peep5", label: "On PEEP or CPAP 5 or more", type: "boolean", optional: true, description: "Needed before the P/F ratio can grade ARDS (Berlin)." },
  ],
  citations: ["msd-alveolar-gas", "ards-berlin-2012"], knowledgeBase: ["alveolarGas", "berlin"],
  limitations: ["The gradient widens with age and with FiO₂; the 'under 20' normal applies on room air.",
    "Berlin grading also needs onset within 1 week, bilateral opacities and oedema not fully explained by heart failure."],
  review: U,
  compute(i) {
    const k = K.alveolarGas, b = K.berlin;
    const f = i.fio2 / 100;
    const pao2A = f * (i.patm - k.waterVapour.value) - i.paco2 / k.respiratoryQuotient.value;
    const grad = pao2A - i.pao2, pf = i.pao2 / f;
    const out: Record<string, Output> = {
      alveolar: num("Alveolar PAO₂", pao2A, "mmHg", ["msd-alveolar-gas"], 1),
      gradient: num("A-a gradient", grad, "mmHg", ["msd-alveolar-gas"], 1),
      pf: num("PaO₂/FiO₂", pf, "mmHg", ["ards-berlin-2012"], 0),
    };
    const interp = [`A-a gradient ${round(grad, 1)} mmHg; P/F ratio ${round(pf)}.`];
    const w: Warning[] = [];
    if (grad < -5) w.push({ severity: "caution", code: "negative-gradient", message: "The gradient is negative: check FiO₂, the barometric pressure and the blood gas (venous sample, air bubble)." });
    if (i.peep5) {
      const g = pf <= b.severe.value ? "Severe" : pf <= b.moderate.value ? "Moderate" : pf <= b.mild.value ? "Mild" : null;
      out.berlin = { label: "Berlin oxygenation grade", value: g ?? "Not in ARDS range (over 300)", citations: ["ards-berlin-2012"] };
      if (g) interp.push(`If the other Berlin criteria are met, this is ${g.toLowerCase()} ARDS by oxygenation.`);
    } else interp.push("Berlin grading needs PEEP or CPAP of at least 5 cmH₂O; tick it to see the grade.");
    return buildResult(this, out, interp, w);
  },
};

// ---------------- BMI ----------------
export const bmi: CalculatorSpec<{ weightKg: number; heightCm: number; sex?: string; waistCm?: number }> = {
  id: "bmi", version: "1.0.0", name: "Body mass index (WHO and Asian Indian cut-offs)", category: "general",
  summary: "BMI with the WHO adult classes and the lower Asian Indian cut-offs of the 2009 consensus, plus abdominal obesity by waist.",
  inputs: [
    { name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 2, max: 400, description: "Body weight." },
    { name: "heightCm", label: "Height", type: "number", unit: "cm", min: 50, max: 250, description: "Height." },
    { name: "sex", label: "Sex (for waist)", type: "enum", options: ["male", "female"], optional: true, description: "Only needed for the waist cut-off." },
    { name: "waistCm", label: "Waist", type: "number", unit: "cm", min: 30, max: 250, optional: true, description: "Waist circumference." },
  ],
  citations: ["who-europe-bmi", "misra-2009-indian-obesity", "misra-2013-nutrients", "who-2004-asian-bmi"], knowledgeBase: ["bmi"],
  limitations: ["Adults over 20 only; children need age- and sex-specific centiles.", "BMI does not separate fat from muscle."],
  review: U,
  compute(i) {
    const k = K.bmi;
    const raw = i.weightKg / (i.heightCm / 100) ** 2;
    const v = round(raw, 1);
    const who = v < k.whoUnder.value ? "Underweight" : v < k.whoPre.value ? "Normal weight" : v < k.whoI.value ? "Pre-obesity" : v < k.whoII.value ? "Obesity class I" : v < k.whoIII.value ? "Obesity class II" : "Obesity class III";
    const india = v < k.indiaUnder.value ? "Underweight" : v < k.indiaOver.value ? "Normal" : v < k.indiaObese.value ? "Overweight" : "Obese";
    const out: Record<string, Output> = {
      bmi: num("BMI", raw, "kg/m²", ["who-europe-bmi"], 1),
      who: { label: "WHO class", value: who, citations: ["who-europe-bmi"] },
      india: { label: "Asian Indian class (2009 consensus)", value: india, citations: ["misra-2009-indian-obesity"] },
    };
    const w: Warning[] = [{ severity: "info", code: "india-cutoffs-secondary", message: "The Asian Indian cut-offs were checked against a reproduction of the 2009 consensus (Misra 2013), not the statement itself." }];
    if (i.waistCm !== undefined && i.sex) {
      const cut = i.sex === "female" ? k.waistWomen.value : k.waistMen.value;
      out.waist = { label: "Abdominal obesity (Asian Indian)", value: i.waistCm >= cut ? `Yes (waist ${cut} cm or more)` : `No (under ${cut} cm)`, citations: ["misra-2009-indian-obesity"] };
    }
    return buildResult(this, out, [`BMI ${v} kg/m²: ${who.toLowerCase()} (WHO); ${india.toLowerCase()} by Asian Indian cut-offs.`], w);
  },
};

// ---------------- BSA ----------------
export const bsa: CalculatorSpec<{ weightKg: number; heightCm: number }> = {
  id: "bsa", version: "1.0.0", name: "Body surface area (Mosteller and DuBois)", category: "general",
  summary: "Body surface area by the Mosteller formula, with DuBois and DuBois alongside.",
  inputs: [
    { name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 0.5, max: 400, description: "Body weight." },
    { name: "heightCm", label: "Height", type: "number", unit: "cm", min: 30, max: 250, description: "Height." },
  ],
  citations: ["mosteller-1987-bsa", "dubois-1916-bsa"], knowledgeBase: ["bsa"],
  limitations: ["Formulas differ most at the extremes of size; for chemotherapy follow the protocol's named formula and any dose cap."],
  review: U,
  compute(i) {
    const k = K.bsa;
    const m = Math.sqrt((i.heightCm * i.weightKg) / k.mostellerDivisor.value);
    const d = k.duboisConstant.value * i.weightKg ** k.duboisWeightExp.value * i.heightCm ** k.duboisHeightExp.value;
    return buildResult(this, {
      mosteller: num("BSA (Mosteller)", m, "m²", ["mosteller-1987-bsa"], 2),
      dubois: num("BSA (DuBois)", d, "m²", ["dubois-1916-bsa"], 2),
    }, [`BSA ${round(m, 2)} m² (Mosteller); ${round(d, 2)} m² (DuBois).`], []);
  },
};

// ---------------- QRS axis ----------------
export const qrsAxis: CalculatorSpec<{ leadI: number; secondLead: "aVF" | "II"; secondValue: number }> = {
  id: "qrs-axis", version: "1.0.0", name: "QRS axis from two limb leads", category: "cardiology",
  summary: "Mean frontal QRS axis from the net QRS deflection in lead I and either aVF or lead II, with the AHA/ACCF/HRS categories.",
  inputs: [
    { name: "leadI", label: "Lead I net QRS", type: "number", unit: "mm", min: -40, max: 40, description: "R height minus the deepest Q or S, in lead I (small squares)." },
    { name: "secondLead", label: "Second lead", type: "enum", options: ["aVF", "II"], description: "The other lead you measured." },
    { name: "secondValue", label: "Second lead net QRS", type: "number", unit: "mm", min: -40, max: 40, description: "Net QRS deflection in that lead." },
  ],
  citations: ["surawicz-2009-ecg"], knowledgeBase: ["qrsAxis"],
  limitations: ["Net amplitude is an estimate of the area; with small or equiphasic complexes the axis is indeterminate.",
    "With aVF the reading follows the usual hexaxial shortcut (aVF as the vertical component). In Einthoven's equilateral model aVF is about 0.87 times the scale of lead I, so the I/aVF axis can sit up to about 4° nearer 0° than the true mean vector; lead I with lead II has no such bias.",
    "The guideline gives adult ranges; children have a more rightward normal axis."],
  review: U,
  compute(i) {
    const k = K.qrsAxis;
    const y = i.secondLead === "aVF" ? i.secondValue : (2 * i.secondValue - i.leadI) / Math.sqrt(3);
    const w: Warning[] = [];
    if (Math.abs(i.leadI) < 0.5 && Math.abs(y) < 0.5)
      return buildResult(this, { axis: { label: "QRS axis", value: "Indeterminate", citations: ["surawicz-2009-ecg"] } }, ["Both leads are close to equiphasic: the axis is indeterminate."], w);
    const deg = (Math.atan2(y, i.leadI) * 180) / Math.PI;
    const d = round(deg);
    const cat = d >= k.leftLimit.value && d <= k.rightLimit.value ? "Normal axis"
      : d < k.leftLimit.value && d >= -k.marked.value ? "Moderate left axis deviation"
      : d < -k.marked.value && d >= -k.rightLimit.value ? "Marked left axis deviation"
      : d > k.rightLimit.value && d <= k.moderateRight.value ? "Moderate right axis deviation"
      : d > k.moderateRight.value ? "Marked right axis deviation"
      : "Extreme axis (−90° to −180°)";
    return buildResult(this, {
      axis: num("QRS axis", deg, "°", ["surawicz-2009-ecg"], 0),
      category: { label: "Category", value: cat, citations: ["surawicz-2009-ecg"] },
    }, [`QRS axis ${d}°: ${cat.toLowerCase()}.`], w);
  },
};

export const LIVER_LAB_CALCS: CalculatorSpec[] = [childPugh, meldNa, meld3, gbs, alvarado, bisap, correctedSodium, correctedCalcium, osmolalGap, aaGradient, bmi, bsa, qrsAxis];
