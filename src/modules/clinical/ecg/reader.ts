/**
 * Reads a simulated ECG back from its waveforms alone (never from the plan), the way the AHA/ACCF/HRS
 * Part I statement asks for global measurements: the earliest onset and the latest offset of each wave
 * across all six simultaneous limb leads. It then names the rhythm from the guideline definitions in the
 * knowledge base. The tests generate every rhythm and check that this reader gets back what was asked for,
 * so the simulator cannot drift away from the definitions it claims to show.
 *
 * Atrial and ventricular activity are measured from their own parts of the trace. That is possible only
 * because the trace is synthetic; a real ECG would need wave separation, which this reader does not do.
 */
import { K } from "../constants.js";
import { LIMB_LEADS, type Lead, type Rhythm, type Trace } from "./generator.js";

const EPS = 0.005; // mV (5 µV): below this a lead counts as isoelectric
const QRS_SLOPE = 20; // mV/s: only QRS complexes are this steep in the simulator

export interface Segment { start: number; end: number }
export interface MeasuredBeat {
  qrsOnset: number; qrsMs: number; qtMs: number | null; prMs: number | null;
  /** Net QRS area (mV·s) in each lead. */
  area: Record<Lead, number>;
}
export interface Reading {
  rhythm: Rhythm | "unclassified";
  rhythmName: string;
  ventricularRate: number;
  atrialRate: number | null;
  atrialActivity: "discrete P waves" | "flutter waves" | "fibrillatory waves" | "none";
  rrRegular: boolean;
  beats: MeasuredBeat[];
  prMs: number | null;
  qrsMs: number;
  qtMs: number | null;
  rrMs: number;
  qtcBazettMs: number | null;
  qtcFraminghamMs: number | null;
  /** Mean QRS axis from the net areas of leads I and II (exact in the model), and from I and aVF (the hexaxial shortcut). */
  axisDeg: number;
  axisIaVFDeg: number;
  findings: string[];
}

function activity(leads: Record<Lead, Float64Array>, n: number): Float64Array {
  const a = new Float64Array(n);
  for (const l of LIMB_LEADS) { const x = leads[l]; for (let i = 0; i < n; i++) { const v = Math.abs(x[i]); if (v > a[i]) a[i] = v; } }
  return a;
}

function segments(a: Float64Array, fs: number): Segment[] {
  const out: Segment[] = [];
  let s = -1;
  for (let i = 0; i < a.length; i++) {
    if (a[i] > EPS && s < 0) s = i;
    if (a[i] <= EPS && s >= 0) { out.push({ start: s / fs, end: i / fs }); s = -1; }
  }
  if (s >= 0) out.push({ start: s / fs, end: a.length / fs });
  return out;
}

function maxSlope(leads: Record<Lead, Float64Array>, fs: number, seg: Segment): number {
  let m = 0;
  const a = Math.round(seg.start * fs), b = Math.round(seg.end * fs);
  for (const l of LIMB_LEADS) for (let i = a + 1; i < b; i++) m = Math.max(m, Math.abs(leads[l][i] - leads[l][i - 1]) * fs);
  return m;
}

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
const range = (xs: number[]) => (xs.length ? Math.max(...xs) - Math.min(...xs) : 0);
const r0 = (x: number) => Math.round(x);

function autocorrPeak(x: Float64Array, fs: number, minS: number, maxS: number): { lag: number; r: number } {
  const n = x.length;
  let mean = 0; for (let i = 0; i < n; i++) mean += x[i]; mean /= n;
  let v0 = 0; for (let i = 0; i < n; i++) v0 += (x[i] - mean) ** 2;
  // The first lag whose correlation is a local peak above 0.8 is the cycle; later peaks are its multiples.
  const rs: number[] = [];
  const k0 = Math.round(minS * fs), k1 = Math.round(maxS * fs);
  for (let k = k0; k <= k1; k++) {
    let s = 0; for (let i = 0; i + k < n; i++) s += (x[i] - mean) * (x[i + k] - mean);
    rs.push((s / v0) * (n / (n - k)));
  }
  let best = { lag: 0, r: -1 };
  for (let j = 1; j < rs.length - 1; j++) if (rs[j] > 0.8 && rs[j] >= rs[j - 1] && rs[j] >= rs[j + 1]) return { lag: (k0 + j) / fs, r: rs[j] };
  for (let j = 0; j < rs.length; j++) if (rs[j] > best.r) best = { lag: (k0 + j) / fs, r: rs[j] };
  return best;
}

