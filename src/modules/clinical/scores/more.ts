import type { CalculatorSpec, Warning } from "../../../core/types.js";
import { makeScore } from "../../../core/score.js";
import { num } from "../../../core/validate.js";
import { creatField, creatinineToMgdl, checkCreat } from "../calculators/renal.js";

/*
 * 0.4 second wave: CHA₂DS₂-VA (ESC 2024), Centor and FeverPAIN (NICE NG84), SOFA (Sepsis-3 Table 1),
 * ASPECTS (Pexman 2001). Every points table is pinned by hand in test/score-pins.ts.
 */

// ---------------- CHA₂DS₂-VA (ESC 2024) ----------------
export const cha2ds2va = makeScore({
  id: "cha2ds2-va", version: "1.0.0", name: "CHA₂DS₂-VA (stroke risk in atrial fibrillation, ESC 2024)", category: "cardiology",
  summary: "The ESC 2024 stroke risk score for atrial fibrillation (0-8): CHA₂DS₂-VASc without the sex category, with the guideline's anticoagulation thresholds.",
  citations: ["rienstra-2024-esc-af", "van-gelder-2024-af", "boriani-2024-af"],
  source: { citation: "rienstra-2024-esc-af", locator: "Section on CHA₂DS₂-VA (review by the guideline task force chairs)", check: "secondary",
    note: "Points as written by the guideline's own task force in Europace 2024; the recommendation classes (I, IIa; level C) are from Boriani 2024 Table 1. The guideline text itself was not read here." },
  items: [
    { kind: "bool", name: "chf", label: "Congestive heart failure", points: 1, description: "Heart failure, or moderate to severe left ventricular dysfunction." },
    { kind: "bool", name: "hypertension", label: "Hypertension", points: 1, description: "Hypertension, treated or not." },
    { kind: "choice", name: "age", label: "Age", description: "Age group.", options: [
      { value: "0 Under 65", points: 0 }, { value: "1 65 to 74", points: 1 }, { value: "2 75 or older", points: 2 }] },
    { kind: "bool", name: "diabetes", label: "Diabetes", points: 1, description: "Diabetes mellitus." },
    { kind: "bool", name: "stroke", label: "Stroke, TIA or arterial thromboembolism", points: 2, description: "Previous stroke, transient ischaemic attack or arterial thromboembolism." },
    { kind: "bool", name: "vascular", label: "Vascular disease", points: 1, description: "Previous myocardial infarction, peripheral artery disease or aortic plaque." },
  ],
  scoreLabel: "CHA₂DS₂-VA", stratumLabel: "ESC 2024 recommendation",
  strata: [
    { min: 0, max: 0, label: "No anticoagulation threshold met (0)", detail: "Low risk of stroke; reassess risk factors over time." },
    { min: 1, max: 1, label: "Oral anticoagulation should be considered (1; class IIa, level C)" },
    { min: 2, max: 8, label: "Oral anticoagulation recommended (2 or more; class I, level C)", detail: "A DOAC is preferred over a vitamin K antagonist, except with a mechanical valve or moderate to severe mitral stenosis." },
  ],
  limitations: ["Not for atrial fibrillation with a mechanical heart valve or moderate to severe mitral stenosis.",
    "The ESC dropped the sex category: female sex is a risk modifier, not a risk factor on its own. US guidelines (2023) still use CHA₂DS₂-VASc."],
});

