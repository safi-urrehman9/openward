/** Cardiology, venous thromboembolism, sepsis and early-warning scores. Tables re-typed in test/score-pins.ts. */
import type { CalculatorSpec, Output, PointsRow, Warning } from "../../../core/types.js";
import { bandOf, makeScore, type Band } from "../../../core/score.js";
import { buildResult } from "../../../core/validate.js";

const U = { reviewer: null, date: null, status: "unreviewed" as const };

// ---------------- CHA2DS2-VASc ----------------
const strokeRate = [0, 1.3, 2.2, 3.2, 4.0, 6.7, 9.8, 9.6, 6.7, 15.2];
export const cha2ds2vasc = makeScore({
  id: "cha2ds2-vasc", version: "1.0.0", name: "CHA₂DS₂-VASc (stroke risk in atrial fibrillation)", category: "cardiology",
  summary: "Stroke risk score in non-valvular atrial fibrillation (0-9) with the adjusted annual stroke rate reproduced from the ESC 2010 guideline.",
  citations: ["lip-2010-cha2ds2vasc", "joglar-2023-af", "kosar-2012-af"],
  source: { citation: "kosar-2012-af", locator: "Table 2 (reproduces the ESC 2010 points and adjusted stroke rates)", check: "secondary",
    note: "The point values match Table 10 of the 2023 ACC/AHA/ACCP/HRS guideline." },
  items: [
    { kind: "bool", name: "chf", label: "Congestive heart failure", points: 1, description: "Heart failure, or moderate to severe left ventricular dysfunction." },
    { kind: "bool", name: "hypertension", label: "Hypertension", points: 1, description: "Hypertension, treated or not." },
    { kind: "choice", name: "age", label: "Age", description: "Age group.", options: [
      { value: "0 Under 65", points: 0 }, { value: "1 65 to 74", points: 1 }, { value: "2 75 or older", points: 2 }] },
    { kind: "bool", name: "diabetes", label: "Diabetes", points: 1, description: "Diabetes mellitus." },
    { kind: "bool", name: "stroke", label: "Stroke, TIA or thromboembolism", points: 2, description: "Previous stroke, transient ischaemic attack or systemic thromboembolism." },
    { kind: "bool", name: "vascular", label: "Vascular disease", points: 1, description: "Previous myocardial infarction, peripheral artery disease or aortic plaque." },
    { kind: "choice", name: "sex", label: "Sex category", description: "Female sex adds a point.", options: [{ value: "0 Male", points: 0 }, { value: "1 Female", points: 1 }] },
  ],
  scoreLabel: "CHA₂DS₂-VASc", stratumLabel: "Adjusted stroke rate (ESC 2010, %/year)",
  strata: strokeRate.map((r, s) => ({ min: s, max: s, label: `${r.toFixed(1)}% per year` })),
  extra: (i, total) => ({ warnings: [
    ...(i.sex === "1 Female" && total === 1 ? [{ severity: "info" as const, code: "female-only-point", message: "The only point is female sex. Female sex is a risk modifier: on its own it does not raise stroke risk." }] : []),
    { severity: "info", code: "cha2ds2va-note", message: "The ESC 2024 guideline uses CHA₂DS₂-VA, which drops the sex category; follow your local guideline." }] }),
  limitations: ["Not for atrial fibrillation with moderate to severe mitral stenosis or a mechanical valve.",
    "Stroke rates are from historical cohorts largely without anticoagulation; the rates do not rise smoothly at the top because few patients scored 7-9."],
});

