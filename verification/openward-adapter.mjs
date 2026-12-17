// Adapter from the verification scripts to OpenWard's built engine (run `npm run build` first).
// Returns { outputKey: rawNumber } for one calculator run.
import { calculate } from '../dist/src/index.js';

export default function openward(calc, input) {
  const r = calculate(calc, input);
  return Object.fromEntries(Object.entries(r.outputs).map(([k, o]) => [k, o.raw ?? o.value]));
}
