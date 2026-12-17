/**
 * Neurology practice cases. Each patient is fictional and written for teaching. The design keeps every
 * answer machine-checked:
 *  - every input given to a calculator is backed by a phrase that appears word for word in the case text
 *    (or by another calculator's output, such as the GCS feeding the ICH score), so a test can prove the
 *    case says what is scored;
 *  - every answer is computed by the cited calculators at run time, never typed by hand, so a case cannot
 *    drift from the calculators' pinned sources;
 *  - teaching text after each step is the calculator's own interpretation, warnings and sources.
 */
import { run } from "../../../core/validate.js";
import type { CalculatorSpec, Result } from "../../../core/types.js";

/** Where a calculator input comes from: a phrase in the case text, or another calculator's output. */
export type Evidence = string | { from: string; output: string };

export type CaseStep =
  /** Choose the right option for one calculator input (an enum option, or yes/no for a true/false input). */
  | { kind: "pick"; calc: string; field: string; question: string }
  /** Give one numeric output of a calculator. tolerance is in the output's own units. */
  | { kind: "number"; calc: string; output: string; question: string; unit?: string; tolerance?: number }
  /** Show one text output of a calculator after the learner has thought about it; not marked. */
  | { kind: "reveal"; calc: string; output: string; question: string };

export interface NeuroCase {
  id: string;
  title: string;
  level: "basic" | "intermediate" | "advanced";
  /** The case as the learner reads it, one paragraph per entry. */
  stem: string[];
  /** One input set per calculator used, keyed by calculator id, in the order they are first used. */
  inputs: Record<string, Record<string, unknown>>;
  /** For every input field above, what in the case justifies it. */
  evidence: Record<string, Record<string, Evidence>>;
  steps: CaseStep[];
}