// ---------------- HAS-BLED ----------------
const bleedRate = [1.13, 1.02, 1.88, 3.74, 8.70, 12.50];
export const hasBled = makeScore({
  id: "has-bled", version: "1.0.0", name: "HAS-BLED (bleeding risk on anticoagulation)", category: "cardiology",
  summary: "One-year major bleeding risk in atrial fibrillation (0-9) with bleeds per 100 patient-years reproduced from the ESC 2010 guideline.",
  citations: ["pisters-2010-hasbled", "kosar-2012-af"],
  source: { citation: "kosar-2012-af", locator: "Table 3 (reproduces the ESC 2010 HAS-BLED points and bleeding rates)", check: "secondary" },
  items: [
    { kind: "bool", name: "hypertension", label: "Hypertension", points: 1, description: "Uncontrolled, systolic above 160 mmHg." },
    { kind: "bool", name: "renal", label: "Abnormal renal function", points: 1, description: "Dialysis, transplant, or creatinine ≥200 µmol/L (≈2.26 mg/dL)." },
    { kind: "bool", name: "liver", label: "Abnormal liver function", points: 1, description: "Cirrhosis, or bilirubin >2× normal with AST/ALT/ALP >3× normal." },
    { kind: "bool", name: "stroke", label: "Stroke", points: 1, description: "Previous stroke." },
    { kind: "bool", name: "bleeding", label: "Bleeding", points: 1, description: "Previous major bleeding or a predisposition to bleeding." },
    { kind: "bool", name: "labileInr", label: "Labile INR", points: 1, description: "Unstable or high INRs, or time in therapeutic range under 60%." },
    { kind: "bool", name: "elderly", label: "Elderly (over 65)", points: 1, description: "Age above 65 years." },
    { kind: "bool", name: "drugs", label: "Drugs", points: 1, description: "Antiplatelet drugs or NSAIDs." },
    { kind: "bool", name: "alcohol", label: "Alcohol", points: 1, description: "8 or more drinks a week." },
  ],
  scoreLabel: "HAS-BLED", stratumLabel: "Bleeds per 100 patient-years (ESC 2010)",
  strata: [...bleedRate.map((r, s) => ({ min: s, max: s, label: r.toFixed(2) })),
    { min: 6, max: 9, label: "No rate published (too few patients)" }],
  extra: (_i, total) => ({ interpretation: total >= 3 ? ["A score of 3 or more marks high bleeding risk: correct the modifiable factors and review more often. A high score is not by itself a reason to withhold anticoagulation."] : [] }),
  limitations: ["Use it to find and correct modifiable bleeding risks, not to decide against anticoagulation."],
});

// ---------------- TIMI UA/NSTEMI ----------------
export const timi = makeScore({
  id: "timi-nstemi", version: "1.0.0", name: "TIMI risk score (unstable angina / NSTEMI)", category: "cardiology",
  summary: "Seven-variable score (0-7) with the 14-day risk of death, new or recurrent MI, or severe recurrent ischaemia needing urgent revascularisation.",
  citations: ["antman-2000-timi"],
  source: { citation: "antman-2000-timi", locator: "Abstract", check: "abstract" },
  items: [
    { kind: "bool", name: "age65", label: "Age 65 or older", points: 1, description: "Age ≥65 years." },
    { kind: "bool", name: "riskFactors", label: "3 or more CAD risk factors", points: 1, description: "At least 3 of: family history, hypertension, high cholesterol, diabetes, current smoking." },
    { kind: "bool", name: "knownCad", label: "Known coronary stenosis 50% or more", points: 1, description: "Prior coronary stenosis of 50% or more." },
    { kind: "bool", name: "aspirin", label: "Aspirin in the last 7 days", points: 1, description: "Aspirin use in the previous 7 days." },
    { kind: "bool", name: "angina", label: "Severe angina", points: 1, description: "2 or more anginal events in the past 24 hours." },
    { kind: "bool", name: "stDeviation", label: "ST deviation", points: 1, description: "ST-segment deviation of 0.5 mm or more on the admission ECG." },
    { kind: "bool", name: "markers", label: "Raised cardiac markers", points: 1, description: "Elevated serum cardiac markers." },
  ],
  scoreLabel: "TIMI score", stratumLabel: "14-day event rate (Antman 2000)",
  strata: [
    { min: 0, max: 1, label: "4.7%" }, { min: 2, max: 2, label: "8.3%" }, { min: 3, max: 3, label: "13.2%" },
    { min: 4, max: 4, label: "19.9%" }, { min: 5, max: 5, label: "26.2%" }, { min: 6, max: 7, label: "40.9%" }],
  limitations: ["Derived in trial populations with UA/NSTEMI (TIMI 11B); not a tool to rule out ACS in undifferentiated chest pain."],
});

