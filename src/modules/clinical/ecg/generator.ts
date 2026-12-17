/**
 * Synthetic limb-lead ECG for teaching. Clean-room model, written for this project:
 *
 *  - The heart is a single dipole in the frontal plane, split into an atrial part and a ventricular part
 *    so the reader can measure each. Each wave (P, q, R, s, T) is a smooth pulse that is exactly zero
 *    outside its own onset and offset, so the measured intervals equal the planned ones to within a few
 *    milliseconds.
 *  - Electrode potentials are the dipole projected onto Einthoven's equilateral triangle (RA, LA, LL).
 *    The six limb leads are then formed from the electrode potentials with the definitions of the
 *    AHA/ACCF/HRS Part I statement: I = LA−RA, II = LL−RA, III = LL−LA, aVR = RA−(LA+LL)/2,
 *    aVL = LA−(RA+LL)/2, aVF = LL−(RA+LA)/2. Einthoven's law (II = I + III) and aVR+aVL+aVF = 0 then
 *    hold at every sample, and the tests check that.
 *  - Amplitudes and wave shapes are illustrative only. Rhythm rules (rates, PR, block patterns) follow the
 *    definitions held in the knowledge base.
 *
 * No randomness without a seed: the same parameters always give the same trace.
 */
import { ValidationError } from "../../../core/types.js";
import { K } from "../constants.js";

export const LIMB_LEADS = ["I", "II", "III", "aVR", "aVL", "aVF"] as const;
export type Lead = (typeof LIMB_LEADS)[number];

export const RHYTHMS = ["sinus", "af", "flutter", "mobitz1", "mobitz2", "av-2to1", "chb", "vt", "bigeminy"] as const;
export type Rhythm = (typeof RHYTHMS)[number];

export interface EcgParams {
  rhythm: Rhythm;
  /** Ventricular rate for sinus, af, vt, bigeminy (sinus rate) and the escape rate in chb, in beats per minute. */
  rate: number;
  /** Atrial (P) rate for blocks, chb and vt; atrial flutter rate for flutter. */
  atrialRate?: number;
  /** flutter: n in n:1 conduction. mobitz1 and mobitz2: n in n:(n−1). */
  conduction?: number;
  prMs: number;
  qrsMs: number;
  qtMs: number;
  /** Mean frontal QRS axis, degrees (−180 to 180). */
  axisDeg: number;
  /** Mean T axis; defaults to the QRS axis (concordant), or opposite it for wide ectopic beats. */
  tAxisDeg?: number;
  pAxisDeg?: number;
  durationS?: number;
  seed?: number;
}

export interface Pulse { start: number; end: number; peak: number; amp: number; angleDeg: number }

export interface PlannedBeat {
  qrsOnset: number; qrsS: number; qtS: number; axisDeg: number;
  /** Onset of the P wave that conducted this beat, if any. */
  pOnset: number | null;
  ectopic: boolean;
}

export interface Trace {
  params: Required<Omit<EcgParams, "atrialRate" | "conduction" | "tAxisDeg">> & Pick<EcgParams, "atrialRate" | "conduction" | "tAxisDeg">;
  fs: number;
  n: number;
  /** Full limb leads, mV. */
  leads: Record<Lead, Float64Array>;
  /** The same leads from atrial and ventricular activity alone (leads = atrial + ventricular). */
  atrial: Record<Lead, Float64Array>;
  ventricular: Record<Lead, Float64Array>;
  /** What was planned, for display and for tests; the reader never looks at it. */
  plan: { beats: PlannedBeat[]; pOnsets: number[]; pS: number };
}

// ---- Illustrative wave sizes (not clinical criteria) ----
const P_MS = 100, P_MV = 0.15;
const R_MV = 1.1, Q_MV = 0.15, T_MV = 0.35;
// q and s areas are equal so their sideways parts cancel and the net QRS area points along the axis.
const Q_W = 0.35, S_W = 0.5, S_MV = (Q_MV * Q_W) / S_W;

const RAD = Math.PI / 180;
// Electrode directions from the centre of the equilateral triangle (frontal plane, +90° = inferior).
const ELECTRODE = { RA: -150, LA: -30, LL: 90 } as const;
const SCALE = 1 / Math.sqrt(3); // makes lead I equal the dipole's horizontal component

