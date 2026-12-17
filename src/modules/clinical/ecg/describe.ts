/**
 * Text description of a simulated strip, for the connector (an AI app cannot see the picture) and for
 * screen readers in the web app. Everything here is measured by the reader from the waveforms.
 */
import { CITATIONS } from "../citations.js";
import { generate, LIMB_LEADS, type EcgParams, type Lead } from "./generator.js";
import { readEcg, type Reading } from "./reader.js";
import type { EcgCase } from "./cases.js";

export const ECG_SOURCES = ["kligfield-2007-ecg-i", "surawicz-2009-ecg", "rautaharju-2009-ecg-iv", "kusumoto-2018-bradycardia", "page-2015-svt", "al-khatib-2017-va", "joglar-2023-af", "sagie-1992-framingham"] as const;

export const ECG_LIMITS = [
  "A teaching simulator: six limb leads only (no V1-V6), so bundle branch block type, infarction and hypertrophy patterns cannot be shown.",
  "Wave shapes and amplitudes are illustrative. Rhythm rules and limits come from the cited guidelines.",
  "The built-in reader measures from the simulator's own clean waveforms; it is not an ECG interpretation program for real tracings.",
];

const r0 = (x: number) => Math.round(x);

export function polarity(area: number, scale: number): "positive" | "negative" | "equiphasic" {
  if (Math.abs(area) < 0.15 * scale) return "equiphasic";
  return area > 0 ? "positive" : "negative";
}

export interface StripReport { reading: Reading; text: string; polarities: Record<Lead, string> }

export function describeStrip(params: EcgParams, opts: { c?: EcgCase; quiz?: boolean; sex?: "female" | "male" } = {}): StripReport {
  const tr = generate(params);
  const reading = readEcg(tr, opts.sex ?? opts.c?.sex);
  const beat = reading.beats[reading.beats.length >> 1];
  const scale = Math.max(...LIMB_LEADS.map((l) => Math.abs(beat.area[l])));
  const polarities = Object.fromEntries(LIMB_LEADS.map((l) => [l, polarity(beat.area[l], scale)])) as Record<Lead, string>;
  const lines: string[] = [];
  if (opts.c) lines.push(opts.quiz ? `ECG strip (case ${opts.c.id}). Question: ${opts.c.question}` : `ECG strip: ${opts.c.title}. Question: ${opts.c.question}`);
  lines.push(`Six limb leads, ${r0(tr.n / tr.fs)} s, measured from the waveform:`);
  lines.push(`- Ventricular rate ${r0(reading.ventricularRate)} bpm, RR ${reading.rrRegular ? "regular" : "irregular"}${reading.atrialRate ? `; atrial rate ${r0(reading.atrialRate)} per minute` : ""}.`);
  lines.push(`- Atrial activity: ${reading.atrialActivity}.`);
  lines.push(`- PR ${reading.prMs === null ? "not measurable (no consistently conducting P wave)" : `${r0(reading.prMs)} ms`}; PR by beat: ${reading.beats.map((b) => (b.prMs === null ? "–" : r0(b.prMs))).join(", ")}.`);
  lines.push(`- QRS ${r0(reading.qrsMs)} ms; QT ${reading.qtMs === null ? "not measurable" : `${r0(reading.qtMs)} ms`}${reading.qtcFraminghamMs !== null && reading.rhythm !== "af" ? `; QTc ${r0(reading.qtcFraminghamMs)} ms (Framingham), ${r0(reading.qtcBazettMs!)} ms (Bazett)` : ""}.`);
  lines.push(`- Net QRS: ${LIMB_LEADS.map((l) => `${l} ${polarities[l]}`).join(", ")}.`);
  if (!opts.quiz) {
    lines.push("", `Reading: ${reading.rhythmName}.`, ...reading.findings.map((f) => `- ${f}`));
    if (opts.c) lines.push("", "Teaching points:", ...opts.c.points.map((p) => `- ${p}`));
  } else lines.push("", "Answer withheld (quiz). Call again with quiz false to see the reading and teaching points.");
  lines.push("", "Sources:", ...ECG_SOURCES.map((id) => `- ${CITATIONS[id].title}. ${CITATIONS[id].publisher}, ${CITATIONS[id].edition}.`));
  lines.push("", "Limits:", ...ECG_LIMITS.map((l) => `- ${l}`));
  return { reading, text: lines.join("\n"), polarities };
}