export const NEURO_CASES: NeuroCase[] = [
  {
    id: "stroke-tnk", title: "Acute ischaemic stroke: NIHSS and tenecteplase dose", level: "intermediate",
    stem: [
      "A 68-year-old woman was last known well 2 hours ago, when her husband heard her speech become muddled at breakfast. She weighs 82 kg.",
      "On examination she is alert. Asked the month and her age, she gives her age correctly but not the month. She opens and closes her eyes and makes a fist with her left hand on command.",
      "Her eyes rest to the left but she can look past the midline to the right. Confrontation shows a complete right homonymous hemianopia. There is a flattened right nasolabial fold with asymmetry on smiling.",
      "Her left arm holds for 10 seconds with no drift. Her right arm falls to the bed before 10 seconds but shows some effort against gravity. Her left leg holds for 5 seconds with no drift. Her right leg drifts before 5 seconds but does not hit the bed. There is no ataxia out of proportion to weakness.",
      "Pinprick is mildly reduced on the right arm and face. She has mild-to-moderate aphasia: she names some objects and makes paraphasic errors. Her speech is mildly slurred but understood. There is no extinction or inattention.",
    ],
    inputs: {
      nihss: {
        loc: "0 Alert", locQuestions: "1 Answers one question correctly", locCommands: "0 Performs both tasks correctly", gaze: "1 Partial gaze palsy",
        visual: "2 Complete hemianopia", facial: "1 Minor paralysis", leftArm: "0 No drift", rightArm: "2 Some effort against gravity",
        leftLeg: "0 No drift", rightLeg: "1 Drift", ataxia: "0 Absent", sensory: "1 Mild-to-moderate sensory loss",
        language: "1 Mild-to-moderate aphasia", dysarthria: "1 Mild-to-moderate dysarthria", extinction: "0 No abnormality",
      },
      "tenecteplase-stroke": { weightKg: 82 },
    },
    evidence: {
      nihss: {
        loc: "she is alert", locQuestions: "she gives her age correctly but not the month", locCommands: "She opens and closes her eyes and makes a fist with her left hand on command",
        gaze: "Her eyes rest to the left but she can look past the midline", visual: "a complete right homonymous hemianopia", facial: "a flattened right nasolabial fold with asymmetry on smiling",
        leftArm: "Her left arm holds for 10 seconds with no drift", rightArm: "Her right arm falls to the bed before 10 seconds but shows some effort against gravity",
        leftLeg: "Her left leg holds for 5 seconds with no drift", rightLeg: "Her right leg drifts before 5 seconds but does not hit the bed", ataxia: "no ataxia out of proportion to weakness",
        sensory: "Pinprick is mildly reduced on the right arm and face", language: "mild-to-moderate aphasia", dysarthria: "Her speech is mildly slurred but understood", extinction: "no extinction or inattention",
      },
      "tenecteplase-stroke": { weightKg: "She weighs 82 kg" },
    },
    steps: [
      { kind: "pick", calc: "nihss", field: "gaze", question: "Score NIHSS item 2, best gaze." },
      { kind: "pick", calc: "nihss", field: "facial", question: "Score NIHSS item 4, facial palsy." },
      { kind: "pick", calc: "nihss", field: "rightArm", question: "Score NIHSS item 5b, right arm." },
      { kind: "number", calc: "nihss", output: "score", question: "What is her total NIHSS?" },
      { kind: "number", calc: "tenecteplase-stroke", output: "doseMg", unit: "mg", question: "If tenecteplase is given, what dose does the label's weight-band table give?" },
      { kind: "number", calc: "tenecteplase-stroke", output: "volumeMl", unit: "mL", question: "What volume of the 5 mg/mL solution is that?" },
    ],
  },
  {
    id: "ich", title: "Intracerebral haemorrhage: GCS and ICH score", level: "intermediate",
    stem: [
      "An 82-year-old man is found on the floor at home with left-sided weakness.",
      "He opens his eyes only to pressure on the fingernail bed. He says words that make no sentence. He localises to pressure with his right hand. Both pupils are equal and react to light.",
      "CT shows a 35 mL haematoma in the right basal ganglia, above the tentorium, with blood extending into the ventricles.",
    ],
    inputs: {
      gcs: { eye: "2 To pressure", verbal: "3 Words", motor: "5 Localising", pupils: "0 Both pupils react to light" },
      "ich-score": { gcs: 10, age80: true, infratentorial: false, volume30: true, ivh: true },
    },
    evidence: {
      gcs: { eye: "He opens his eyes only to pressure", verbal: "He says words that make no sentence", motor: "He localises to pressure", pupils: "Both pupils are equal and react to light" },
      "ich-score": { gcs: { from: "gcs", output: "score" }, age80: "An 82-year-old man", infratentorial: "above the tentorium", volume30: "a 35 mL haematoma", ivh: "blood extending into the ventricles" },
    },
    steps: [
      { kind: "pick", calc: "gcs", field: "verbal", question: "Score his verbal response." },
      { kind: "number", calc: "gcs", output: "score", question: "What is his GCS?" },
      { kind: "number", calc: "ich-score", output: "score", question: "What is his ICH score?" },
      { kind: "reveal", calc: "ich-score", output: "stratum", question: "What 30-day mortality did the original cohort show for this score?" },
    ],
  },
  {
    id: "sah", title: "Subarachnoid haemorrhage: Hunt and Hess, WFNS and modified Fisher", level: "intermediate",
    stem: [
      "A 52-year-old woman had a sudden, severe headache while lifting a box, then vomited. She has no known serious systemic disease.",
      "She is drowsy and confused. She opens her eyes when spoken to, answers in confused sentences and obeys commands. She has a mild right pronator drift but no major focal motor deficit.",
      "CT shows thick blood filling the basal cisterns, with blood in both lateral ventricles.",
    ],
    inputs: {
      gcs: { eye: "3 To sound", verbal: "4 Confused", motor: "6 Obeys commands" },
      "hunt-hess": { grade: "3 Drowsiness, confusion, or mild focal deficit", systemic: false },
      wfns: { gcs: 13, motorDeficit: false },
      "modified-fisher": { grade: "4 Thick subarachnoid blood with intraventricular blood" },
    },
    evidence: {
      gcs: { eye: "She opens her eyes when spoken to", verbal: "answers in confused sentences", motor: "obeys commands" },
      "hunt-hess": { grade: "She is drowsy and confused", systemic: "She has no known serious systemic disease" },
      wfns: { gcs: { from: "gcs", output: "score" }, motorDeficit: "no major focal motor deficit" },
      "modified-fisher": { grade: "thick blood filling the basal cisterns, with blood in both lateral ventricles" },
    },
    steps: [
      { kind: "number", calc: "gcs", output: "score", question: "What is her GCS?" },
      { kind: "pick", calc: "hunt-hess", field: "grade", question: "Choose the Hunt and Hess clinical grade." },
      { kind: "number", calc: "wfns", output: "score", question: "What is her WFNS grade (as a number)?" },
      { kind: "pick", calc: "modified-fisher", field: "grade", question: "Grade the CT on the modified Fisher scale." },
    ],
  },
  {
    id: "tia", title: "Transient ischaemic attack: ABCD²", level: "basic",
    stem: [
      "A 66-year-old man had 40 minutes of weakness of his left arm and hand that has now fully resolved. His speech was normal throughout.",
      "His blood pressure in clinic is 152/88 mmHg. He has type 2 diabetes treated with metformin.",
    ],
    inputs: { abcd2: { age60: true, bp: true, clinical: "2 Unilateral weakness", duration: "1 10 to 59 minutes", diabetes: true } },
    evidence: { abcd2: { age60: "A 66-year-old man", bp: "152/88 mmHg", clinical: "weakness of his left arm and hand", duration: "40 minutes", diabetes: "He has type 2 diabetes" } },
    steps: [
      { kind: "pick", calc: "abcd2", field: "duration", question: "Which duration band applies?" },
      { kind: "number", calc: "abcd2", output: "score", question: "What is his ABCD² score?" },
      { kind: "reveal", calc: "abcd2", output: "stratum", question: "What 2-day stroke risk does the derivation give for this score?" },
    ],
  },
  {
    id: "head-injury", title: "Minor head injury: Canadian CT Head Rule", level: "intermediate",
    stem: [
      "A 34-year-old pedestrian was struck by a car at low speed 2 hours ago. Witnesses saw a brief loss of consciousness. He remembers the minutes before the impact.",
      "His GCS is 15 two hours after the injury. He has vomited once. There is a scalp bruise but no suspected open or depressed skull fracture and no signs of basal skull fracture.",
      "He takes no anticoagulant, has had no seizure, has normal vital signs and no focal neurological deficit.",
    ],
    inputs: {
      "canadian-ct-head": { eligible: true, excluded: false, age: 34, gcs2h: 15, skullFracture: false, basalSigns: false, vomiting: false, amnesia: false, dangerousMechanism: true },
    },
    evidence: {
      "canadian-ct-head": {
        eligible: "Witnesses saw a brief loss of consciousness", excluded: "He takes no anticoagulant, has had no seizure, has normal vital signs and no focal neurological deficit",
        age: "A 34-year-old", gcs2h: "His GCS is 15 two hours after the injury", skullFracture: "no suspected open or depressed skull fracture", basalSigns: "no signs of basal skull fracture",
        vomiting: "He has vomited once", amnesia: "He remembers the minutes before the impact", dangerousMechanism: "pedestrian was struck by a car",
      },
    },
    steps: [
      { kind: "pick", calc: "canadian-ct-head", field: "vomiting", question: "Does his vomiting count as a high-risk factor under the rule?" },
      { kind: "pick", calc: "canadian-ct-head", field: "dangerousMechanism", question: "Is this a dangerous mechanism under the rule?" },
      { kind: "reveal", calc: "canadian-ct-head", output: "decision", question: "Does the rule call for a CT?" },
    ],
  },
  {
    id: "status-epilepticus", title: "Convulsive status epilepticus: first and second line doses", level: "basic",
    stem: [
      "A 25-year-old man weighing 60 kg has been convulsing for 7 minutes. He has no known heart disease. Paramedics have no intravenous access yet.",
      "After the first dose the seizure stops briefly, then restarts. At 25 minutes he is still seizing despite a benzodiazepine, and intravenous access is now in place.",
    ],
    inputs: { "status-epilepticus": { weightKg: 60, ageYears: 25, cardiacDisease: false } },
    evidence: { "status-epilepticus": { weightKg: "weighing 60 kg", ageYears: "A 25-year-old man", cardiacDisease: "He has no known heart disease" } },
    steps: [
      { kind: "number", calc: "status-epilepticus", output: "midazolamIm", unit: "mg", question: "With no IV access, what intramuscular midazolam dose does the guideline give?" },
      { kind: "number", calc: "status-epilepticus", output: "levetiracetam", unit: "mg", question: "At 25 minutes, if levetiracetam is the second-line drug, what dose?" },
      { kind: "number", calc: "status-epilepticus", output: "fosphenytoin", unit: "mg PE", question: "If fosphenytoin is chosen instead, what dose?" },
    ],
  },
  {
    id: "gbs", title: "Guillain-Barré syndrome: EGRIS and mEGOS", level: "advanced",
    stem: [
      "A 58-year-old man had diarrhoea two weeks ago. Leg weakness began 4 days before admission and has spread to his arms.",
      "At admission he has weakness of both sides of his face. His MRC sum score at admission is 32.",
    ],
    inputs: {
      egris: { daysOnsetToAdmission: 4, facialBulbar: true, mrcSum: 32 },
      megos: { timepoint: "at hospital admission", ageYears: 58, diarrhoea: true, mrcSum: 32 },
    },
    evidence: {
      egris: { daysOnsetToAdmission: "began 4 days before admission", facialBulbar: "weakness of both sides of his face", mrcSum: "His MRC sum score at admission is 32" },
      megos: { timepoint: "His MRC sum score at admission is 32", ageYears: "A 58-year-old man", diarrhoea: "had diarrhoea two weeks ago", mrcSum: "His MRC sum score at admission is 32" },
    },
    steps: [
      { kind: "number", calc: "egris", output: "score", question: "What is his EGRIS?" },
      { kind: "reveal", calc: "egris", output: "stratum", question: "What risk of needing ventilation within a week does that carry?" },
      { kind: "number", calc: "megos", output: "score", question: "What is his admission mEGOS?" },
    ],
  },
  {
    id: "coma-tbi", title: "Coma after head injury: GCS, GCS-P, FOUR and mannitol", level: "advanced",
    stem: [
      "A 40-year-old man weighing 70 kg is brought in after a fall from a ladder. He is not intubated and breathes irregularly.",
      "He opens his eyes only to pressure. He groans but says no words. To pressure his arms extend. His right pupil is wide and does not react to light; the left reacts. Corneal reflexes are present.",
      "CT shows diffuse traumatic brain swelling. His serum sodium is 141 mmol/L.",
    ],
    inputs: {
      gcs: { eye: "2 To pressure", verbal: "2 Sounds", motor: "2 Extension", pupils: "1 One pupil unreactive" },
      "four-score": { eye: "1 Eyelids closed but open to pain", motor: "1 Extension response to pain", brainstem: "3 One pupil wide and fixed", respiration: "2 Not intubated, irregular breathing" },
      "icp-osmotherapy": { weightKg: 70, condition: "traumatic brain injury", serumSodium: 141 },
    },
    evidence: {
      gcs: { eye: "He opens his eyes only to pressure", verbal: "He groans but says no words", motor: "To pressure his arms extend", pupils: "His right pupil is wide and does not react to light; the left reacts" },
      "four-score": { eye: "He opens his eyes only to pressure", motor: "To pressure his arms extend", brainstem: "His right pupil is wide and does not react to light", respiration: "He is not intubated and breathes irregularly" },
      "icp-osmotherapy": { weightKg: "weighing 70 kg", condition: "diffuse traumatic brain swelling", serumSodium: "His serum sodium is 141 mmol/L" },
    },
    steps: [
      { kind: "number", calc: "gcs", output: "score", question: "What is his GCS?" },
      { kind: "number", calc: "gcs", output: "gcsP", question: "What is his GCS-Pupils score?" },
      { kind: "pick", calc: "four-score", field: "brainstem", question: "Score the FOUR brainstem item." },
      { kind: "number", calc: "four-score", output: "score", question: "What is his FOUR score?" },
      { kind: "number", calc: "icp-osmotherapy", output: "mannitolG", unit: "g", question: "If mannitol is used, what dose does the label's 0.25 g/kg give?" },
    ],
  },
  {
    id: "mrs", title: "Three months after stroke: modified Rankin Scale", level: "basic",
    stem: [
      "Three months after a stroke, a 71-year-old woman walks around her home and to the shops without help from another person or a frame.",
      "She needs her daughter's help with shopping, cooking and managing her money, and she can no longer live alone safely.",
    ],
    inputs: { mrs: { grade: "3 Moderate disability; requiring some help, but able to walk without assistance" } },
    evidence: { mrs: { grade: "walks around her home and to the shops without help from another person" } },
    steps: [{ kind: "pick", calc: "mrs", field: "grade", question: "Grade her on the modified Rankin Scale." }],
  },
];