// ---------------- HEART ----------------
export const heart = makeScore({
  id: "heart-score", version: "1.0.0", name: "HEART score (chest pain)", category: "cardiology",
  summary: "History, ECG, Age, Risk factors and Troponin (0-10) for emergency chest pain, with 6-week major adverse cardiac events from the prospective validation.",
  citations: ["backus-2013-heart", "six-2008-heart"],
  source: { citation: "backus-2013-heart", locator: "Abstract and score definition (Backus 2013)", check: "abstract",
    note: "Troponin follows Backus 2013 (2 points at 3 times the normal limit or more); Six 2008 used more than twice the normal limit." },
  items: [
    { kind: "choice", name: "history", label: "History", description: "How suspicious the history is for ACS.", options: [
      { value: "0 Slightly suspicious", points: 0 }, { value: "1 Moderately suspicious", points: 1 }, { value: "2 Highly suspicious", points: 2 }] },
    { kind: "choice", name: "ecg", label: "ECG", description: "Admission ECG.", options: [
      { value: "0 Normal", points: 0 }, { value: "1 Non-specific repolarisation disturbance", points: 1 }, { value: "2 Significant ST deviation", points: 2 }] },
    { kind: "number", name: "age", label: "Age", unit: "years", min: 18, max: 120, description: "Age in years.", bands: [
      { points: 0, max: 45, label: "45 or under" }, { points: 1, min: 45, minIncl: false, max: 65, maxIncl: false, label: "46-64" }, { points: 2, min: 65, label: "65 or over" }] },
    { kind: "choice", name: "riskFactors", label: "Risk factors", description: "Hypertension, high cholesterol, diabetes, obesity (BMI >30), smoking, family history.", options: [
      { value: "0 No known risk factors", points: 0 }, { value: "1 One or two risk factors", points: 1 }, { value: "2 Three or more, or known atherosclerotic disease", points: 2 }] },
    { kind: "choice", name: "troponin", label: "Troponin", description: "First troponin against the local normal limit.", options: [
      { value: "0 At or below the normal limit", points: 0 }, { value: "1 Above normal, below 3 times normal", points: 1 }, { value: "2 3 times normal or more", points: 2 }] },
  ],
  scoreLabel: "HEART score", stratumLabel: "6-week MACE (Backus 2013)",
  strata: [{ min: 0, max: 3, label: "Low: 1.7%" }, { min: 4, max: 6, label: "Intermediate: 16.6%" }, { min: 7, max: 10, label: "High: 50.1%" }],
  limitations: ["Not for patients with ST elevation or obvious other diagnoses.",
    "Newer pathways combine HEART with high-sensitivity troponin timing; use the local pathway."],
});

// ---------------- Wells PE ----------------
export const wellsPe = makeScore({
  id: "wells-pe", version: "1.0.0", name: "Wells score for pulmonary embolism", category: "respiratory",
  summary: "Pre-test probability of PE from seven criteria (0-12.5), in both the three-tier and two-tier forms.",
  citations: ["wells-2000-pe"],
  source: { citation: "wells-2000-pe", locator: "Abstract", check: "abstract" },
  items: [
    { kind: "bool", name: "dvtSigns", label: "Clinical signs of DVT", points: 3, description: "Leg swelling and pain on palpation of the deep veins." },
    { kind: "bool", name: "peLikely", label: "PE the most likely diagnosis", points: 3, description: "An alternative diagnosis is less likely than PE." },
    { kind: "bool", name: "heartRate", label: "Heart rate over 100", points: 1.5, description: "Heart rate >100/min." },
    { kind: "bool", name: "immobilisation", label: "Immobilisation or surgery in previous 4 weeks", points: 1.5, description: "Bed rest ≥3 days or surgery within 4 weeks." },
    { kind: "bool", name: "previousVte", label: "Previous DVT or PE", points: 1.5, description: "Objectively diagnosed previous DVT or PE." },
    { kind: "bool", name: "haemoptysis", label: "Haemoptysis", points: 1, description: "Haemoptysis." },
    { kind: "bool", name: "malignancy", label: "Malignancy", points: 1, description: "Treatment within 6 months, or palliative." },
  ],
  scoreLabel: "Wells PE score", stratumLabel: "Three-tier probability",
  strata: [{ min: 0, max: 1.5, label: "Low (under 2)" }, { min: 2, max: 6, label: "Moderate (2 to 6)" }, { min: 6.5, max: 12.5, label: "High (over 6)" }],
  extra: (_i, total) => ({
    outputs: { twoTier: { label: "Two-tier result", value: total > 4 ? "PE likely (over 4)" : "PE unlikely (4 or under)", citations: ["wells-2000-pe"] } },
  }),
  limitations: ["Use one form (three-tier or two-tier) consistently with the D-dimer pathway it was validated with.",
    "'PE most likely' is a judgement; the score inherits its subjectivity."],
});

