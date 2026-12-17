/**
 * Neurology scores. Every points table is re-typed by hand in test/score-pins.ts from the source named
 * in `source`; wording follows the source, shortened only where noted.
 */
import type { CalculatorSpec, Output, Warning } from "../../../core/types.js";
import { makeScore, pointsTable, type ScoreItem } from "../../../core/score.js";
import { buildResult } from "../../../core/validate.js";

const U = { reviewer: null, date: null, status: "unreviewed" as const };

// ---------------- Glasgow Coma Scale with GCS-Pupils ----------------
const gcsItems: ScoreItem[] = [
  { kind: "choice", name: "eye", label: "Eye opening", description: "Best eye response. NT if it cannot be tested (e.g. eyes swollen shut).",
    options: [{ value: "4 Spontaneous", points: 4 }, { value: "3 To sound", points: 3 }, { value: "2 To pressure", points: 2 }, { value: "1 None", points: 1 }, { value: "NT Not testable", points: null }] },
  { kind: "choice", name: "verbal", label: "Verbal response", description: "Best verbal response. NT if it cannot be tested (e.g. intubated: record VT).",
    options: [{ value: "5 Orientated", points: 5 }, { value: "4 Confused", points: 4 }, { value: "3 Words", points: 3 }, { value: "2 Sounds", points: 2 }, { value: "1 None", points: 1 }, { value: "NT Not testable", points: null }] },
  { kind: "choice", name: "motor", label: "Best motor response", description: "Best response of either arm. NT if it cannot be tested.",
    options: [{ value: "6 Obeys commands", points: 6 }, { value: "5 Localising", points: 5 }, { value: "4 Normal flexion", points: 4 }, { value: "3 Abnormal flexion", points: 3 }, { value: "2 Extension", points: 2 }, { value: "1 None", points: 1 }, { value: "NT Not testable", points: null }] },
];
const pupilOptions = ["0 Both pupils react to light", "1 One pupil unreactive", "2 Both pupils unreactive", "Not assessed"] as const;

export const gcs: CalculatorSpec = {
  id: "gcs", version: "1.0.0", name: "Glasgow Coma Scale (with GCS-Pupils)", category: "neurology",
  summary: "Records eye, verbal and motor responses (total 3-15) the way the official assessment aid does, and the GCS-Pupils score (1-15) when pupil reactivity is known.",
  inputs: [
    ...gcsItems.map((it) => ({ name: it.name, label: it.label, type: "enum" as const, options: it.kind === "choice" ? it.options.map((o) => o.value) : [], description: it.description })),
    { name: "pupils", label: "Pupil reactivity (for GCS-P)", type: "enum", options: pupilOptions, optional: true, description: "Pupils unreactive to light, for the GCS-Pupils score. Leave empty if not assessed." },
  ],
  citations: ["teasdale-2014-gcs", "gcs-assessment-aid", "brennan-2018-gcsp"], knowledgeBase: [],
  pointsTable: [
    ...pointsTable({ items: gcsItems, source: { citation: "gcs-assessment-aid", locator: "", check: "read" } }),
    { item: "Pupil Reactivity Score (subtracted)", choice: "One pupil unreactive", points: 1, citation: "brennan-2018-gcsp" },
    { item: "Pupil Reactivity Score (subtracted)", choice: "Both pupils unreactive", points: 2, citation: "brennan-2018-gcsp" },
  ],
  sourceCheck: { citation: "gcs-assessment-aid", locator: "Assessment aid: scoring of each component", check: "read" },
  limitations: [
    "The official aid asks for the three components to be reported (e.g. E2 V3 M5), not only the total; the total loses information.",
    "There are no official severity bands. Mild (13-15), moderate (9-12) and severe (3-8) are conventions from head-injury practice, not part of the scale.",
    "When any component is not testable the total is not calculated: the components are reported with NT (VT when intubated).",
    "GCS-P = GCS total minus the number of unreactive pupils (Brennan 2018); it was derived for prognosis in traumatic brain injury.",
  ],
  review: U,
  compute(i: Record<string, string>) {
    const pts = (name: string) => {
      const it = gcsItems.find((x) => x.name === name)!;
      return it.kind === "choice" ? it.options.find((o) => o.value === i[name])!.points : null;
    };
    const e = pts("eye"), v = pts("verbal"), m = pts("motor");
    const code = `E${e ?? "NT"} ${v === null ? (i.verbal.startsWith("NT") ? "VT" : "VNT") : "V" + v} M${m ?? "NT"}`;
    const outputs: Record<string, Output> = { components: { label: "Components", value: code, citations: ["gcs-assessment-aid"] } };
    const interpretation: string[] = [];
    const warnings: Warning[] = [];
    if (e === null || v === null || m === null) {
      outputs.score = { label: "GCS total", value: null, citations: ["gcs-assessment-aid"] };
      interpretation.push(`Record as ${code}. A total is not given when a component is not testable.`);
      warnings.push({ severity: "caution", code: "gcs-not-testable", message: "At least one component is not testable, so no total is given. Report the components; do not count NT as 1." });
    } else {
      const total = e + v + m;
      outputs.score = { label: "GCS total", value: total, raw: total, citations: ["gcs-assessment-aid"] };
      interpretation.push(`GCS ${total} (${code}).`);
      if (i.pupils && i.pupils !== "Not assessed") {
        const prs = Number(i.pupils[0]);
        const p = total - prs;
        outputs.gcsP = { label: "GCS-Pupils score", value: p, raw: p, citations: ["brennan-2018-gcsp"] };
        interpretation.push(`GCS-P ${p} = GCS ${total} minus pupil reactivity score ${prs}.`);
      }
    }
    return buildResult(this, outputs, interpretation, warnings);
  },
};