// ---------------- Centor and FeverPAIN (NICE NG84) ----------------
export const centor = makeScore({
  id: "centor", version: "1.0.0", name: "Centor criteria (sore throat)", category: "infectious-disease",
  summary: "Four signs (0-4) that estimate the chance of streptococcal sore throat, with NICE NG84's likelihood bands.",
  citations: ["nice-ng84-sore-throat"],
  source: { citation: "nice-ng84-sore-throat", locator: "Terms used in the guideline: Centor criteria", check: "read" },
  items: [
    { kind: "bool", name: "exudate", label: "Tonsillar exudate", points: 1, description: "Exudate on the tonsils." },
    { kind: "bool", name: "nodes", label: "Tender anterior cervical lymphadenopathy", points: 1, description: "Tender anterior cervical lymphadenopathy or lymphadenitis." },
    { kind: "bool", name: "fever", label: "History of fever", points: 1, description: "History of fever over 38°C." },
    { kind: "bool", name: "noCough", label: "Absence of cough", points: 1, description: "No cough." },
  ],
  scoreLabel: "Centor", stratumLabel: "Likelihood of isolating streptococcus (NICE NG84)",
  strata: [
    { min: 0, max: 2, label: "3 to 17%", detail: "NICE: consider no antibiotic." },
    { min: 3, max: 4, label: "32 to 56%", detail: "NICE: consider an immediate or back-up antibiotic, together with advice." },
  ],
  limitations: ["NICE NG84 recommends FeverPAIN or Centor for acute sore throat; neither replaces judgement in a very unwell patient.",
    "McIsaac's version adds age points; it is a separate calculator here (McIsaac / modified Centor)."],
});

// ---------------- McIsaac (modified Centor), as printed in NCDC/ICMR NTG 2025 p48 ----------------
export const mcisaac = makeScore({
  id: "mcisaac", version: "1.0.0", name: "McIsaac score (modified Centor, sore throat)", category: "infectious-disease",
  summary: "Centor's four signs plus age points (-1 to 5), with the risk bands printed in India's National Treatment Guidelines 2025.",
  citations: ["ncdc-ntg-2025", "mcisaac-1998-sore-throat", "mcisaac-2004-pharyngitis"],
  source: { citation: "ncdc-ntg-2025", locator: "Section 7.2 pharyngitis, 'Centor Score (Modified/McIsaac)' table, printed page 48", check: "secondary",
    note: "Points and bands as printed in the NTG. The original McIsaac 1998 paper could be read as an abstract only (score 'ranging in value from 0 to 4'). The print shows overlapping age bands '3-14 years' (1) and '14-44 years' (0); age 14 is scored 1 here." },
  items: [
    { kind: "choice", name: "age", label: "Age", description: "Age group (as printed: 3-14 years 1, 14-44 years 0, over 44 years -1).", options: [
      { value: "1 3 to 14 years", points: 1 }, { value: "0 15 to 44 years", points: 0 }, { value: "-1 Over 44 years", points: -1 }] },
    { kind: "bool", name: "fever", label: "High fever (over 100.4 °F)", points: 1, description: "Temperature over 100.4 °F (38 °C)." },
    { kind: "bool", name: "exudate", label: "Tonsillar exudate", points: 1, description: "Exudate on the tonsils." },
    { kind: "bool", name: "noCough", label: "Absence of cough", points: 1, description: "No cough." },
    { kind: "bool", name: "nodes", label: "Presence of lymphadenopathy", points: 1, description: "Cervical lymphadenopathy (McIsaac: swollen, tender anterior cervical nodes)." },
  ],
  scoreLabel: "McIsaac", stratumLabel: "Risk of group A streptococcal pharyngitis (NTG 2025)",
  strata: [
    { min: -1, max: 1, label: "Low risk (0-1)", detail: "NTG: low probability of strep throat; further testing or antibiotic treatment may not be necessary." },
    { min: 2, max: 2, label: "Moderate risk (2)", detail: "NTG: some guidelines suggest rapid strep testing." },
    { min: 3, max: 5, label: "High risk (3-4)", detail: "NTG: rapid antigen test or throat culture is generally recommended, with antibiotics considered if the test is positive." },
  ],
  extra: (_i, total) => ({ warnings: total < 0 || total > 4 ? [{ severity: "info", code: "mcisaac-outside-printed-bands",
    message: `A total of ${total} is outside the printed bands (0 to 4); it is shown with the nearest band.` }] : [] }),
  limitations: ["The points come from a guideline's reproduction of McIsaac's score, not from the original paper's table.",
    "McIsaac 2004 found that treating adults on a score of 3 or 4 without a test led to many unnecessary antibiotics."],
});