// ---------------- Wells DVT ----------------
export const wellsDvt = makeScore({
  id: "wells-dvt", version: "1.0.0", name: "Wells score for DVT (2003)", category: "cardiology",
  summary: "Pre-test probability of deep vein thrombosis (-2 to 9): likely at 2 or more, unlikely below 2.",
  citations: ["wells-2003-dvt"],
  source: { citation: "wells-2003-dvt", locator: "Table 1 (modified model with previous DVT)", check: "secondary" },
  items: [
    { kind: "bool", name: "cancer", label: "Active cancer", points: 1, description: "Treatment within 6 months, or palliative." },
    { kind: "bool", name: "paralysis", label: "Paralysis, paresis or recent leg cast", points: 1, description: "Of the legs." },
    { kind: "bool", name: "bedridden", label: "Bedridden 3 days or more, or major surgery within 12 weeks", points: 1, description: "Recently bedridden or major surgery under general or regional anaesthesia." },
    { kind: "bool", name: "tenderness", label: "Localised tenderness along the deep veins", points: 1, description: "Along the distribution of the deep venous system." },
    { kind: "bool", name: "legSwollen", label: "Entire leg swollen", points: 1, description: "The whole leg is swollen." },
    { kind: "bool", name: "calfSwelling", label: "Calf swelling 3 cm or more", points: 1, description: "Compared with the other leg, 10 cm below the tibial tuberosity." },
    { kind: "bool", name: "pittingOedema", label: "Pitting oedema in the symptomatic leg", points: 1, description: "Confined to the symptomatic leg." },
    { kind: "bool", name: "collaterals", label: "Collateral superficial veins", points: 1, description: "Non-varicose." },
    { kind: "bool", name: "previousDvt", label: "Previously documented DVT", points: 1, description: "Objectively documented." },
    { kind: "bool", name: "alternative", label: "Alternative diagnosis at least as likely", points: -2, description: "Another diagnosis is at least as likely as DVT." },
  ],
  scoreLabel: "Wells DVT score", stratumLabel: "Probability",
  strata: [{ min: -2, max: 1, label: "DVT unlikely (under 2)" }, { min: 2, max: 9, label: "DVT likely (2 or more)" }],
  limitations: ["Validated in outpatients; it performs less well in inpatients and pregnancy."],
});