// ---------------- FOUR score ----------------
const fourRows = (labels: string[]) => labels.map((l, i) => ({ value: `${4 - i} ${l}`, points: 4 - i }));
export const four = makeScore({
  id: "four-score", version: "1.0.0", name: "FOUR score (Full Outline of UnResponsiveness)", category: "neurology",
  summary: "Coma scale of eye, motor, brainstem and respiration responses, each 0-4 (total 0-16); usable in intubated patients.",
  citations: ["wijdicks-2005-four", "iyer-2009-four"],
  source: { citation: "iyer-2009-four", locator: "Figure 1 (reproduction of the FOUR score)", check: "secondary",
    note: "Wording follows Iyer 2009, Figure 1; the original Wijdicks 2005 table was not read in full." },
  items: [
    { kind: "choice", name: "eye", label: "Eye response", description: "Best of at least three trials.", options: fourRows([
      "Eyelids open or opened, tracking, or blinking to command", "Eyelids open but not tracking", "Eyelids closed but open to loud voice",
      "Eyelids closed but open to pain", "Eyelids remain closed with pain"]) },
    { kind: "choice", name: "motor", label: "Motor response", description: "Best response of the arms.", options: fourRows([
      "Thumbs-up, fist, or peace sign", "Localizing to pain", "Flexion response to pain", "Extension response to pain",
      "No response to pain or generalized myoclonus status"]) },
    { kind: "choice", name: "brainstem", label: "Brainstem reflexes", description: "Pupil, corneal and cough reflexes.", options: fourRows([
      "Pupil and corneal reflexes present", "One pupil wide and fixed", "Pupil or corneal reflexes absent",
      "Pupil and corneal reflexes absent", "Absent pupil, corneal, and cough reflex"]) },
    { kind: "choice", name: "respiration", label: "Respiration", description: "Breathing pattern, or ventilator triggering if intubated.", options: fourRows([
      "Not intubated, regular breathing pattern", "Not intubated, Cheyne-Stokes breathing pattern", "Not intubated, irregular breathing",
      "Breathes above ventilator rate", "Breathes at ventilator rate or apnea"]) },
  ],
  scoreLabel: "FOUR score", strata: [],
  limitations: ["A lower score means a deeper coma. The scale has no validated severity bands.",
    "A score of 0 in all four domains is consistent with, but does not establish, brain death."],
});