export const RHYTHM_NAMES: Record<Rhythm | "unclassified", string> = {
  sinus: "Sinus rhythm",
  af: "Atrial fibrillation",
  flutter: "Atrial flutter",
  mobitz1: "Second-degree AV block, Mobitz type I (Wenckebach)",
  mobitz2: "Second-degree AV block, Mobitz type II",
  "av-2to1": "2:1 AV block",
  chb: "Third-degree (complete) AV block",
  vt: "Ventricular tachycardia",
  bigeminy: "Sinus rhythm with ventricular bigeminy",
  unclassified: "Not classified by the simulator's reader",
};

export function readEcg(tr: Trace, sex?: "female" | "male"): Reading {
  const { fs, n } = tr;
  const k = K.ecg;
  const findings: string[] = [];

  // ---- Ventricular complexes: QRS then T, separated by an isoelectric ST segment ----
  const vsegs = segments(activity(tr.ventricular, n), fs).filter((s) => s.start > 0 && s.end < n / fs);
  const beats: MeasuredBeat[] = [];
  for (let i = 0; i < vsegs.length; i++) {
    const s = vsegs[i];
    if (maxSlope(tr.ventricular, fs, s) < QRS_SLOPE) continue; // a T wave, or a QRS cut by the window
    const next = vsegs[i + 1];
    const tEnd = next && maxSlope(tr.ventricular, fs, next) < QRS_SLOPE ? next.end : null;
    const area = Object.fromEntries(LIMB_LEADS.map((l) => {
      let sum = 0; for (let j = Math.round(s.start * fs); j < Math.round(s.end * fs); j++) sum += tr.ventricular[l][j];
      return [l, sum / fs];
    })) as Record<Lead, number>;
    beats.push({ qrsOnset: s.start, qrsMs: (s.end - s.start) * 1000, qtMs: tEnd === null ? null : (tEnd - s.start) * 1000, prMs: null, area });
  }
  if (beats.length < 2) throw new Error("Too few complete beats to read; lengthen the strip.");

  const rrs = beats.slice(1).map((b, i) => (b.qrsOnset - beats[i].qrsOnset) * 1000);
  const rrMean = rrs.reduce((a, b) => a + b, 0) / rrs.length;
  const ventricularRate = 60000 / rrMean;
  const cv = Math.sqrt(rrs.reduce((a, b) => a + (b - rrMean) ** 2, 0) / rrs.length) / rrMean;
  const rrRegular = cv < 0.05;

  // ---- Atrial activity ----
  const aAct = activity(tr.atrial, n);
  let active = 0; for (let i = 0; i < n; i++) if (aAct[i] > EPS) active++;
  const activeFrac = active / n;
  let atrialActivity: Reading["atrialActivity"] = "none";
  let atrialRate: number | null = null;
  let pOnsets: number[] = [];
  if (activeFrac > 0.6) {
    const ac = autocorrPeak(tr.atrial.II, fs, 0.15, 0.4);
    if (ac.r > 0.8) { atrialActivity = "flutter waves"; atrialRate = 60 / ac.lag; } else atrialActivity = "fibrillatory waves";
  } else if (activeFrac > 0) {
    const ps = segments(aAct, fs).filter((s) => s.start > 0 && s.end < n / fs);
    pOnsets = ps.map((s) => s.start);
    if (pOnsets.length >= 2) {
      atrialActivity = "discrete P waves";
      const pp = pOnsets.slice(1).map((t, i) => t - pOnsets[i]);
      atrialRate = 60 / (pp.reduce((a, b) => a + b, 0) / pp.length);
    }
  }

  // ---- PR: the last P onset before each QRS, if it is a plausible conducting interval ----
  // A P wave can conduct only the first QRS after it, so it must also come after the previous QRS.
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    const prevQrs = i > 0 ? beats[i - 1].qrsOnset : -Infinity;
    const before = pOnsets.filter((t) => t < b.qrsOnset && t > prevQrs);
    if (!before.length) continue;
    const pr = (b.qrsOnset - before[before.length - 1]) * 1000;
    if (pr >= 80 && pr <= 600) b.prMs = pr;
  }

  let qrsMs = median(beats.map((b) => b.qrsMs));
  const qts = beats.map((b) => b.qtMs).filter((x): x is number => x !== null);
  const qtMs = qts.length ? median(qts) : null;
  const wide = qrsMs >= k.qrsCompleteBbbMs.value;
  const prs = beats.map((b) => b.prMs).filter((x): x is number => x !== null);

  // ---- Classification ----
  let rhythm: Rhythm | "unclassified" = "unclassified";
  const widths = beats.map((b) => b.qrsMs >= k.qrsCompleteBbbMs.value);
  const alternating = beats.length >= 4 && widths.every((w, i) => i === 0 || w !== widths[i - 1]);
  if (atrialActivity === "fibrillatory waves" && !rrRegular) rhythm = "af";
  else if (atrialActivity === "flutter waves") rhythm = "flutter";
  else if (alternating && beats.filter((b, i) => widths[i]).every((b) => b.prMs === null || b.prMs < 80)) rhythm = "bigeminy";
  else if (atrialActivity === "discrete P waves" && atrialRate !== null) {
    const ratio = atrialRate / ventricularRate;
    const prConstant = prs.length >= 2 && range(prs) <= 20;
    if (wide && ventricularRate > k.vtRateAboveBpm.value && ratio < 0.9 && beats.length >= k.vtMinBeats.value) rhythm = "vt";
    else if (Math.abs(ratio - 1) < 0.1 && prConstant && prs.length === beats.length) rhythm = "sinus";
    else if (ratio > 1.1) {
      const allConducted = prs.length === beats.length;
      if (rrRegular && prConstant && allConducted && Math.abs(ratio - 2) < 0.15) rhythm = "av-2to1";
      // Regular escape with P waves that bear no fixed relation to it: some QRS have no P in conducting
      // range, or the PR wanders. (A rate ratio near a whole number can make the PR repeat by chance.)
      else if (rrRegular && (!prConstant || !allConducted)) rhythm = "chb";
      else if (!rrRegular && prConstant && allConducted) rhythm = "mobitz2";
      else if (!rrRegular && prs.length === beats.length) {
        // Wenckebach: within each group the PR lengthens; after the pause it is shortest again.
        const minRR = Math.min(...rrs);
        let ok = true;
        for (let i = 1; i < beats.length; i++) {
          const a = beats[i - 1].prMs!, b = beats[i].prMs!;
          if (rrs[i - 1] < 1.5 * minRR ? b <= a : b >= a) ok = false;
        }
        if (ok) rhythm = "mobitz1";
      }
    }
  }

  // ---- Measurements and findings against the guideline limits ----
  if (rhythm === "bigeminy") qrsMs = median(beats.filter((b, i) => !widths[i]).map((b) => b.qrsMs));
  const wideBase = qrsMs >= k.qrsCompleteBbbMs.value;
  const rrS = rrMean / 1000;
  const qtcB = qtMs === null ? null : qtMs / Math.sqrt(rrS);
  const qtcF = qtMs === null ? null : qtMs + K.qtc.framinghamCoef.value * 1000 * (1 - rrS);
  // Axis from a representative beat (the median-width one), net areas of I and II.
  const rep = [...beats].sort((a, b) => a.qrsMs - b.qrsMs)[beats.length >> 1];
  const nonEctopic = rhythm === "bigeminy" ? beats.filter((b, i) => !widths[i]) : beats;
  const base = nonEctopic.length ? nonEctopic[nonEctopic.length >> 1] : rep;
  const I = base.area.I, II = base.area.II, aVF = base.area.aVF;
  const axisDeg = Math.atan2((2 * II - I) / Math.sqrt(3), I) * 180 / Math.PI;
  const axisIaVFDeg = Math.atan2(aVF, I) * 180 / Math.PI;

  const vr = r0(ventricularRate);
  if (rhythm === "sinus") {
    if (ventricularRate < k.sinusBradyBelowBpm.value) findings.push(`Sinus bradycardia: rate ${vr} bpm, below ${k.sinusBradyBelowBpm.value}.`);
    else if (ventricularRate > k.sinusTachyAboveBpm.value) findings.push(`Sinus tachycardia: rate ${vr} bpm, above ${k.sinusTachyAboveBpm.value}.`);
    else findings.push(`Rate ${vr} bpm, between ${k.sinusBradyBelowBpm.value} and ${k.sinusTachyAboveBpm.value}.`);
  }
  if ((rhythm === "sinus" || rhythm === "bigeminy") && prs.length && median(prs) > k.firstDegreePrAboveMs.value)
    findings.push(`First-degree AV block: PR ${r0(median(prs))} ms, above ${k.firstDegreePrAboveMs.value}.`);
  if (rhythm === "af") findings.push(`No distinct P waves, fibrillatory baseline and irregular RR intervals; mean ventricular rate ${vr} bpm.`);
  if (rhythm === "flutter" && atrialRate) findings.push(`Flutter waves at ${r0(atrialRate)} per minute with ${Math.round(atrialRate / ventricularRate)}:1 conduction; ventricular rate ${vr} bpm.`);
  if (rhythm === "mobitz1") findings.push("PR lengthens beat by beat until a P wave is not conducted; the cycle then repeats (grouped beating).");
  if (rhythm === "mobitz2") findings.push(`Constant PR (${r0(median(prs))} ms) with P waves that suddenly fail to conduct.`);
  if (rhythm === "av-2to1") findings.push("Every other P wave conducts. From a 2:1 pattern alone, type I and type II block cannot be told apart.");
  if (rhythm === "chb") findings.push(`P waves (${r0(atrialRate!)} per minute) and QRS complexes (${vr} per minute) are independent: no AV conduction.`);
  if (rhythm === "vt") {
    findings.push(`Wide-complex rhythm at ${vr} bpm, above ${k.vtRateAboveBpm.value}, with P waves dissociated from the QRS.`);
    const stripS = n / fs;
    findings.push(stripS > k.sustainedVtS.value ? "Lasts longer than 30 s on this strip: sustained." : `This strip is ${r0(stripS)} s long; sustained VT means more than ${k.sustainedVtS.value} s or needing termination sooner.`);
  }
  if (rhythm === "bigeminy") findings.push("Every sinus beat is followed by a wide premature beat with no P wave before it and a pause after it.");

  if (wideBase) findings.push(`Wide QRS: ${r0(qrsMs)} ms (${k.qrsCompleteBbbMs.value} ms or more). Telling RBBB from LBBB needs V1 and V6, which this limb-lead simulator does not draw.`);
  else if (qrsMs >= k.qrsIncompleteMs.value) findings.push(`QRS ${r0(qrsMs)} ms: ${k.qrsIncompleteMs.value}-${k.qrsCompleteBbbMs.value - 1} ms is incomplete block or nonspecific delay.`);

  if (qtcF !== null && rhythm !== "af" && rhythm !== "vt" && rhythm !== "bigeminy") {
    const longM = k.qtcLongMenMs.value, longW = k.qtcLongWomenMs.value, short = k.qtcShortMs.value;
    const q = r0(qtcF);
    if (q <= short) findings.push(`Short QT: QTc ${q} ms (Framingham), ${short} ms or less.`);
    else if (sex === "male" && q >= longM) findings.push(`Long QT for a man: QTc ${q} ms, ${longM} ms or more.`);
    else if (sex === "female" && q >= longW) findings.push(`Long QT for a woman: QTc ${q} ms, ${longW} ms or more.`);
    else if (!sex && q >= longM) findings.push(`QTc ${q} ms: long for a man (${longM} or more)${q >= longW ? " and for a woman" : `; long for a woman from ${longW}`}.`);
  }
  if (rhythm === "af" && qtMs !== null) findings.push("QTc is not reported in atrial fibrillation: the RR interval changes beat to beat.");

  const ax = r0(axisDeg), qa = K.qrsAxis;
  const axCat = ax >= qa.leftLimit.value && ax <= qa.rightLimit.value ? "normal"
    : ax < qa.leftLimit.value && ax >= -qa.marked.value ? "moderate left axis deviation"
    : ax < -qa.marked.value && ax >= -qa.rightLimit.value ? "marked left axis deviation"
    : ax > qa.rightLimit.value && ax <= qa.moderateRight.value ? "moderate right axis deviation"
    : ax > qa.moderateRight.value ? "marked right axis deviation" : "extreme axis";
  findings.push(`QRS axis ${ax}° (${axCat}).`);

  return {
    rhythm, rhythmName: RHYTHM_NAMES[rhythm], ventricularRate, atrialRate, atrialActivity, rrRegular, beats,
    prMs: prs.length ? median(prs) : null, qrsMs, qtMs, rrMs: rrMean,
    qtcBazettMs: qtcB, qtcFraminghamMs: qtcF, axisDeg, axisIaVFDeg, findings,
  };
}