export const feverpain = makeScore({
  id: "feverpain", version: "1.0.0", name: "FeverPAIN (sore throat)", category: "infectious-disease",
  summary: "Five features (0-5) that estimate the chance of streptococcal sore throat, with NICE NG84's likelihood bands.",
  citations: ["nice-ng84-sore-throat", "little-2013-feverpain"],
  source: { citation: "nice-ng84-sore-throat", locator: "Terms used in the guideline: FeverPAIN score", check: "read" },
  items: [
    { kind: "bool", name: "fever", label: "Fever", points: 1, description: "Fever during the previous 24 hours." },
    { kind: "bool", name: "purulence", label: "Purulence", points: 1, description: "Pus on the tonsils." },
    { kind: "bool", name: "attendRapidly", label: "Attended rapidly", points: 1, description: "Seen within 3 days of the start of symptoms." },
    { kind: "bool", name: "inflamed", label: "Severely inflamed tonsils", points: 1, description: "Severely inflamed tonsils." },
    { kind: "bool", name: "noCoughCoryza", label: "No cough or coryza", points: 1, description: "No cough and no coryza (runny, inflamed nose)." },
  ],
  scoreLabel: "FeverPAIN", stratumLabel: "Likelihood of isolating streptococcus (NICE NG84)",
  strata: [
    { min: 0, max: 1, label: "13 to 18%", detail: "NICE: consider no antibiotic." },
    { min: 2, max: 3, label: "34 to 40%", detail: "NICE: consider no antibiotic or a back-up antibiotic." },
    { min: 4, max: 5, label: "62 to 65%", detail: "NICE: consider an immediate or back-up antibiotic." },
  ],
  limitations: ["Derived and validated in UK primary care, age 3 and over."],
});

// ---------------- SOFA (Sepsis-3 Table 1) ----------------
const RESP = ["0 PaO2/FiO2 400 or more", "1 PaO2/FiO2 under 400", "2 PaO2/FiO2 under 300", "3 PaO2/FiO2 under 200 with respiratory support", "4 PaO2/FiO2 under 100 with respiratory support"];
const CVS = ["0 MAP 70 mmHg or more", "1 MAP under 70 mmHg", "2 Dopamine under 5 or dobutamine (any dose)",
  "3 Dopamine 5.1-15, or adrenaline 0.1 or less, or noradrenaline 0.1 or less", "4 Dopamine over 15, or adrenaline over 0.1, or noradrenaline over 0.1"];
const RENAL = ["0 Creatinine under 1.2 mg/dL", "1 Creatinine 1.2-1.9 mg/dL", "2 Creatinine 2.0-3.4 mg/dL",
  "3 Creatinine 3.5-4.9 mg/dL, or urine under 500 mL/day", "4 Creatinine 5.0 mg/dL or more, or urine under 200 mL/day"];
const opts = (xs: string[]) => xs.map((value, points) => ({ value, points }));