// ---------------- NIH Stroke Scale ----------------
const nih = (pairs: Array<[number | null, string]>) => pairs.map(([p, l]) => ({ value: `${p === null ? "UN" : p} ${l}`, points: p }));
const limb = nih([[0, "No drift"], [1, "Drift"], [2, "Some effort against gravity"], [3, "No effort against gravity; limb falls"], [4, "No movement"], [null, "Amputation or joint fusion"]]);
export const nihss = makeScore({
  id: "nihss", version: "1.0.0", name: "NIH Stroke Scale (NIHSS)", category: "stroke",
  summary: "Scores the 15 items of the NIH Stroke Scale (total 0-42) from the official NINDS scoring form.",
  citations: ["ninds-nihss"],
  source: { citation: "ninds-nihss", locator: "NINDS NIH Stroke Scale form, items 1a-11", check: "read" },
  items: [
    { kind: "choice", name: "loc", label: "1a Level of consciousness", description: "Alertness.", options: nih([[0, "Alert"], [1, "Not alert; arousable by minor stimulation"], [2, "Not alert; requires repeated stimulation"], [3, "Responds only with reflex motor or autonomic effects, or unresponsive"]]) },
    { kind: "choice", name: "locQuestions", label: "1b LOC questions", description: "Month and age.", options: nih([[0, "Answers both questions correctly"], [1, "Answers one question correctly"], [2, "Answers neither question correctly"]]) },
    { kind: "choice", name: "locCommands", label: "1c LOC commands", description: "Open and close eyes; grip and release.", options: nih([[0, "Performs both tasks correctly"], [1, "Performs one task correctly"], [2, "Performs neither task correctly"]]) },
    { kind: "choice", name: "gaze", label: "2 Best gaze", description: "Horizontal eye movements.", options: nih([[0, "Normal"], [1, "Partial gaze palsy"], [2, "Forced deviation, or total gaze paresis"]]) },
    { kind: "choice", name: "visual", label: "3 Visual", description: "Visual fields.", options: nih([[0, "No visual loss"], [1, "Partial hemianopia"], [2, "Complete hemianopia"], [3, "Bilateral hemianopia"]]) },
    { kind: "choice", name: "facial", label: "4 Facial palsy", description: "Show teeth, raise eyebrows, close eyes.", options: nih([[0, "Normal symmetrical movements"], [1, "Minor paralysis"], [2, "Partial paralysis"], [3, "Complete paralysis of one or both sides"]]) },
    { kind: "choice", name: "leftArm", label: "5a Motor arm, left", description: "Arm held for 10 seconds.", options: limb },
    { kind: "choice", name: "rightArm", label: "5b Motor arm, right", description: "Arm held for 10 seconds.", options: limb },
    { kind: "choice", name: "leftLeg", label: "6a Motor leg, left", description: "Leg held for 5 seconds.", options: limb },
    { kind: "choice", name: "rightLeg", label: "6b Motor leg, right", description: "Leg held for 5 seconds.", options: limb },
    { kind: "choice", name: "ataxia", label: "7 Limb ataxia", description: "Finger-nose and heel-shin. Absent (0) if the patient cannot understand or is paralysed.", options: nih([[0, "Absent"], [1, "Present in one limb"], [2, "Present in two limbs"], [null, "Amputation or joint fusion"]]) },
    { kind: "choice", name: "sensory", label: "8 Sensory", description: "Pinprick. Scored 2 automatically when 1a is 3.", options: nih([[0, "Normal; no sensory loss"], [1, "Mild-to-moderate sensory loss"], [2, "Severe to total sensory loss"]]) },
    { kind: "choice", name: "language", label: "9 Best language", description: "Naming, reading, describing. Scored 3 automatically when 1a is 3.", options: nih([[0, "No aphasia; normal"], [1, "Mild-to-moderate aphasia"], [2, "Severe aphasia"], [3, "Mute, global aphasia"]]) },
    { kind: "choice", name: "dysarthria", label: "10 Dysarthria", description: "Clarity of speech.", options: nih([[0, "Normal"], [1, "Mild-to-moderate dysarthria"], [2, "Severe dysarthria"], [null, "Intubated or other physical barrier"]]) },
    { kind: "choice", name: "extinction", label: "11 Extinction and inattention", description: "Neglect.", options: nih([[0, "No abnormality"], [1, "Inattention or extinction in one sensory modality"], [2, "Profound hemi-inattention or extinction to more than one modality"]]) },
  ],
  prepare(i) {
    if (i.loc !== "3 Responds only with reflex motor or autonomic effects, or unresponsive") return { values: i };
    const changed = i.sensory !== "2 Severe to total sensory loss" || i.language !== "3 Mute, global aphasia";
    return {
      values: { ...i, sensory: "2 Severe to total sensory loss", language: "3 Mute, global aphasia" },
      warnings: changed ? [{ severity: "info", code: "nihss-coma-rule", message: "Item 1a is 3, so the NINDS form scores sensory as 2 and language as 3 automatically; those entries were replaced." }] : [],
    };
  },
  scoreLabel: "NIHSS", strata: [],
  limitations: ["The form gives no official severity bands; trial and protocol cut-offs vary.",
    "Score each item as the patient performs, not as you think they could; record the first answer only.",
    "Items scored UN (amputation, joint fusion, intubation) are not added, so the total can understate the deficit."],
});

