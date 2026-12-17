import { ValidationError, type CalculatorSpec, type InputField, type Warning } from "../../../core/types.js";
import { makeScore } from "../../../core/score.js";

/*
 * Guillain-Barré syndrome prognosis: EGRIS (Walgaard 2010) and mEGOS (Walgaard 2011).
 * Neither original's points table was readable to us as text (EGRIS paper not in PMC; the mEGOS table
 * is an image in PMC), so both are pinned to published reproductions and marked "secondary".
 * Points pinned by hand in test/score-pins.ts and band edges in EDGE_PINS.
 */

const MRC_DESC = "MRC sum score (0-60): MRC grade 0-5 for shoulder abduction, elbow flexion, wrist extension, hip flexion, knee extension and ankle dorsiflexion on both sides. Higher means stronger.";

function wholeNumber(field: string, v: unknown): void {
  if (typeof v === "number" && !Number.isInteger(v)) throw new ValidationError(field, "must be a whole number");
}

// ---------------- EGRIS ----------------
export const egris = makeScore({
  id: "egris", version: "1.0.0", name: "EGRIS (Erasmus GBS Respiratory Insufficiency Score)", category: "neurology",
  summary: "Predicts the chance that a patient with Guillain-Barré syndrome will need mechanical ventilation within 1 week, from three findings at hospital admission (0-7).",
  citations: ["walgaard-2010-egris", "leonhard-2019-gbs"],
  source: { citation: "leonhard-2019-gbs", locator: "Box 3 (adapted from Walgaard 2010)", check: "secondary",
    note: "The original paper's abstract (read) confirms the three predictors and the 0-7 range with risks from 1 to 91%." },
  items: [
    { kind: "number", name: "daysOnsetToAdmission", label: "Days between onset of weakness and hospital admission", unit: "days", min: 0, max: 60,
      description: "Whole days from the first weakness to hospital admission.", bands: [
        { points: 0, min: 7, minIncl: false, label: "More than 7" }, { points: 1, min: 3, minIncl: false, max: 7, label: "4-7" }, { points: 2, max: 3, label: "3 or fewer" }] },
    { kind: "bool", name: "facialBulbar", label: "Facial and/or bulbar weakness at admission", points: 1, description: "Facial weakness, or bulbar weakness (swallowing, speech), at hospital admission." },
    { kind: "number", name: "mrcSum", label: "MRC sum score at admission", unit: "", min: 0, max: 60, description: MRC_DESC, bands: [
      { points: 0, min: 50, minIncl: false, label: "51-60" }, { points: 1, min: 40, minIncl: false, max: 50, label: "41-50" },
      { points: 2, min: 30, minIncl: false, max: 40, label: "31-40" }, { points: 3, min: 20, minIncl: false, max: 30, label: "21-30" },
      { points: 4, max: 20, label: "20 or less" }] },
  ],
  prepare(i) {
    wholeNumber("daysOnsetToAdmission", i.daysOnsetToAdmission);
    wholeNumber("mrcSum", i.mrcSum);
    return { values: i };
  },
  scoreLabel: "EGRIS", stratumLabel: "Risk of mechanical ventilation within 1 week (Leonhard 2019 Box 3)",
  strata: [
    { min: 0, max: 2, label: "Low (0-2): about 4%" },
    { min: 3, max: 4, label: "Intermediate (3-4): about 24%" },
    { min: 5, max: 7, label: "High (5-7): about 65%" }],
  limitations: [
    "Derived in Dutch patients with GBS aged over 6 years; Leonhard 2019 notes it had not then been validated internationally, so risks may differ in other populations and age groups.",
    "A low score does not remove the need to monitor breathing (vital capacity, bulbar function) in every patient with GBS.",
    "Uses findings at hospital admission; it is not meant to be recalculated from later findings.",
  ],
});

// ---------------- mEGOS ----------------
const TIMEPOINTS = ["at hospital admission", "at day 7 of admission"] as const;