export const sofa = makeScore({
  id: "sofa", version: "1.0.0", name: "SOFA (Sequential Organ Failure Assessment)", category: "critical-care",
  summary: "Organ dysfunction score (0-24) across six systems, exactly as Table 1 of Sepsis-3; a rise of 2 or more with infection defines sepsis.",
  citations: ["singer-2016-sepsis3", "vincent-1996-sofa"],
  source: { citation: "singer-2016-sepsis3", locator: "Table 1", check: "read",
    note: "Values between two printed ranges (e.g. bilirubin 1.95, creatinine 4.95) go to the lower band; a value at the printed upper threshold (bilirubin 12.0, creatinine 5.0) scores 4." },
  inputs: [
    { name: "pao2", label: "PaO2", type: "number", unit: "mmHg", min: 20, max: 700, description: "Arterial oxygen tension." },
    { name: "fio2", label: "FiO2", type: "number", unit: "%", min: 21, max: 100, description: "Inspired oxygen, percent." },
    { name: "respiratorySupport", label: "On respiratory support", type: "boolean", description: "Mechanical ventilation or other respiratory support (needed for 3 or 4 points)." },
    { name: "platelets", label: "Platelets", type: "number", unit: "×10³/µL", min: 0, max: 2000, description: "Platelet count, thousands per µL." },
    { name: "bilirubin", label: "Bilirubin", type: "number", unit: "mg/dL", min: 0.1, max: 80, description: "Total bilirubin, mg/dL." },
    { name: "cardiovascular", label: "Cardiovascular", type: "enum", options: CVS, description: "Lowest MAP, or vasopressor doses in µg/kg/min given for at least 1 hour." },
    { name: "gcs", label: "Glasgow Coma Scale", type: "number", min: 3, max: 15, description: "GCS total (use the pre-sedation value if sedated)." },
    ...creatField,
    { name: "urineOutput", label: "Urine output", type: "number", unit: "mL/day", min: 0, max: 20000, optional: true, description: "24-hour urine output, if known." },
  ],
  items: [
    { kind: "choice", name: "respiration", label: "Respiration (PaO2/FiO2, mmHg)", description: "From PaO2, FiO2 and respiratory support.", options: opts(RESP) },
    { kind: "number", name: "platelets", label: "Coagulation (platelets ×10³/µL)", unit: "×10³/µL", min: 0, max: 2000, description: "Platelet count.", bands: [
      { points: 0, min: 150, label: "150 or more" }, { points: 1, min: 100, max: 150, maxIncl: false, label: "Under 150" },
      { points: 2, min: 50, max: 100, maxIncl: false, label: "Under 100" }, { points: 3, min: 20, max: 50, maxIncl: false, label: "Under 50" },
      { points: 4, max: 20, maxIncl: false, label: "Under 20" }] },
    { kind: "number", name: "bilirubin", label: "Liver (bilirubin mg/dL)", unit: "mg/dL", min: 0.1, max: 80, description: "Total bilirubin.", bands: [
      { points: 0, max: 1.2, maxIncl: false, label: "Under 1.2" }, { points: 1, min: 1.2, max: 2, maxIncl: false, label: "1.2-1.9" },
      { points: 2, min: 2, max: 6, maxIncl: false, label: "2.0-5.9" }, { points: 3, min: 6, max: 12, maxIncl: false, label: "6.0-11.9" },
      { points: 4, min: 12, label: "Over 12.0" }] },
    { kind: "choice", name: "cardiovascular", label: "Cardiovascular", description: "MAP or vasopressors (µg/kg/min for at least 1 hour).", options: opts(CVS) },
    { kind: "number", name: "gcs", label: "Central nervous system (GCS)", unit: "", min: 3, max: 15, description: "Glasgow Coma Scale.", bands: [
      { points: 0, min: 15, label: "15" }, { points: 1, min: 13, max: 14, label: "13-14" }, { points: 2, min: 10, max: 12, label: "10-12" },
      { points: 3, min: 6, max: 9, label: "6-9" }, { points: 4, max: 6, maxIncl: false, label: "Under 6" }] },
    { kind: "choice", name: "renal", label: "Renal (creatinine or urine output)", description: "The higher of the creatinine and urine output scores.", options: opts(RENAL) },
  ],
  prepare(i) {
    const pf = (i.pao2 as number) / ((i.fio2 as number) / 100);
    const sup = i.respiratorySupport === true;
    const w: Warning[] = [];
    let r = pf >= 400 ? 0 : pf >= 300 ? 1 : pf >= 200 ? 2 : pf >= 100 ? 3 : 4;
    if (r >= 3 && !sup) { r = 2; w.push({ severity: "info", code: "sofa-no-support", message: "PaO2/FiO2 is under 200 but no respiratory support is recorded; Sepsis-3 gives 3 or 4 points only with respiratory support, so respiration scores 2." }); }
    const scr = creatinineToMgdl(i.creatinine as number, i.creatinineUnit as "mg/dL" | "µmol/L"); checkCreat(scr, w);
    const c = scr >= 5 ? 4 : scr >= 3.5 ? 3 : scr >= 2 ? 2 : scr >= 1.2 ? 1 : 0;
    const uo = i.urineOutput as number | undefined;
    const u = uo === undefined ? 0 : uo < 200 ? 4 : uo < 500 ? 3 : 0;
    if (u > c) w.push({ severity: "info", code: "sofa-urine-scores", message: `Urine output scores ${u}, higher than creatinine (${c}), so renal scores ${u}.` });
    if (i.gcs !== 15) w.push({ severity: "info", code: "sofa-sedation", message: "In a sedated patient, score the GCS the patient would have without sedation." });
    return {
      values: { respiration: RESP[r], platelets: i.platelets, bilirubin: i.bilirubin, cardiovascular: i.cardiovascular, gcs: i.gcs, renal: RENAL[Math.max(c, u)] },
      outputs: { pf: num("PaO2/FiO2", pf, "mmHg", ["singer-2016-sepsis3"], 0) },
      warnings: w,
    };
  },
  scoreLabel: "SOFA", stratumLabel: "Against a baseline of zero",
  strata: [{ min: 0, max: 1, label: "Under 2" },
    { min: 2, max: 24, label: "2 or more: meets the Sepsis-3 organ dysfunction threshold if the rise is acute and from infection" }],
  extra: () => ({ interpretation: [
    "Sepsis-3: organ dysfunction is an acute change in total SOFA of 2 points or more consequent to infection.",
    "The baseline SOFA can be assumed to be zero in a patient not known to have pre-existing organ dysfunction.",
  ] }),
  limitations: ["Describes organ dysfunction; it is not a diagnosis of sepsis on its own and not a triage tool.",
    "Use the worst value in the past 24 hours for each system."],
});