// ---------------- ICH score ----------------
export const ichScore = makeScore({
  id: "ich-score", version: "1.0.0", name: "ICH score (intracerebral haemorrhage)", category: "stroke",
  summary: "Grades spontaneous intracerebral haemorrhage (0-6) from GCS, age, location, volume and ventricular extension, with 30-day mortality from the derivation cohort.",
  citations: ["hemphill-2001-ich"],
  source: { citation: "hemphill-2001-ich", locator: "Abstract", check: "abstract",
    note: "Mortality for scores 1 to 4 is from published reproductions of the paper's table, not the abstract; reproductions differ for score 4 (94% or 97%)." },
  items: [
    { kind: "number", name: "gcs", label: "GCS", unit: "", min: 3, max: 15, description: "Glasgow Coma Scale at presentation.", bands: [
      { points: 2, max: 4, label: "3-4" }, { points: 1, min: 5, max: 12, label: "5-12" }, { points: 0, min: 13, label: "13-15" }] },
    { kind: "bool", name: "age80", label: "Age 80 or older", points: 1, description: "Age ≥80 years." },
    { kind: "bool", name: "infratentorial", label: "Infratentorial origin", points: 1, description: "Haemorrhage arises below the tentorium (brainstem or cerebellum)." },
    { kind: "bool", name: "volume30", label: "Volume 30 mL or more", points: 1, description: "ICH volume ≥30 cm³ on the first CT (ABC/2 method)." },
    { kind: "bool", name: "ivh", label: "Intraventricular haemorrhage", points: 1, description: "Blood in the ventricles on the first CT." },
  ],
  scoreLabel: "ICH score", stratumLabel: "30-day mortality (Hemphill 2001)",
  strata: [
    { min: 0, max: 0, label: "0% (0 of 26)", detail: "All 26 patients with score 0 survived (abstract)." },
    { min: 1, max: 1, label: "13%" }, { min: 2, max: 2, label: "26%" }, { min: 3, max: 3, label: "72%" },
    { min: 4, max: 4, label: "97% (some reproductions print 94%)" },
    { min: 5, max: 5, label: "100% (6 of 6)", detail: "All 6 patients with score 5 died (abstract)." },
    { min: 6, max: 6, label: "No patient scored 6 in the derivation cohort" },
  ],
  extra: (_i, total) => ({ warnings: total >= 1 && total <= 4 ? [{ severity: "info", code: "ich-mortality-secondary",
    message: "This mortality figure comes from reproductions of the paper's table, not from text we read in the original." }] : [] }),
  limitations: ["Derived on 152 patients in one centre; it estimates group mortality, not an individual's outcome.",
    "Early do-not-resuscitate orders inflate observed mortality; the score should not be used alone to limit care."],
});