const megosInputs: InputField[] = [
  { name: "timepoint", label: "When the MRC sum score was taken", type: "enum", options: TIMEPOINTS,
    description: "mEGOS weighs the MRC sum score more at day 7 (0-12 scale) than at admission (0-9 scale)." },
  { name: "ageYears", label: "Age", type: "number", unit: "years", min: 6, max: 110, description: "Age in whole years at onset. The model was derived in patients aged 6 or older." },
  { name: "diarrhoea", label: "Preceding diarrhoea", type: "boolean", description: "Diarrhoea before the onset of weakness (+1)." },
  { name: "mrcSum", label: "MRC sum score", type: "number", min: 0, max: 60, description: MRC_DESC },
];

export const megos = makeScore({
  id: "megos", version: "1.0.0", name: "mEGOS (modified Erasmus GBS Outcome Score)", category: "neurology",
  summary: "Predicts the risk that a patient with Guillain-Barré syndrome cannot walk unaided at 4 weeks, 3 and 6 months, from age, preceding diarrhoea and the MRC sum score at admission (0-9) or at day 7 (0-12).",
  citations: ["walgaard-2011-megos", "doets-2022-megos", "frontiers-2023-megos"],
  source: { citation: "frontiers-2023-megos", locator: "Methods, section 2.3 (reproduces the mEGOS of Walgaard 2011)", check: "secondary",
    note: "The original's Table 3 is an image we could not read as text; its abstract (read) confirms the predictors and its text the 0-9 and 0-12 ranges." },
  inputs: megosInputs,
  items: [
    { kind: "number", name: "ageYears", label: "Age", unit: "years", min: 6, max: 110, description: "", bands: [
      { points: 0, max: 40, label: "40 or under" }, { points: 1, min: 40, minIncl: false, max: 60, label: "41-60" }, { points: 2, min: 60, minIncl: false, label: "Over 60" }] },
    { kind: "bool", name: "diarrhoea", label: "Preceding diarrhoea", points: 1, description: "" },
    { kind: "number", name: "mrcAdmission", label: "MRC sum score at admission", unit: "", min: 0, max: 60, description: "", bands: [
      { points: 0, min: 50, minIncl: false, label: "51-60" }, { points: 2, min: 40, minIncl: false, max: 50, label: "41-50" },
      { points: 4, min: 30, minIncl: false, max: 40, label: "31-40" }, { points: 6, max: 30, label: "30 or less" }] },
    { kind: "number", name: "mrcDay7", label: "MRC sum score at day 7", unit: "", min: 0, max: 60, description: "", bands: [
      { points: 0, min: 50, minIncl: false, label: "51-60" }, { points: 3, min: 40, minIncl: false, max: 50, label: "41-50" },
      { points: 6, min: 30, minIncl: false, max: 40, label: "31-40" }, { points: 9, max: 30, label: "30 or less" }] },
  ],
  prepare(i) {
    wholeNumber("ageYears", i.ageYears);
    wholeNumber("mrcSum", i.mrcSum);
    const day7 = i.timepoint === TIMEPOINTS[1];
    const values: Record<string, unknown> = { ageYears: i.ageYears, diarrhoea: i.diarrhoea, [day7 ? "mrcDay7" : "mrcAdmission"]: i.mrcSum };
    const warnings: Warning[] = [];
    if ((i.mrcSum as number) === 60) warnings.push({ severity: "info", code: "full-strength",
      message: "An MRC sum score of 60 means full strength; mEGOS was derived and validated in patients unable to walk unaided, so check that it applies." });
    return { values, warnings, interpretation: [day7
      ? "Day-7 scale (0-12). Walgaard 2011 found the day-7 model predicted outcome better than the admission model."
      : "Admission scale (0-9). Recalculate at day 7 of admission: the day-7 model predicted outcome better in Walgaard 2011."] };
  },
  scoreLabel: "mEGOS", strata: [],
  extra(_i, total) {
    return { interpretation: [`A higher mEGOS means a higher risk of being unable to walk unaided. The predicted risk for a score of ${total} comes from the curves in Walgaard 2011 (Figure 1), which we could not read as numbers, so no percentage is given here.`] };
  },
  limitations: [
    "Derived in Dutch patients; the international validation (IGOS, Doets 2022) found outcomes worse than predicted in Europe and North America and better than predicted in Asia.",
    "Validated (IGOS) in patients with GBS aged 6 or older who could not walk unaided at entry.",
    "Gives a group risk to guide counselling and trials, not a certain outcome for one patient.",
  ],
});

export const GBS_SCORES: CalculatorSpec[] = [egris, megos];