/**
 * Half-sine pulse: zero outside [start, end], rising to 1 at start + peak × width and falling back to 0;
 * area = width × 2/π. It leaves the baseline at a finite slope, so a measured onset or offset sits within
 * about a millisecond of the planned one.
 */
export function pulseShape(t: number, p: Pulse): number {
  if (t <= p.start || t >= p.end) return 0;
  const u = (t - p.start) / (p.end - p.start);
  const s = u < p.peak ? Math.sin((Math.PI / 2) * (u / p.peak)) : Math.sin((Math.PI / 2) * ((1 - u) / (1 - p.peak)));
  return s;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function check(field: string, v: number | undefined, min: number, max: number): void {
  if (v === undefined || !Number.isFinite(v) || v < min || v > max) throw new ValidationError(field, `must be a number from ${min} to ${max}`);
}

/** Leads from a frontal dipole (dx, dy), via electrode potentials and the Part I lead definitions. */
export function leadsFromDipole(dx: Float64Array, dy: Float64Array): Record<Lead, Float64Array> {
  const n = dx.length;
  const e = (deg: number) => [Math.cos(deg * RAD) * SCALE, Math.sin(deg * RAD) * SCALE];
  const [ra, la, ll] = [e(ELECTRODE.RA), e(ELECTRODE.LA), e(ELECTRODE.LL)];
  const out = Object.fromEntries(LIMB_LEADS.map((l) => [l, new Float64Array(n)])) as Record<Lead, Float64Array>;
  for (let i = 0; i < n; i++) {
    const RA = ra[0] * dx[i] + ra[1] * dy[i], LA = la[0] * dx[i] + la[1] * dy[i], LL = ll[0] * dx[i] + ll[1] * dy[i];
    out.I[i] = LA - RA;
    out.II[i] = LL - RA;
    out.III[i] = LL - LA;
    out.aVR[i] = RA - (LA + LL) / 2;
    out.aVL[i] = LA - (RA + LL) / 2;
    out.aVF[i] = LL - (RA + LA) / 2;
  }
  return out;
}

function addPulse(dx: Float64Array, dy: Float64Array, fs: number, p: Pulse): void {
  const a = Math.max(0, Math.floor(p.start * fs)), b = Math.min(dx.length - 1, Math.ceil(p.end * fs));
  const cx = Math.cos(p.angleDeg * RAD) * p.amp, cy = Math.sin(p.angleDeg * RAD) * p.amp;
  for (let i = a; i <= b; i++) { const g = pulseShape(i / fs, p); dx[i] += cx * g; dy[i] += cy * g; }
}

/** The pulses of one QRS-T complex starting at t0. */
export function complexPulses(t0: number, qrsS: number, qtS: number, axisDeg: number, tAxisDeg: number): Pulse[] {
  const D = qrsS;
  const st = 0.3 * (qtS - qrsS);
  return [
    { start: t0, end: t0 + Q_W * D, peak: 0.5, amp: Q_MV, angleDeg: axisDeg + 150 },
    { start: t0 + 0.15 * D, end: t0 + 0.75 * D, peak: 0.5, amp: R_MV, angleDeg: axisDeg },
    { start: t0 + (1 - S_W) * D, end: t0 + D, peak: 0.5, amp: S_MV, angleDeg: axisDeg - 150 },
    { start: t0 + D + st, end: t0 + qtS, peak: 0.6, amp: T_MV, angleDeg: tAxisDeg },
  ];
}

const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export function generate(input: EcgParams): Trace {
  const r = input.rhythm;
  if (!(RHYTHMS as readonly string[]).includes(r)) throw new ValidationError("rhythm", `must be one of ${RHYTHMS.join(", ")}`);
  check("rate", input.rate, 20, 250);
  check("prMs", input.prMs, 80, 400);
  check("qrsMs", input.qrsMs, 60, 200);
  check("qtMs", input.qtMs, 200, 700);
  check("axisDeg", input.axisDeg, -180, 180);
  if (input.tAxisDeg !== undefined) check("tAxisDeg", input.tAxisDeg, -180, 180);
  if (input.pAxisDeg !== undefined) check("pAxisDeg", input.pAxisDeg, -180, 180);
  const durationS = input.durationS ?? 10;
  check("durationS", durationS, 4, 30);
  if (input.qtMs < input.qrsMs + 120) throw new ValidationError("qtMs", "must be at least 120 ms longer than the QRS");
  const needsAtrial = r === "mobitz1" || r === "mobitz2" || r === "av-2to1" || r === "chb" || r === "vt" || r === "flutter";
  const atrialRate = input.atrialRate ?? (r === "flutter" ? K.ecg.flutterTypicalAtrialBpm.value : r === "vt" ? 70 : undefined);
  if (needsAtrial) check("atrialRate", atrialRate, 30, r === "flutter" ? 350 : 200);
  const conduction = input.conduction ?? (r === "flutter" ? 2 : r === "mobitz1" ? 4 : r === "mobitz2" ? 3 : undefined);
  if (r === "flutter" || r === "mobitz1" || r === "mobitz2") check("conduction", conduction, r === "flutter" ? 2 : 3, r === "flutter" ? 4 : 6);
  if (r === "vt" && input.qrsMs < K.ecg.qrsCompleteBbbMs.value) throw new ValidationError("qrsMs", `VT complexes are wide: use ${K.ecg.qrsCompleteBbbMs.value} ms or more`);
  if (r === "vt" && input.rate <= K.ecg.vtRateAboveBpm.value) throw new ValidationError("rate", `VT is a rate above ${K.ecg.vtRateAboveBpm.value} bpm`);

  const fs = K.ecg.sampleHz.value;
  const n = Math.round(durationS * fs);
  const seed = input.seed ?? 1;
  const rand = mulberry32(seed);
  const qrsS = input.qrsMs / 1000, qtS = input.qtMs / 1000, prS = input.prMs / 1000, pS = P_MS / 1000;
  const axis = input.axisDeg;
  const ectopicAxis = wrap(axis + 180 - 60);
  const tAxis = input.tAxisDeg ?? (r === "vt" ? wrap(axis + 180) : axis);
  const pAxis = input.pAxisDeg ?? 60;

  const beats: PlannedBeat[] = [];
  const pOnsets: number[] = [];
  const start = 0.25; // first event time, s
  const end = durationS;
  const addBeat = (qrsOnset: number, pOnset: number | null, ectopic = false, q = qrsS, qt = qtS, ax = axis) =>
    beats.push({ qrsOnset, qrsS: q, qtS: qt, axisDeg: ax, pOnset, ectopic });

  const rr = 60 / input.rate;
  switch (r) {
    case "sinus": {
      for (let t = start + prS; t < end; t += rr) { pOnsets.push(t - prS); addBeat(t, t - prS); }
      break;
    }
    case "af": {
      // Irregularly irregular: each RR drawn between 0.6 and 1.4 times the mean, never so short that
      // the T wave would run into the next QRS.
      for (let t = start; t < end; t += Math.max(qtS + 0.1, rr * (0.6 + 0.8 * rand()))) addBeat(t, null);
      break;
    }
    case "flutter": {
      const pp = 60 / atrialRate!;
      // Every nth flutter wave conducts; the QRS follows its flutter wave by the PR interval.
      for (let k = 0, t = start; t < end; k++, t += pp) if (k % conduction! === 0) addBeat(t + prS, null);
      break;
    }
    case "mobitz1": {
      const pp = 60 / atrialRate!;
      for (let k = 0, t = start; t < end; k++, t += pp) {
        pOnsets.push(t);
        const pos = k % conduction!;
        if (pos === conduction! - 1) continue; // the dropped beat
        const pr = prS + 0.16 * (1 - Math.pow(0.5, pos)); // PR lengthens by smaller steps: +80, +120, +140 ms
        addBeat(t + pr, t);
      }
      break;
    }
    case "mobitz2":
    case "av-2to1": {
      const pp = 60 / atrialRate!;
      const m = r === "av-2to1" ? 2 : conduction!;
      for (let k = 0, t = start; t < end; k++, t += pp) {
        pOnsets.push(t);
        if (k % m === m - 1) continue;
        addBeat(t + prS, t);
      }
      break;
    }
    case "chb": {
      // The sinus rate drifts a little with breathing (±3% over 4 s), as it does in life; without it a
      // whole-number rate ratio would lock P waves to the QRS and mimic 2:1 or 3:1 block.
      const pp = 60 / atrialRate!;
      for (let t = start + 0.137; t < end; t += pp * (1 + 0.03 * Math.sin((2 * Math.PI * t) / 4))) pOnsets.push(t);
      for (let t = start + 0.41; t < end; t += rr) addBeat(t, null, qrsS >= K.ecg.qrsCompleteBbbMs.value / 1000);
      break;
    }
    case "vt": {
      const pp = 60 / atrialRate!;
      for (let t = start + 0.093; t < end; t += pp) pOnsets.push(t);
      for (let t = start + 0.2; t < end; t += rr) addBeat(t, null, true);
      break;
    }
    case "bigeminy": {
      // Sinus beat, then a ventricular premature beat at 60% of the cycle, then a compensatory pause.
      const pvcQrs = Math.max(0.15, qrsS + 0.05);
      for (let t = start + prS; t < end; t += 2 * rr) {
        pOnsets.push(t - prS); addBeat(t, t - prS);
        const tv = t + 0.6 * rr;
        if (tv < end) addBeat(tv, null, true, pvcQrs, qtS + (pvcQrs - qrsS), ectopicAxis);
        // The sinus P due at t + rr falls inside the premature beat's T wave; it is not drawn.
      }
      break;
    }
  }

  // Validate spacing: each T must end before the next QRS starts.
  for (let i = 1; i < beats.length; i++) {
    if (beats[i].qrsOnset < beats[i - 1].qrsOnset + beats[i - 1].qtS + 0.04)
      throw new ValidationError("qtMs", "the T wave would run into the next beat at this rate; shorten the QT or slow the rate");
  }

  const ax = new Float64Array(n), ay = new Float64Array(n), vx = new Float64Array(n), vy = new Float64Array(n);
  for (const p of pOnsets) addPulse(ax, ay, fs, { start: p, end: p + pS, peak: 0.5, amp: P_MV, angleDeg: pAxis });
  for (const b of beats) {
    const ta = b.ectopic && r === "bigeminy" ? wrap(b.axisDeg + 180) : tAxis;
    for (const p of complexPulses(b.qrsOnset, b.qrsS, b.qtS, b.axisDeg, ta)) addPulse(vx, vy, fs, p);
  }

  if (r === "af") {
    // Fibrillatory waves: three incommensurate oscillations with slowly wandering phase and direction.
    const f = [5.3, 6.7, 8.1].map((hz) => ({ hz, ph: rand() * 2 * Math.PI, drift: 0 }));
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (const o of f) { o.drift += (rand() - 0.5) * 0.08; s += Math.sin(2 * Math.PI * o.hz * (i / fs) + o.ph + o.drift); }
      const dir = (60 + 40 * Math.sin((2 * Math.PI * i) / fs / 3.7)) * RAD;
      ax[i] += 0.035 * s * Math.cos(dir); ay[i] += 0.035 * s * Math.sin(dir);
    }
  }
  if (r === "flutter") {
    // Sawtooth along −90° (superior): inferior leads see a slow downslope and a quick return.
    const pp = 60 / atrialRate!;
    for (let i = 0; i < n; i++) {
      const t = i / fs - start;
      const u = (((t / pp) % 1) + 1) % 1;
      const saw = u < 0.75 ? u / 0.75 : (1 - u) / 0.25; // 0 → 1 slowly, back to 0 quickly
      const v = 0.22 * (saw - 0.5);
      ay[i] += -v; // along −90°
    }
  }

  const atrial = leadsFromDipole(ax, ay);
  const ventricular = leadsFromDipole(vx, vy);
  const leads = Object.fromEntries(LIMB_LEADS.map((l) => {
    const o = new Float64Array(n);
    for (let i = 0; i < n; i++) o[i] = atrial[l][i] + ventricular[l][i];
    return [l, o];
  })) as Record<Lead, Float64Array>;

  return {
    params: { ...input, durationS, seed, pAxisDeg: pAxis, atrialRate, conduction, tAxisDeg: input.tAxisDeg },
    fs, n, leads, atrial, ventricular, plan: { beats, pOnsets, pS },
  };
}