// ---------------- Hunt and Hess ----------------
export const huntHess = makeScore({
  id: "hunt-hess", version: "1.0.0", name: "Hunt and Hess grade (subarachnoid haemorrhage)", category: "stroke",
  summary: "Clinical grade I-V of aneurysmal subarachnoid haemorrhage; serious systemic disease or severe vasospasm moves the grade one worse.",
  citations: ["hunt-hess-1968"],
  source: { citation: "hunt-hess-1968", locator: "Table 1 and text", check: "read" },
  items: [
    { kind: "choice", name: "grade", label: "Clinical grade", description: "The description that fits best.", options: [
      { value: "1 Asymptomatic, or minimal headache and slight nuchal rigidity", points: 1 },
      { value: "2 Moderate to severe headache, nuchal rigidity, no neurologic deficit other than cranial nerve palsy", points: 2 },
      { value: "3 Drowsiness, confusion, or mild focal deficit", points: 3 },
      { value: "4 Stupor, moderate to severe hemiparesis, possibly early decerebrate rigidity and vegetative disturbances", points: 4 },
      { value: "5 Deep coma, decerebrate rigidity, moribund appearance", points: 5 }] },
    { kind: "bool", name: "systemic", label: "Serious systemic disease or severe vasospasm", points: 1,
      description: "Hypertension, diabetes, severe arteriosclerosis, chronic pulmonary disease, or severe vasospasm on arteriography: place in the next less favourable grade." },
  ],
  finalize: (s) => Math.min(s, 5),
  scoreLabel: "Hunt and Hess grade", stratumLabel: "Grade",
  strata: [1, 2, 3, 4, 5].map((g) => ({ min: g, max: g, label: ["I", "II", "III", "IV", "V"][g - 1] })),
  limitations: ["The 1968 grading predates modern aneurysm treatment; its surgical-risk figures do not apply to current practice.",
    "Observers disagree on the middle grades; the WFNS grade uses the GCS instead."],
});

// ---------------- WFNS grade ----------------
export const wfns: CalculatorSpec = {
  id: "wfns", version: "1.0.0", name: "WFNS grade (subarachnoid haemorrhage)", category: "stroke",
  summary: "World Federation of Neurological Surgeons grade I-V of subarachnoid haemorrhage from the GCS and a major focal deficit.",
  inputs: [
    { name: "gcs", label: "GCS", type: "number", min: 3, max: 15, description: "Glasgow Coma Scale total." },
    { name: "motorDeficit", label: "Major focal deficit", type: "boolean", description: "Aphasia, hemiparesis or hemiplegia." },
  ],
  citations: ["wfns-1988"], knowledgeBase: [],
  pointsTable: [
    { item: "GCS 15", choice: "No focal deficit", points: 1, citation: "wfns-1988" },
    { item: "GCS 13-14", choice: "No focal deficit", points: 2, citation: "wfns-1988" },
    { item: "GCS 13-14", choice: "Focal deficit", points: 3, citation: "wfns-1988" },
    { item: "GCS 7-12", choice: "With or without deficit", points: 4, citation: "wfns-1988" },
    { item: "GCS 3-6", choice: "With or without deficit", points: 5, citation: "wfns-1988" },
  ],
  sourceCheck: { citation: "wfns-1988", locator: "Committee report, grading table", check: "secondary", note: "Grades were checked against published reproductions of the 1988 report." },
  limitations: ["The report does not grade GCS 15 with a focal deficit; this calculator says so rather than guessing.",
    "Grade by the GCS after resuscitation; hydrocephalus and seizures can lower the GCS reversibly."],
  review: U,
  compute(i: { gcs: number; motorDeficit: boolean }) {
    const warnings: Warning[] = [{ severity: "info", code: "source-not-full-text", message: "The points were checked against a published reproduction of the original, not the original itself." }];
    const g = i.gcs;
    const grade = g === 15 ? (i.motorDeficit ? null : 1) : g >= 13 ? (i.motorDeficit ? 3 : 2) : g >= 7 ? 4 : 5;
    const roman = grade === null ? null : ["I", "II", "III", "IV", "V"][grade - 1];
    if (grade === null) warnings.unshift({ severity: "caution", code: "wfns-undefined", message: "GCS 15 with a major focal deficit is not defined in the WFNS scale; no grade is given." });
    return buildResult(this, {
      score: { label: "WFNS grade", value: roman, ...(grade !== null ? { raw: grade } : {}), citations: ["wfns-1988"] },
    }, [grade === null ? "GCS 15 with a focal deficit has no WFNS grade." : `WFNS grade ${roman} (GCS ${g}${i.motorDeficit ? ", focal deficit" : ""}).`], warnings);
  },
};

