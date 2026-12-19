// Exports test vectors and the compiled engine's outputs for each as JSON, and the citation registry,
// so an independent (Python) re-implementation can compare. Read-only on app code.
import { writeFileSync } from 'node:fs';
import { calculate } from '../../dist/src/index.js';
import { VECTORS } from '../../dist/test/vectors.js';
import { CITATIONS } from '../../dist/src/modules/clinical/citations.js';
const rows = VECTORS.map((v, i) => {
  let out = null, err = null;
  try { const r = calculate(v.calc, v.input); out = Object.fromEntries(Object.entries(r.outputs).map(([k, o]) => [k, { value: o.value, raw: o.raw ?? null }])); } catch (e) { err = String(e.message); }
  return { i, calc: v.calc, name: v.name, source: v.source, method: v.method, input: v.input, expect: v.expect ?? null, raw: v.raw ?? null, tol: v.tol ?? null, engine: out, error: err };
});
writeFileSync(new URL('../out/engine-vectors.json', import.meta.url), JSON.stringify(rows, null, 1));
writeFileSync(new URL('../out/citations.json', import.meta.url), JSON.stringify(Object.values(CITATIONS), null, 1));
console.log(rows.length, 'vectors;', rows.filter(r=>r.error).length, 'errors;', Object.keys(CITATIONS).length, 'citations');
const { GRIDS } = await import('./formula-sweep.mjs');
const grid = [];
for (const [calc, inputs] of Object.entries(GRIDS)) for (const input of inputs) {
  const r = calculate(calc, input);
  grid.push({ calc, input, engine: Object.fromEntries(Object.entries(r.outputs).map(([k, o]) => [k, { value: o.value, raw: o.raw ?? null }])) });
}
writeFileSync(new URL('../out/engine-grid.json', import.meta.url), JSON.stringify(grid));
console.log(grid.length, 'grid cases');