export interface StepAnswer {
  /** What the learner should have answered: an option text, "Yes"/"No", a number, or a text output. */
  answer: string | number;
  /** The options to show for a pick step. */
  options?: string[];
  /** What in the case backs the answer (pick steps). */
  evidence?: string;
  /** The calculator's own interpretation lines for this case. */
  interpretation: string[];
  result: Result;
}

function specOf(calcs: readonly CalculatorSpec[], id: string): CalculatorSpec {
  const s = calcs.find((c) => c.id === id);
  if (!s) throw new Error(`Unknown calculator in case: ${id}`);
  return s;
}

/** Inputs for one calculator with derived fields (e.g. GCS from the GCS step) filled from other calculators. */
export function resolvedInput(calcs: readonly CalculatorSpec[], c: NeuroCase, calc: string): Record<string, unknown> {
  const input = { ...c.inputs[calc] };
  for (const [field, ev] of Object.entries(c.evidence[calc] ?? {})) {
    if (typeof ev === "string") continue;
    input[field] = run(specOf(calcs, ev.from), resolvedInput(calcs, c, ev.from)).outputs[ev.output].raw;
  }
  return input;
}

export function caseResult(calcs: readonly CalculatorSpec[], c: NeuroCase, calc: string): Result {
  return run(specOf(calcs, calc), resolvedInput(calcs, c, calc));
}