// ---------------- Modified Fisher ----------------
export const modifiedFisher = makeScore({
  id: "modified-fisher", version: "1.0.0", name: "Modified Fisher scale (CT in subarachnoid haemorrhage)", category: "stroke",
  summary: "Grades subarachnoid blood thickness and ventricular blood on the first CT (0-4); higher grades carry more risk of symptomatic vasospasm.",
  citations: ["frontera-2006-mfisher"],
  source: { citation: "frontera-2006-mfisher", locator: "Abstract and scale definition", check: "abstract" },
  items: [{ kind: "choice", name: "grade", label: "CT appearance", description: "Thick means clot filling a cistern or fissure.", options: [
    { value: "0 No subarachnoid or intraventricular blood", points: 0 },
    { value: "1 Thin subarachnoid blood, no intraventricular blood", points: 1 },
    { value: "2 Thin subarachnoid blood with intraventricular blood", points: 2 },
    { value: "3 Thick subarachnoid blood, no intraventricular blood", points: 3 },
    { value: "4 Thick subarachnoid blood with intraventricular blood", points: 4 }] }],
  scoreLabel: "Modified Fisher grade", strata: [],
  extra: () => ({ interpretation: ["Frontera 2006: the risk of symptomatic vasospasm rises with each grade."] }),
  limitations: ["Intraventricular blood without subarachnoid blood is not described by the scale.",
    "Thin versus thick is judged by eye; observers disagree at the boundary."],
});

// ---------------- ABCD2 ----------------
export const abcd2 = makeScore({
  id: "abcd2", version: "1.0.0", name: "ABCD² score (stroke risk after TIA)", category: "stroke",
  summary: "Estimates early stroke risk after a transient ischaemic attack (0-7) with the 2-day risk in the validation cohorts.",
  citations: ["johnston-2007-abcd2"],
  source: { citation: "johnston-2007-abcd2", locator: "Abstract", check: "abstract" },
  items: [
    { kind: "bool", name: "age60", label: "Age 60 or older", points: 1, description: "Age ≥60 years." },
    { kind: "bool", name: "bp", label: "BP 140/90 or higher", points: 1, description: "First blood pressure after the TIA ≥140 systolic or ≥90 diastolic." },
    { kind: "choice", name: "clinical", label: "Clinical features", description: "Most severe feature of the TIA.", options: [
      { value: "2 Unilateral weakness", points: 2 }, { value: "1 Speech disturbance without weakness", points: 1 }, { value: "0 Other symptoms", points: 0 }] },
    { kind: "choice", name: "duration", label: "Duration", description: "Duration of symptoms.", options: [
      { value: "2 60 minutes or longer", points: 2 }, { value: "1 10 to 59 minutes", points: 1 }, { value: "0 Under 10 minutes", points: 0 }] },
    { kind: "bool", name: "diabetes", label: "Diabetes", points: 1, description: "Known diabetes." },
  ],
  scoreLabel: "ABCD² score", stratumLabel: "2-day stroke risk (Johnston 2007)",
  strata: [
    { min: 0, max: 3, label: "Low: 1.0%" }, { min: 4, max: 5, label: "Moderate: 4.1%" }, { min: 6, max: 7, label: "High: 8.1%" }],
  limitations: ["The score misses some high-risk patients (e.g. atrial fibrillation, carotid stenosis); current guidelines favour urgent assessment of every TIA rather than triage by score alone."],
});