// ---------------- PERC ----------------
export const perc = makeScore({
  id: "perc", version: "1.0.0", name: "PERC rule (pulmonary embolism rule-out)", category: "respiratory",
  summary: "Eight criteria that, when all are met in a patient already judged low risk, argue against testing for PE.",
  citations: ["kline-2004-perc"],
  source: { citation: "kline-2004-perc", locator: "Abstract", check: "abstract" },
  items: [
    { kind: "number", name: "age", label: "Age", unit: "years", min: 18, max: 120, description: "Age in years.", bands: [{ points: 0, max: 50, maxIncl: false, label: "Under 50" }, { points: 1, min: 50, label: "50 or over" }] },
    { kind: "number", name: "heartRate", label: "Heart rate", unit: "/min", min: 20, max: 250, description: "Pulse.", bands: [{ points: 0, max: 100, maxIncl: false, label: "Under 100" }, { points: 1, min: 100, label: "100 or over" }] },
    { kind: "number", name: "spo2", label: "Oxygen saturation", unit: "%", min: 50, max: 100, description: "On room air.", bands: [{ points: 0, min: 94, minIncl: false, label: "Over 94" }, { points: 1, max: 94, label: "94 or under" }] },
    { kind: "bool", name: "legSwelling", label: "Unilateral leg swelling", points: 1, description: "One leg swollen." },
    { kind: "bool", name: "haemoptysis", label: "Haemoptysis", points: 1, description: "Haemoptysis." },
    { kind: "bool", name: "recentSurgery", label: "Recent surgery or trauma", points: 1, description: "Within 4 weeks, needing hospital treatment." },
    { kind: "bool", name: "priorVte", label: "Prior PE or DVT", points: 1, description: "Previous venous thromboembolism." },
    { kind: "bool", name: "hormones", label: "Hormone use", points: 1, description: "Oral contraceptives, hormone replacement or oestrogens." },
  ],
  scoreLabel: "PERC criteria not met", stratumLabel: "Result",
  strata: [{ min: 0, max: 0, label: "PERC negative", detail: "All eight criteria met: in a patient with low clinical probability (under 15%), PE testing is not needed." },
    { min: 1, max: 8, label: "PERC positive", detail: "At least one criterion is not met: the rule cannot exclude PE." }],
  limitations: ["Use only after the clinician has judged pre-test probability low (gestalt under 15%); never in moderate or high probability.",
    "Saturation is on room air."],
});

// ---------------- qSOFA ----------------
export const qsofa = makeScore({
  id: "qsofa", version: "1.0.0", name: "qSOFA (quick SOFA)", category: "critical-care",
  summary: "Three bedside criteria (0-3) from Sepsis-3 that flag adults with suspected infection at risk of a poor outcome.",
  citations: ["seymour-2016-qsofa", "singer-2016-sepsis3"],
  source: { citation: "singer-2016-sepsis3", locator: "Box 4 and Key Concepts", check: "read" },
  items: [
    { kind: "number", name: "respiratoryRate", label: "Respiratory rate", unit: "/min", min: 0, max: 80, description: "Breaths per minute.", bands: [{ points: 1, min: 22, label: "22 or more" }, { points: 0, max: 22, maxIncl: false, label: "Under 22" }] },
    { kind: "number", name: "systolicBp", label: "Systolic BP", unit: "mmHg", min: 30, max: 300, description: "Systolic blood pressure.", bands: [{ points: 1, max: 100, label: "100 or less" }, { points: 0, min: 100, minIncl: false, label: "Over 100" }] },
    { kind: "bool", name: "mentation", label: "Altered mentation", points: 1, description: "Any GCS below 15 or new confusion." },
  ],
  scoreLabel: "qSOFA", stratumLabel: "Result",
  strata: [{ min: 0, max: 1, label: "Not positive" }, { min: 2, max: 3, label: "Positive (2 or more)", detail: "2 or more criteria: higher risk of death or long ICU stay; assess for organ dysfunction (SOFA) and escalate." }],
  extra: () => ({ interpretation: ["Sepsis-3: 'Neither qSOFA nor SOFA is intended to be a stand-alone definition of sepsis.'"] }),
  limitations: ["A prompt to look for organ dysfunction, not a screening tool to rule sepsis out: a negative qSOFA does not exclude sepsis."],
});

