import { test } from "node:test";
import assert from "node:assert/strict";
import { calculate, CALCULATORS, CITATIONS } from "../src/index.js";
import { VECTORS } from "./vectors.js";

for (const v of VECTORS) {
  test(`[${v.calc}] ${v.name} (source: ${v.source}, ${v.method})`, () => {
    assert.ok(CITATIONS[v.source], `vector cites unknown source ${v.source}`);
    const r = calculate(v.calc, v.input);
    for (const [k, want] of Object.entries(v.expect ?? {})) {
      assert.ok(k in r.outputs, `missing output ${k}`);
      assert.deepEqual(r.outputs[k].value, want, `${k}: got ${r.outputs[k].value}, want ${want}`);
    }
    for (const [k, want] of Object.entries(v.raw ?? {})) {
      const got = r.outputs[k].raw as number;
      assert.ok(Math.abs(got - want) <= (v.tol ?? 0.01), `${k} raw: got ${got}, want ${want} ± ${v.tol ?? 0.01}`);
    }
    for (const k of v.absent ?? []) assert.ok(!(k in r.outputs), `${k} should be absent`);
    for (const k of v.capped ?? []) assert.equal(r.outputs[k].capped, true, `${k} should be capped`);
    for (const k of v.notCapped ?? []) assert.notEqual(r.outputs[k].capped, true, `${k} should not be capped`);
    const codes = r.warnings.map((w) => w.code);
    for (const c of v.warnings ?? []) assert.ok(codes.includes(c), `expected warning ${c}, got ${codes}`);
    for (const c of v.noWarnings ?? []) assert.ok(!codes.includes(c), `unexpected warning ${c}`);
    for (const s of v.interpretationIncludes ?? []) assert.ok(r.interpretation.some((x) => x.includes(s)), `interpretation lacks "${s}": ${r.interpretation}`);
  });
}

test("every calculator has at least 3 cited test vectors", () => {
  for (const c of CALCULATORS) {
    const n = VECTORS.filter((v) => v.calc === c.id).length;
    assert.ok(n >= 3, `${c.id} has only ${n} vectors`);
  }
});
