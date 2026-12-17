/**
 * Teaching strips. Each case is a parameter set for the generator plus teaching points written for this
 * project from the guideline definitions in the knowledge base (numbers are read from K, never typed here).
 * A test generates every case and checks that the reader names the rhythm the case says it shows.
 */
import { K } from "../constants.js";
import type { EcgParams, Rhythm } from "./generator.js";

export interface EcgCase {
  id: string;
  title: string;
  level: "basic" | "intermediate" | "advanced";
  params: EcgParams;
  /** What the strip shows, as the reader should name it. */
  answer: Rhythm;
  /** For QTc teaching: the sex the long-QT limit is read for. */
  sex?: "female" | "male";
  question: string;
  points: string[];
}

const k = K.ecg;
/** QT that gives the wanted Framingham QTc at this rate (QTc = QT + 0.154 × (1 − RR), in seconds). */
export const qtForQtc = (qtcMs: number, rateBpm: number) =>
  Math.round(qtcMs - K.qtc.framinghamCoef.value * 1000 * (1 - 60 / rateBpm));

const base = { prMs: 160, qrsMs: 90, axisDeg: 60, seed: 7 } as const;

export const ECG_CASES: EcgCase[] = [
  {
    id: "normal-sinus", title: "Normal sinus rhythm", level: "basic", answer: "sinus",
    params: { ...base, rhythm: "sinus", rate: 72, qtMs: qtForQtc(400, 72) },
    question: "Name the rhythm and give the rate.",
    points: [
      "Every QRS has one P wave before it, at the same PR interval.",
      `Rate between ${k.sinusBradyBelowBpm.value} and ${k.sinusTachyAboveBpm.value} bpm: count the large squares between two R waves and divide 300 by that number.`,
      "P waves are upright in I and II: the impulse starts high in the right atrium.",
    ],
  },
  {
    id: "sinus-brady", title: "Sinus bradycardia", level: "basic", answer: "sinus",
    params: { ...base, rhythm: "sinus", rate: 44, qtMs: qtForQtc(410, 44) },
    question: "What is the rhythm, and is the rate slow by the guideline definition?",
    points: [
      `The 2018 ACC/AHA/HRS bradycardia guideline defines sinus bradycardia as a sinus rate below ${k.sinusBradyBelowBpm.value} bpm. Many textbooks still use 60.`,
      "Each P is followed by a QRS at a constant PR: conduction is normal, only the sinus node is slow.",
    ],
  },
  {
    id: "sinus-tachy", title: "Sinus tachycardia", level: "basic", answer: "sinus",
    params: { ...base, rhythm: "sinus", rate: 125, prMs: 140, qrsMs: 80, qtMs: qtForQtc(420, 125) },
    question: "Name the rhythm.",
    points: [
      `Sinus tachycardia is a sinus rate above ${k.sinusTachyAboveBpm.value} bpm (2015 ACC/AHA/HRS SVT guideline).`,
      "P waves are still visible before each QRS; at faster rates look for them on the end of the preceding T wave.",
    ],
  },
  {
    id: "first-degree", title: "First-degree AV block", level: "basic", answer: "sinus",
    params: { ...base, rhythm: "sinus", rate: 68, prMs: 280, qtMs: qtForQtc(410, 68) },
    question: "Measure the PR interval. What does it show?",
    points: [
      `First-degree AV block: every P conducts, with a PR interval above ${k.firstDegreePrAboveMs.value} ms (one large square is 200 ms at ${k.paperSpeedMmPerS.value} mm/s).`,
      "No beats are dropped, so the rhythm itself is sinus.",
    ],
  },
  {
    id: "mobitz-1", title: "Second-degree AV block, Mobitz I (Wenckebach)", level: "intermediate", answer: "mobitz1",
    params: { ...base, rhythm: "mobitz1", rate: 60, atrialRate: 84, conduction: 4, qtMs: qtForQtc(410, 63) },
    question: "Follow the PR interval from beat to beat. What happens before the pause?",
    points: [
      "The PR lengthens with each beat until a P wave is not followed by a QRS (inconstant PR intervals, in the 2018 guideline's words).",
      "The first PR after the pause is the shortest. The beats come in groups (here 4 P waves to 3 QRS complexes).",
      "The biggest step in PR is usually the second beat of a group, so the RR intervals shorten through the group.",
    ],
  },
  {
    id: "mobitz-2", title: "Second-degree AV block, Mobitz II", level: "intermediate", answer: "mobitz2",
    params: { ...base, rhythm: "mobitz2", rate: 60, atrialRate: 78, conduction: 4, prMs: 180, qrsMs: 130, qtMs: qtForQtc(420, 59) },
    question: "Is the PR constant before and after the dropped beat?",
    points: [
      "The PR is the same before and after the P wave that fails to conduct (constant PR intervals, excluding 2:1 block).",
      `The QRS here is wide (${k.qrsCompleteBbbMs.value} ms or more), which fits block below the AV node.`,
    ],
  },
  {
    id: "av-2to1", title: "2:1 AV block", level: "intermediate", answer: "av-2to1",
    params: { ...base, rhythm: "av-2to1", rate: 42, atrialRate: 84, prMs: 180, qtMs: qtForQtc(420, 42) },
    question: "Count P waves and QRS complexes. Can you tell Mobitz I from Mobitz II here?",
    points: [
      "Every other P wave conducts; the non-conducted P often sits on the T wave.",
      "With only one conducted beat in a row there is no second PR to compare, so a 2:1 strip alone cannot show type I or type II. The 2018 guideline keeps 2:1 block as its own category.",
    ],
  },
  {
    id: "chb", title: "Third-degree (complete) AV block", level: "intermediate", answer: "chb",
    params: { ...base, rhythm: "chb", rate: 36, atrialRate: 88, qrsMs: 140, axisDeg: -70, qtMs: qtForQtc(430, 36) },
    question: "Do the P waves have any fixed relation to the QRS complexes?",
    points: [
      "P waves march through at their own regular rate; QRS complexes come at a slower, regular escape rate. PR intervals vary at random: no evidence of AV conduction.",
      "A wide, slow escape (here about 36 per minute) points to a ventricular escape rhythm.",
    ],
  },
  {
    id: "af", title: "Atrial fibrillation with a fast ventricular response", level: "basic", answer: "af",
    params: { ...base, rhythm: "af", rate: 125, qtMs: 300, seed: 11 },
    question: "Is the rhythm regular? Are there P waves?",
    points: [
      "The 2023 ACC/AHA/ACCP/HRS guideline lists three ECG features: irregular RR intervals, no distinct P waves, and irregular atrial activity (fibrillatory waves).",
      "Count the rate over a full 6 or 10 seconds: beat-to-beat rates mislead when RR varies.",
    ],
  },
  {
    id: "flutter-2to1", title: "Atrial flutter with 2:1 conduction", level: "intermediate", answer: "flutter",
    params: { ...base, rhythm: "flutter", rate: 150, atrialRate: k.flutterTypicalAtrialBpm.value, conduction: 2, qtMs: qtForQtc(420, 150) },
    question: "A regular narrow-complex tachycardia at about 150. What should you look for in II, III and aVF?",
    points: [
      `Typical flutter waves run at about ${k.flutterTypicalAtrialBpm.value} per minute and are negative sawtooth waves in II, III and aVF (2015 SVT guideline).`,
      "With 2:1 conduction the ventricular rate sits near 150, and every other flutter wave hides in the QRS or T wave.",
    ],
  },
  {
    id: "flutter-4to1", title: "Atrial flutter with 4:1 conduction", level: "basic", answer: "flutter",
    params: { ...base, rhythm: "flutter", rate: 75, atrialRate: k.flutterTypicalAtrialBpm.value, conduction: 4, qtMs: qtForQtc(410, 75) },
    question: "What is the baseline between the QRS complexes?",
    points: ["With 4:1 conduction the sawtooth baseline is easy to see between beats. Count flutter waves per QRS to name the conduction ratio."],
  },
  {
    id: "vt", title: "Monomorphic ventricular tachycardia", level: "advanced", answer: "vt",
    params: { ...base, rhythm: "vt", rate: 180, atrialRate: 70, qrsMs: 160, axisDeg: -110, qtMs: 280 },
    question: "A wide-complex tachycardia. Which features point to a ventricular origin?",
    points: [
      `VT is ${k.vtMinBeats.value} or more consecutive ventricular complexes at more than ${k.vtRateAboveBpm.value} bpm; sustained means more than ${k.sustainedVtS.value} s or needing termination sooner (2017 AHA/ACC/HRS).`,
      "AV dissociation (P waves at their own slower rate, unrelated to the QRS) shows the rhythm is ventricular.",
      "An axis between −90° and ±180° (the 'northwest' axis) also favours VT.",
      "Treat any wide-complex tachycardia as VT until proved otherwise; a simulator strip is not a basis for treatment.",
    ],
  },
  {
    id: "bigeminy", title: "Ventricular bigeminy", level: "intermediate", answer: "bigeminy",
    params: { ...base, rhythm: "bigeminy", rate: 72, qtMs: qtForQtc(410, 72) },
    question: "What is the pattern of the wide beats?",
    points: [
      "Every sinus beat is followed by a premature wide beat with no P wave before it and a T wave pointing the other way.",
      "The pause after each premature beat is compensatory: two sinus cycles from one sinus beat to the next.",
    ],
  },
  {
    id: "long-qt", title: "Long QT interval", level: "intermediate", answer: "sinus", sex: "female",
    params: { ...base, rhythm: "sinus", rate: 60, qtMs: 520 },
    question: "This woman is on several new medicines. Measure the QT and correct it for rate.",
    points: [
      `AHA/ACCF/HRS Part IV: a rate-corrected QT of ${k.qtcLongWomenMs.value} ms or more in women, or ${k.qtcLongMenMs.value} ms or more in men, is prolonged; ${k.qtcShortMs.value} ms or less is short.`,
      "Part IV recommends a linear rate correction (such as the Framingham formula) over Bazett's, which it says may produce false QT prolongation.",
      "Measure in the lead with the longest QT, from QRS onset to the end of the T wave.",
    ],
  },
  {
    id: "left-axis", title: "Marked left axis deviation", level: "intermediate", answer: "sinus",
    params: { ...base, rhythm: "sinus", rate: 70, axisDeg: -60, qrsMs: 100, qtMs: qtForQtc(410, 70) },
    question: "Work out the axis from leads I and II.",
    points: [
      "Lead I positive and lead II negative puts the axis beyond −30°: left axis deviation.",
      `Part III: −30° to −${K.qrsAxis.marked.value}° is moderate and −${K.qrsAxis.marked.value}° to −90° is marked left axis deviation; left anterior fascicular block is one cause, but its other criteria (qR in aVL, QRS under 120 ms) must be met too.`,
    ],
  },
  {
    id: "right-axis", title: "Right axis deviation", level: "basic", answer: "sinus",
    params: { ...base, rhythm: "sinus", rate: 70, axisDeg: 115, qtMs: qtForQtc(410, 70) },
    question: "Lead I is negative and aVF positive. Name the axis.",
    points: [`Part III: +90° to +${K.qrsAxis.moderateRight.value}° is moderate right axis deviation in adults; beyond that is marked.`],
  },
];

export function getEcgCase(id: string): EcgCase {
  const c = ECG_CASES.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown ECG case: ${id}`);
  return c;
}