// ---------------- NEWS2 ----------------
type Row = Band;
const B = (points: number, label: string, min?: number, max?: number): Row => ({ points, label, ...(min !== undefined ? { min } : {}), ...(max !== undefined ? { max } : {}) });
const NEWS2 = {
  rr: [B(3, "≤8", undefined, 8), B(1, "9-11", 9, 11), B(0, "12-20", 12, 20), B(2, "21-24", 21, 24), B(3, "≥25", 25)],
  spo2s1: [B(3, "≤91", undefined, 91), B(2, "92-93", 92, 93), B(1, "94-95", 94, 95), B(0, "≥96", 96)],
  spo2s2Air: [B(3, "≤83", undefined, 83), B(2, "84-85", 84, 85), B(1, "86-87", 86, 87), B(0, "88-92", 88, 92), B(0, "≥93 on air", 93)],
  spo2s2O2: [B(3, "≤83", undefined, 83), B(2, "84-85", 84, 85), B(1, "86-87", 86, 87), B(0, "88-92", 88, 92), B(1, "93-94 on oxygen", 93, 94), B(2, "95-96 on oxygen", 95, 96), B(3, "≥97 on oxygen", 97)],
  sbp: [B(3, "≤90", undefined, 90), B(2, "91-100", 91, 100), B(1, "101-110", 101, 110), B(0, "111-219", 111, 219), B(3, "≥220", 220)],
  pulse: [B(3, "≤40", undefined, 40), B(1, "41-50", 41, 50), B(0, "51-90", 51, 90), B(1, "91-110", 91, 110), B(2, "111-130", 111, 130), B(3, "≥131", 131)],
  temp: [B(3, "≤35.0", undefined, 35.0), B(1, "35.1-36.0", 35.1, 36.0), B(0, "36.1-38.0", 36.1, 38.0), B(1, "38.1-39.0", 38.1, 39.0), B(2, "≥39.1", 39.1)],
};
/** Integer charts: values between rows (e.g. 91.5 mmHg) take the row of the value rounded to the chart's precision. */
const pick = (rows: Row[], x: number, dp = 0) => { const r = Number(x.toFixed(dp)); return bandOf(rows, r)!; };
const rows = (item: string, list: Row[], unit: string): PointsRow[] => list.map((b) => ({ item, choice: `${b.label} ${unit}`.trim(), points: b.points, citation: "rcp-2017-news2" }));