export function stepAnswer(calcs: readonly CalculatorSpec[], c: NeuroCase, step: CaseStep): StepAnswer {
  const result = caseResult(calcs, c, step.calc);
  const interpretation = result.interpretation;
  if (step.kind === "pick") {
    const f = specOf(calcs, step.calc).inputs.find((x) => x.name === step.field)!;
    const v = c.inputs[step.calc][step.field];
    const ev = c.evidence[step.calc][step.field];
    const evidence = typeof ev === "string" ? ev : undefined;
    if (f.type === "boolean") return { answer: v ? "Yes" : "No", options: ["Yes", "No"], evidence, interpretation, result };
    return { answer: String(v), options: [...(f.options ?? [])], evidence, interpretation, result };
  }
  const o = result.outputs[step.output];
  if (!o) throw new Error(`${c.id}: ${step.calc} has no output ${step.output}`);
  if (step.kind === "number") {
    const n = typeof o.value === "number" ? o.value : o.raw;
    if (typeof n !== "number") throw new Error(`${c.id}: ${step.calc}.${step.output} is not a number`);
    return { answer: n, interpretation, result };
  }
  return { answer: String(o.value), interpretation, result };
}

/** Marks a learner's answer. Numbers accept a comma decimal and the step's tolerance. */
export function checkStep(calcs: readonly CalculatorSpec[], c: NeuroCase, step: CaseStep, given: string): { correct: boolean; expected: string | number } {
  const { answer, result } = stepAnswer(calcs, c, step);
  if (step.kind === "number") {
    const g = given.trim();
    const n = Number(g.replace(",", "."));
    // A score shown in another form, such as WFNS grade "II", is accepted in that form too.
    const shown = result.outputs[step.output].value;
    const alt = typeof shown === "string" && shown !== String(answer) ? shown : undefined;
    const correct = (g !== "" && Number.isFinite(n) && Math.abs(n - (answer as number)) <= (step.tolerance ?? 0) + 1e-9) || (alt !== undefined && g.toUpperCase() === alt.toUpperCase());
    return { correct, expected: alt !== undefined ? `${answer} (${alt})` : answer };
  }
  if (step.kind === "reveal") return { correct: true, expected: answer };
  return { correct: given === answer, expected: answer };
}

