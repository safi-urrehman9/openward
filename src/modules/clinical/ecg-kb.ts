import type { SourcedConstant } from "../../core/types.js";

/**
 * ECG simulator knowledge base: display standards (AHA/ACCF/HRS Part I), conduction and QT limits
 * (Parts III and IV), and the rhythm definitions of the ACC/AHA/HRS bradycardia, SVT and ventricular
 * arrhythmia guidelines. The waveform shapes and amplitudes in the generator are illustrative, not
 * clinical criteria, and are not held here.
 */
const c = (value: number, unit: string, citation: string, locator: string, note?: string): SourcedConstant =>
  ({ value, unit, citation, locator, ...(note ? { note } : {}) });

const P1 = "kligfield-2007-ecg-i";
const P3 = "surawicz-2009-ecg";
const P4 = "rautaharju-2009-ecg-iv";
const BRADY = "kusumoto-2018-bradycardia";
const SVT = "page-2015-svt";
const VA = "al-khatib-2017-va";

export const ECG_KB = {
  paperSpeedMmPerS: c(25, "mm/s", P1, "p. 403, simultaneous lead presentation: at 25 mm/s recording speed"),
  gainMmPerMv: c(10, "mm/mV", P1, "Not stated in the text of Part I that we could read", "Conventional gain; kept for display only. Needs a primary source."),
  sampleHz: c(500, "Hz", P1, "p. 398: 500 samples per second are needed to allow the 150-Hz high-frequency cutoff"),
  sinusBradyBelowBpm: c(50, "bpm", BRADY, "Table 3: Sinus bradycardia: sinus rate <50 bpm", "Many textbooks use 60 bpm; the 2018 guideline uses 50."),
  sinusTachyAboveBpm: c(100, "bpm", SVT, "Table 3: rhythm arising from the sinus node in which the rate of impulses exceeds 100 bpm"),
  firstDegreePrAboveMs: c(200, "ms", BRADY, "Table 3: first-degree atrioventricular block, PR interval >200 ms"),
  flutterTypicalAtrialBpm: c(300, "bpm", SVT, "Table 3: the atrial rate can be slower than the typical 300 bpm (cycle length 200 ms)"),
  vtRateAboveBpm: c(100, "bpm", VA, "Table 5: ≥3 consecutive complexes originating in the ventricles at a rate >100 bpm"),
  vtMinBeats: c(3, "beats", VA, "Table 5: ≥3 consecutive complexes originating in the ventricles"),
  sustainedVtS: c(30, "s", VA, "Table 5: Sustained: VT >30 s or requiring termination due to haemodynamic compromise in <30 s"),
  qrsCompleteBbbMs: c(120, "ms", P3, "Complete RBBB and LBBB: QRS duration greater than or equal to 120 ms in adults"),
  qrsIncompleteMs: c(110, "ms", P3, "Incomplete RBBB: QRS duration between 110 and 120 ms; nonspecific IVCD: QRS greater than 110 ms in adults"),
  qtcLongMenMs: c(450, "ms", P4, "p. e246: adjusted QT of 460 ms or longer in women and 450 ms or longer in men",
    "One sentence of the statement reads 'longer than 450 ms' for men; we use 450 or longer."),
  qtcLongWomenMs: c(460, "ms", P4, "p. e246: adjusted QT of 460 ms or longer in women"),
  qtcShortMs: c(390, "ms", P4, "p. e246: QT 390 ms and shorter be considered a short QT interval"),
} as const;
