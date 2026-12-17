#!/usr/bin/env node
// Independent formula check: OpenWard's calculate() vs verification/reference/reference.mjs
// (written from the original papers, not from OpenWard's code) across a grid of inputs,
// including both unit systems and the boundaries where formulas switch branches.
// Usage: node verification/scripts/formula-sweep.mjs [--adapter verification/openward-adapter.mjs] [--json]
// Verdict per calculator: exact (rel diff <= 1e-9), close (every diff <= 0.1% or <= 0.05 absolute), diverges.
// Unit strings must match OpenWard's enums exactly: micro is U+00B5 (µ), not Greek mu U+03BC.
import { resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { reference } from '../reference/reference.mjs';
import { argFlag } from './lib.mjs';

const cart = (spec) => Object.entries(spec).reduce(
  (acc, [k, vals]) => acc.flatMap((o) => vals.map((v) => ({ ...o, [k]: v }))), [{}]);
const withUnits = (base, unitKey, groups) =>
  groups.flatMap(([unit, field, vals]) => cart({ ...base, [unitKey]: [unit], [field]: vals }));

export const GRIDS = {
  'cockcroft-gault': withUnits({ age: [18, 40, 65, 90], weightKg: [40, 70, 120], sex: ['female', 'male'] },
    'creatinineUnit', [['mg/dL', 'creatinine', [0.4, 0.9, 1.5, 4]], ['µmol/L', 'creatinine', [60, 150, 400]]]),
  'ckd-epi-2021': withUnits({ age: [18, 45, 70, 95], sex: ['female', 'male'] },
    'creatinineUnit', [['mg/dL', 'creatinine', [0.5, 0.7, 0.8, 0.9, 1.2, 3, 8]], ['µmol/L', 'creatinine', [50, 62, 80, 300]]]),
  bsa: cart({ weightKg: [3, 25, 70, 150], heightCm: [50, 120, 170, 200] }),
  bmi: cart({ weightKg: [40, 70, 150], heightCm: [140, 170, 200] }),
  qtc: cart({ qtMs: [300, 400, 520], heartRate: [40, 60, 90, 150] }),
  'corrected-calcium': cart({ calcium: [6, 8, 10, 12], albumin: [1.5, 2.5, 4, 5] }),
  'corrected-sodium': withUnits({ sodium: [120, 135, 150] },
    'glucoseUnit', [['mg/dL', 'glucose', [80, 100, 250, 500, 1000]], ['mmol/L', 'glucose', [5, 15, 40]]]),
  'osmolal-gap': [
    ...withUnits({ sodium: [130, 145], glucoseUnit: ['mg/dL'], glucose: [90, 600], measured: [300] },
      'ureaUnit', [['mg/dL BUN', 'urea', [10, 80]], ['mg/dL urea', 'urea', [20, 150]]]),
    ...cart({ sodium: [140], glucoseUnit: ['mmol/L'], glucose: [5, 30], ureaUnit: ['mmol/L'], urea: [5, 25], measured: [300] }),
  ],
  'alteplase-stroke': cart({ weightKg: [30, 55, 70, 99, 100, 101, 150] }),
  'maintenance-fluids': cart({ group: ['child (29 days to under 16 years)'], sex: ['male', 'female'], weightKg: [3, 10, 15, 20, 25, 60] }),
  'free-water-deficit': cart({ serumNa: [150, 165], desiredNa: [145], weightKg: [20, 70], sex: ['male', 'female'], ageYears: [10, 30, 70], onset: ['chronic or unknown'] }),
  'sodium-correction': cart({ serumNa: [110, 120], weightKg: [20, 60, 90], targetChange24h: [6, 8],
    patientGroup: ['child', 'adult male', 'adult female', 'elderly male', 'elderly female'],
    infusate: ['3% sodium chloride (513)', '0.9% sodium chloride (154)', 'Ringer lactate (134)'], addedPotassium: [0, 20], severeSymptoms: [false] }),
  'meld-na': [
    ...cart({ creatinineUnit: ['mg/dL'], creatinine: [0.5, 1.5, 5], bilirubin: [0.5, 3, 20], inr: [0.9, 1.8, 3.5], sodium: [120, 130, 140], dialysis: [false] }),
    ...cart({ creatinineUnit: ['mg/dL'], creatinine: [1.2], bilirubin: [2], inr: [1.5], sodium: [130], dialysis: [true] }),
  ],
  'aa-gradient': cart({ fio2: [21, 40, 100], pao2: [60, 90, 300], paco2: [30, 40, 60], patm: [760, 630] }),
};

export async function sweep(adapterFn) {
  const out = {};
  for (const [calc, grid] of Object.entries(GRIDS)) {
    let worst = 0; let worstCase = null; let closeOk = true; let n = 0; const errors = [];
    for (const input of grid) {
      let ow;
      try { ow = await adapterFn(calc, input); } catch (e) { errors.push(`${JSON.stringify(input)}: ${e.message}`); continue; }
      const ref = reference[calc](input);
      for (const [k, rv] of Object.entries(ref)) {
        if (ow[k] === undefined) { errors.push(`missing output ${k}`); continue; }
        const rel = Math.abs(ow[k] - rv) / Math.max(Math.abs(rv), 1e-12);
        n++;
        const abs = Math.abs(ow[k] - rv);
        if (rel > 1e-3 && abs > 0.05) closeOk = false;
        if (rel > worst) { worst = rel; worstCase = { input, output: k, openward: ow[k], reference: rv }; }
      }
    }
    const verdict = errors.length ? 'error' : worst <= 1e-9 ? 'exact' : closeOk ? 'close' : 'diverges';
    out[calc] = { verdict, comparisons: n, worstRelDiff: worst, worstCase, errors: [...new Set(errors)].slice(0, 5) };
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const ap = argFlag(args, '--adapter') ?? resolve(fileURLToPath(import.meta.url), '../../openward-adapter.mjs');
  const adapter = (await import(pathToFileURL(resolve(ap)).href)).default;
  const res = await sweep(adapter);
  if (argFlag(args, '--json')) console.log(JSON.stringify(res, null, 2));
  else for (const [c, r] of Object.entries(res)) {
    console.log(`${r.verdict.toUpperCase().padEnd(9)} ${c.padEnd(18)} n=${String(r.comparisons).padEnd(4)} worst=${r.worstRelDiff.toExponential(2)}`
      + (r.verdict !== 'exact' && r.worstCase ? `  ${JSON.stringify(r.worstCase)}` : '') + (r.errors.length ? `  ${r.errors.join('; ')}` : ''));
  }
  process.exit(Object.values(res).some((r) => r.verdict === 'diverges' || r.verdict === 'error') ? 1 : 0);
}