/** Citation ids behind a case: the sources of every calculator it uses. */
export function caseCitations(calcs: readonly CalculatorSpec[], c: NeuroCase): string[] {
  const ids = new Set<string>();
  for (const calc of Object.keys(c.inputs)) for (const cit of caseResult(calcs, c, calc).citations) ids.add(cit.id);
  return [...ids];
}

/** Plain-text case for the AI connector. quiz withholds answers, evidence and teaching. */
export function renderCase(calcs: readonly CalculatorSpec[], c: NeuroCase, opts: { quiz?: boolean } = {}): string {
  const out: string[] = [`${c.title} (${c.level})`, "", ...c.stem, "", "Questions:"];
  c.steps.forEach((s, i) => {
    const a = stepAnswer(calcs, c, s);
    out.push(`${i + 1}. ${s.question}`);
    if (s.kind === "pick" && a.options && a.options.length <= 8) out.push(`   Options: ${a.options.join(" | ")}`);
    if (opts.quiz) return;
    const unit = s.kind === "number" ? (s.unit ?? a.result.outputs[s.output]?.unit ?? "") : "";
    out.push(`   Answer: ${a.answer}${unit ? " " + unit : ""}`);
    if (a.evidence) out.push(`   Because the case says: "${a.evidence}"`);
  });
  if (!opts.quiz) {
    const teach = new Set<string>();
    for (const calc of Object.keys(c.inputs)) for (const line of caseResult(calcs, c, calc).interpretation) teach.add(line);
    out.push("", "Teaching points (from the calculators):", ...[...teach].map((t) => `- ${t}`));
  }
  return out.join("\n");
}

export function getNeuroCase(id: string): NeuroCase {
  const c = NEURO_CASES.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown case: ${id}`);
  return c;
}