export const news2: CalculatorSpec = {
  id: "news2", version: "1.0.0", name: "NEWS2 (National Early Warning Score 2)", category: "critical-care",
  summary: "Royal College of Physicians early warning score (0-20) from seven observations, with the clinical response and monitoring frequency from the RCP charts.",
  inputs: [
    { name: "respiratoryRate", label: "Respiration rate", type: "number", unit: "/min", min: 0, max: 80, description: "Breaths per minute." },
    { name: "spo2", label: "SpO₂", type: "number", unit: "%", min: 50, max: 100, description: "Oxygen saturation." },
    { name: "spo2Scale", label: "SpO₂ scale", type: "enum", options: ["Scale 1", "Scale 2 (hypercapnic respiratory failure)"], description: "Use Scale 2 only for confirmed hypercapnic respiratory failure, on a clinician's instruction." },
    { name: "onOxygen", label: "On oxygen", type: "boolean", description: "Any supplemental oxygen." },
    { name: "systolicBp", label: "Systolic BP", type: "number", unit: "mmHg", min: 30, max: 300, description: "Systolic blood pressure." },
    { name: "pulse", label: "Pulse", type: "number", unit: "/min", min: 20, max: 250, description: "Beats per minute." },
    { name: "consciousness", label: "Consciousness", type: "enum", options: ["Alert", "New confusion, or responds to voice, pain, or unresponsive"], description: "ACVPU." },
    { name: "temperature", label: "Temperature", type: "number", unit: "°C", min: 25, max: 45, description: "Temperature in °C." },
  ],
  citations: ["rcp-2017-news2"], knowledgeBase: [],
  pointsTable: [
    ...rows("Respiration rate", NEWS2.rr, "/min"), ...rows("SpO₂ Scale 1", NEWS2.spo2s1, "%"), ...rows("SpO₂ Scale 2", NEWS2.spo2s2O2.concat(NEWS2.spo2s2Air.slice(4)), "%"),
    { item: "Air or oxygen", choice: "Oxygen", points: 2, citation: "rcp-2017-news2" }, { item: "Air or oxygen", choice: "Air", points: 0, citation: "rcp-2017-news2" },
    ...rows("Systolic BP", NEWS2.sbp, "mmHg"), ...rows("Pulse", NEWS2.pulse, "/min"),
    { item: "Consciousness", choice: "Alert", points: 0, citation: "rcp-2017-news2" }, { item: "Consciousness", choice: "CVPU", points: 3, citation: "rcp-2017-news2" },
    ...rows("Temperature", NEWS2.temp, "°C"),
  ],
  sourceCheck: { citation: "rcp-2017-news2", locator: "Chart 1 (scoring), Chart 2 (thresholds), Chart 4 (response)", check: "read" },
  limitations: ["Not validated in children under 16 or in pregnancy.",
    "NEWS2 supports, and does not replace, clinical judgement: escalate any patient you are worried about whatever the score."],
  review: U,
  compute(i: { respiratoryRate: number; spo2: number; spo2Scale: string; onOxygen: boolean; systolicBp: number; pulse: number; consciousness: string; temperature: number }) {
    const c = ["rcp-2017-news2"];
    const scale2 = i.spo2Scale.startsWith("Scale 2");
    const spo2Rows = scale2 ? (i.onOxygen ? NEWS2.spo2s2O2 : NEWS2.spo2s2Air) : NEWS2.spo2s1;
    const p = {
      "Respiration rate": pick(NEWS2.rr, i.respiratoryRate).points,
      "SpO₂": pick(spo2Rows, i.spo2).points,
      "Air or oxygen": i.onOxygen ? 2 : 0,
      "Systolic BP": pick(NEWS2.sbp, i.systolicBp).points,
      "Pulse": pick(NEWS2.pulse, i.pulse).points,
      "Consciousness": i.consciousness === "Alert" ? 0 : 3,
      "Temperature": pick(NEWS2.temp, i.temperature, 1).points,
    };
    const total = Object.values(p).reduce((a, b) => a + b, 0);
    const red = Object.entries(p).some(([k, v]) => v === 3 && k !== "Air or oxygen");
    const [risk, response, monitoring] = total >= 7 ? ["High", "Emergency response", "Continuous monitoring of vital signs"]
      : total >= 5 ? ["Medium", "Urgent response", "Minimum 1-hourly"]
      : red ? ["Low-medium (a 3 in one parameter)", "Urgent ward-based response", "Minimum 1-hourly"]
      : total >= 1 ? ["Low", "Ward-based response", "Minimum 4-6-hourly"] : ["Low", "Continue routine monitoring", "Minimum 12-hourly"];
    const outputs: Record<string, Output> = {
      score: { label: "NEWS2", value: total, raw: total, citations: c },
      breakdown: { label: "Points by parameter", value: Object.entries(p).map(([k, v]) => `${k} ${v}`).join("; "), citations: c },
      risk: { label: "Clinical risk", value: risk, citations: c },
      response: { label: "Response (RCP Chart 2)", value: response, citations: c },
      monitoring: { label: "Monitoring frequency (RCP Chart 4)", value: monitoring, citations: c },
    };
    const warnings: Warning[] = [];
    if (scale2) warnings.push({ severity: "caution", code: "news2-scale2", message: "SpO₂ Scale 2 is only for confirmed hypercapnic respiratory failure with a prescribed target of 88-92%; in anyone else it hides hypoxaemia." });
    if (i.consciousness !== "Alert") warnings.push({ severity: "caution", code: "news2-new-confusion", message: "New confusion or reduced consciousness scores 3 on its own: urgent clinical review." });
    return buildResult(this, outputs, [`NEWS2 = ${total}: ${risk.toLowerCase()} clinical risk.`, `${response}; ${monitoring.toLowerCase()}.`], warnings);
  },
};

export const CARDIO_SCORES: CalculatorSpec[] = [cha2ds2vasc, hasBled, timi, heart, wellsPe, wellsDvt, perc, qsofa, news2];