// ---------------- ASPECTS (Pexman 2001) ----------------
const REGIONS: Array<[string, string, string]> = [
  ["caudate", "C: caudate head", "Caudate head."], ["lentiform", "L: lentiform nucleus", "Lentiform nucleus."],
  ["internalCapsule", "IC: internal capsule", "Internal capsule."], ["insula", "I: insular ribbon", "Insular ribbon."],
  ["m1", "M1: anterior MCA cortex", "Anterior MCA cortex at the basal ganglia level."], ["m2", "M2: MCA cortex lateral to the insula", "MCA cortex lateral to the insular ribbon."],
  ["m3", "M3: posterior MCA cortex", "Posterior MCA cortex at the basal ganglia level."], ["m4", "M4: anterior MCA territory above M1", "Anterior MCA territory superior to M1."],
  ["m5", "M5: lateral MCA territory above M2", "Lateral MCA territory superior to M2."], ["m6", "M6: posterior MCA territory above M3", "Posterior MCA territory superior to M3."],
];
export const aspects = makeScore({
  id: "aspects", version: "1.0.0", name: "ASPECTS (Alberta Stroke Program Early CT Score)", category: "stroke",
  summary: "Non-contrast CT score of early ischaemic change in the MCA territory: 10 minus one point for each of ten regions affected.",
  citations: ["pexman-2001-aspects", "barber-2000-aspects"],
  source: { citation: "pexman-2001-aspects", locator: "Methods and Figure 1", check: "read" },
  items: REGIONS.map(([name, label, d]) => ({ kind: "bool" as const, name, label, points: -1, description: `${d} Tick if it shows early ischaemic change (hypoattenuation or focal swelling).` })),
  finalize: (s) => 10 + s,
  scoreLabel: "ASPECTS", stratumLabel: "Pexman 2001",
  strata: [
    { min: 0, max: 7, label: "7 or less", detail: "Pexman 2001: a sharp increase in dependence and death occurs with an ASPECTS of 7 or less." },
    { min: 8, max: 10, label: "8 to 10" },
  ],
  limitations: ["For anterior-circulation (MCA) stroke on non-contrast CT; it does not score the posterior circulation.",
    "Reader agreement depends on training; score each region on both levels (basal ganglia and supraganglionic)."],
});

export const MORE_SCORES: CalculatorSpec[] = [cha2ds2va, centor, mcisaac, feverpain, sofa, aspects];