// ---------------- Modified Rankin Scale ----------------
export const mrs = makeScore({
  id: "mrs", version: "1.0.0", name: "Modified Rankin Scale (mRS)", category: "stroke",
  summary: "Grades disability or dependence after stroke from 0 (no symptoms) to 6 (dead).",
  citations: ["van-swieten-1988-mrs", "broderick-2017-mrs"],
  source: { citation: "broderick-2017-mrs", locator: "Table 1", check: "read" },
  items: [{ kind: "choice", name: "grade", label: "Grade", description: "The description that fits best.", options: [
    { value: "0 No symptoms at all", points: 0 },
    { value: "1 No significant disability despite symptoms; able to carry out all usual duties and activities", points: 1 },
    { value: "2 Slight disability; unable to carry out all previous activities, but able to look after own affairs without assistance", points: 2 },
    { value: "3 Moderate disability; requiring some help, but able to walk without assistance", points: 3 },
    { value: "4 Moderately severe disability; unable to walk without assistance and unable to attend to own bodily needs without assistance", points: 4 },
    { value: "5 Severe disability; bedridden, incontinent and requiring constant nursing care and attention", points: 5 },
    { value: "6 Dead", points: 6 }] }],
  scoreLabel: "mRS", strata: [],
  limitations: ["Grading by unstructured interview varies between observers; structured interviews improve agreement."],
});

// ---------------- Canadian CT Head Rule ----------------
export const cchr: CalculatorSpec = {
  id: "canadian-ct-head", version: "1.0.0", name: "Canadian CT Head Rule (minor head injury)", category: "neurology",
  summary: "Says whether CT is needed after minor head injury in adults with GCS 13-15, by the high-risk and medium-risk factors of Stiell 2001.",
  inputs: [
    { name: "eligible", label: "Minor head injury, GCS 13-15", type: "boolean", description: "Witnessed loss of consciousness, definite amnesia or witnessed disorientation, GCS 13-15, injury within 24 hours." },
    { name: "excluded", label: "Any exclusion", type: "boolean", description: "Age under 16, anticoagulant or bleeding disorder, seizure after injury, obvious open skull fracture, focal deficit, unstable vital signs, pregnancy, or return visit for the same injury." },
    { name: "age", label: "Age", type: "number", unit: "years", min: 0, max: 120, description: "Age in years." },
    { name: "gcs2h", label: "GCS 2 hours after injury", type: "number", min: 3, max: 15, description: "GCS at 2 hours after the injury." },
    { name: "skullFracture", label: "Suspected open or depressed skull fracture", type: "boolean", description: "Suspected open or depressed skull fracture." },
    { name: "basalSigns", label: "Signs of basal skull fracture", type: "boolean", description: "Haemotympanum, raccoon eyes, CSF otorrhoea or rhinorrhoea, Battle's sign." },
    { name: "vomiting", label: "Vomiting 2 or more times", type: "boolean", description: "Two or more episodes of vomiting." },
    { name: "amnesia", label: "Amnesia before impact over 30 minutes", type: "boolean", description: "Retrograde amnesia of more than 30 minutes." },
    { name: "dangerousMechanism", label: "Dangerous mechanism", type: "boolean", description: "Pedestrian struck by a vehicle, occupant ejected from a vehicle, or fall from more than 3 feet or 5 stairs." },
  ],
  citations: ["stiell-2001-cchr", "stiell-2010-cchr"], knowledgeBase: [],
  pointsTable: [
    { item: "High risk", choice: "GCS below 15 at 2 hours after injury", points: 1, citation: "stiell-2010-cchr" },
    { item: "High risk", choice: "Suspected open or depressed skull fracture", points: 1, citation: "stiell-2010-cchr" },
    { item: "High risk", choice: "Any sign of basal skull fracture", points: 1, citation: "stiell-2010-cchr" },
    { item: "High risk", choice: "Vomiting 2 or more episodes", points: 1, citation: "stiell-2010-cchr" },
    { item: "High risk", choice: "Age 65 or older", points: 1, citation: "stiell-2010-cchr" },
    { item: "Medium risk", choice: "Amnesia before impact over 30 minutes", points: 1, citation: "stiell-2010-cchr" },
    { item: "Medium risk", choice: "Dangerous mechanism", points: 1, citation: "stiell-2010-cchr" },
  ],
  sourceCheck: { citation: "stiell-2010-cchr", locator: "Appendix 1 (the rule as printed for the implementation trial)", check: "secondary",
    note: "The 2001 abstract and the rule figure differ on 'more than' versus 'at least' for vomiting and age; this calculator uses the figure (≥2 episodes, ≥65 years)." },
  limitations: ["Applies only to adults with minor head injury as defined by the rule; it does not apply to anyone in the exclusion list.",
    "A negative rule supports, but does not replace, clinical judgement and observation."],
  review: U,
  compute(i: { eligible: boolean; excluded: boolean; age: number; gcs2h: number; skullFracture: boolean; basalSigns: boolean; vomiting: boolean; amnesia: boolean; dangerousMechanism: boolean }) {
    const c = ["stiell-2010-cchr"];
    const warnings: Warning[] = [{ severity: "info", code: "source-not-full-text", message: "The points were checked against a published reproduction of the original, not the original itself." }];
    if (!i.eligible || i.excluded || i.age < 16) {
      warnings.unshift({ severity: "caution", code: "cchr-not-applicable", message: "The rule does not apply to this patient (not a minor head injury as defined, an exclusion, or age under 16). Use clinical judgement and local guidance." });
      return buildResult(this, { decision: { label: "Rule result", value: "Rule does not apply", citations: c } },
        ["The Canadian CT Head Rule does not apply; it says nothing about whether CT is needed."], warnings);
    }
    const high = [i.gcs2h < 15 && "GCS below 15 at 2 hours", i.skullFracture && "suspected open or depressed skull fracture",
      i.basalSigns && "signs of basal skull fracture", i.vomiting && "vomiting 2 or more times", i.age >= 65 && "age 65 or older"].filter(Boolean) as string[];
    const medium = [i.amnesia && "amnesia before impact over 30 minutes", i.dangerousMechanism && "dangerous mechanism"].filter(Boolean) as string[];
    if (i.age === 65 || i.age === 64) warnings.unshift({ severity: "info", code: "cchr-age-boundary", message: "Age is at the 65-year boundary; the 2001 abstract wrote '>65' and the rule figure '≥65'." });
    const decision = high.length ? "CT recommended: high risk for neurosurgical intervention" : medium.length ? "CT recommended: medium risk for brain injury on CT" : "CT not required by the rule";
    return buildResult(this, {
      decision: { label: "Rule result", value: decision, citations: c },
      highRisk: { label: "High-risk factors", value: high.join(", ") || "none", citations: c },
      mediumRisk: { label: "Medium-risk factors", value: medium.join(", ") || "none", citations: c },
    }, [`${decision}.`, high.length || medium.length ? "Any one factor makes CT necessary under the rule." : "No high-risk or medium-risk factor is present."], warnings);
  },
};

export const NEURO_SCORES: CalculatorSpec[] = [gcs, four, nihss, ichScore, huntHess, wfns, modifiedFisher, abcd2, mrs, cchr];
