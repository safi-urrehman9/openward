/**
 * Neurology cases. The checks that matter: every scored input is backed by words in the case, every
 * option exists, every answer comes from the calculators, and the answers match hand-worked totals
 * (worked independently from each scale's published table, so a calculator regression is caught here too).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { CALCULATORS, getCalculator, validateInput, NEURO_CASES, stepAnswer, checkStep, caseResult, caseCitations, renderCase, CITATIONS } from "../src/index.js";

test("neuro cases: ids are unique and each case has steps and text", () => {
  assert.equal(new Set(NEURO_CASES.map((c) => c.id)).size, NEURO_CASES.length);
  assert.ok(NEURO_CASES.length >= 9);
  for (const c of NEURO_CASES) {
    assert.ok(c.stem.length > 0 && c.steps.length > 0, c.id);
    assert.ok(["basic", "intermediate", "advanced"].includes(c.level));
  }
});

test("neuro cases: every input is valid, every field is covered, and every evidence phrase is in the case text", () => {
  for (const c of NEURO_CASES) {
    const text = c.stem.join("\n");
    for (const [calc, input] of Object.entries(c.inputs)) {
      const spec = getCalculator(calc);
      validateInput(spec.inputs, input);
      for (const f of spec.inputs) {
        if (!f.optional) assert.ok(f.name in input, `${c.id}/${calc}: missing ${f.name}`);
        if (!(f.name in input)) continue;
        if (f.type === "enum") assert.ok(f.options!.includes(input[f.name] as string), `${c.id}/${calc}.${f.name}`);
        const ev = c.evidence[calc]?.[f.name];
        assert.ok(ev !== undefined, `${c.id}/${calc}.${f.name} has no evidence`);
        if (typeof ev === "string") assert.ok(text.includes(ev), `${c.id}/${calc}.${f.name}: "${ev}" is not in the case text`);
        else assert.equal(caseResult(CALCULATORS, c, ev.from).outputs[ev.output].value, input[f.name], `${c.id}/${calc}.${f.name} must equal ${ev.from}.${ev.output}`);
      }
      for (const k of Object.keys(input)) assert.ok(spec.inputs.some((f) => f.name === k), `${c.id}/${calc}: unknown field ${k}`);
    }
    for (const s of c.steps) {
      assert.ok(s.calc in c.inputs, `${c.id}: step uses ${s.calc} with no inputs`);
      if (s.kind === "pick") assert.ok(s.field in c.inputs[s.calc]);
      else assert.ok(s.output in caseResult(CALCULATORS, c, s.calc).outputs, `${c.id}: ${s.calc} has no ${s.output}`);
    }
  }
});

test("neuro cases: answers equal hand-worked totals", () => {
  const ans = (id: string) => NEURO_CASES.find((c) => c.id === id)!;
  const get = (id: string) => ans(id).steps.map((s) => stepAnswer(CALCULATORS, ans(id), s).answer);
  // NIHSS 0+1+0+1+2+1+0+2+0+1+0+1+1+1+0 = 11; TNK label 80-<90 kg band: 22.5 mg, 4.5 mL.
  assert.deepEqual(get("stroke-tnk").slice(3), [11, 22.5, 4.5]);
  // GCS E2 V3 M5 = 10; ICH: GCS 5-12 (1) + age >=80 (1) + vol >=30 (1) + IVH (1) + supratentorial (0) = 4.
  assert.deepEqual(get("ich").slice(1, 3), [10, 4]);
  // GCS E3 V4 M6 = 13; WFNS GCS 13 without motor deficit = 2.
  assert.equal(get("sah")[0], 13); assert.equal(get("sah")[2], 2);
  // ABCD2: age 1 + BP 1 + unilateral weakness 2 + 10-59 min 1 + diabetes 1 = 6.
  assert.equal(get("tia")[1], 6);
  // Status epilepticus at 60 kg: midazolam IM 10 mg (>40 kg), levetiracetam 60 mg/kg = 3600 mg, fosphenytoin 20 mg PE/kg = 1200.
  assert.deepEqual(get("status-epilepticus"), [10, 3600, 1200]);
  // EGRIS: 4-7 days 1 + facial 1 + MRC 31-40 2 = 4. mEGOS admission: age 41-60 1 + diarrhoea 1 + MRC 31-40 4 = 6.
  assert.equal(get("gbs")[0], 4); assert.equal(get("gbs")[2], 6);
  // GCS E2 V2 M2 = 6, GCS-P 6 - 1 = 5; FOUR E1 M1 B3 R2 = 7; mannitol 0.25 g/kg x 70 = 17.5 g.
  assert.deepEqual([get("coma-tbi")[0], get("coma-tbi")[1], get("coma-tbi")[3], get("coma-tbi")[4]], [6, 5, 7, 17.5]);
  assert.match(String(get("head-injury")[2]), /CT recommended/);
  assert.match(String(get("mrs")[0]), /^3 /);
});

test("neuro cases: marking accepts the answer, a comma decimal and option text, and rejects others", () => {
  const c = NEURO_CASES.find((x) => x.id === "stroke-tnk")!;
  const [gaze, , , total, dose] = c.steps;
  assert.equal(checkStep(CALCULATORS, c, gaze, "1 Partial gaze palsy").correct, true);
  assert.equal(checkStep(CALCULATORS, c, gaze, "2 Forced deviation").correct, false);
  assert.equal(checkStep(CALCULATORS, c, total, "11").correct, true);
  assert.equal(checkStep(CALCULATORS, c, total, "12").correct, false);
  assert.equal(checkStep(CALCULATORS, c, total, "").correct, false);
  assert.equal(checkStep(CALCULATORS, c, dose, "22,5").correct, true);
  const sah = NEURO_CASES.find((x) => x.id === "sah")!;
  const wfns = sah.steps.find((x) => x.calc === "wfns")!;
  assert.equal(checkStep(CALCULATORS, sah, wfns, "2").correct, true);
  assert.equal(checkStep(CALCULATORS, sah, wfns, "ii").correct, true);
  assert.equal(checkStep(CALCULATORS, sah, wfns, "III").correct, false);
  assert.equal(checkStep(CALCULATORS, sah, wfns, "3").expected, "2 (II)");
  const h = NEURO_CASES.find((x) => x.id === "head-injury")!;
  assert.equal(checkStep(CALCULATORS, h, h.steps[0], "No").correct, true);
  assert.equal(checkStep(CALCULATORS, h, h.steps[0], "Yes").correct, false);
});

test("neuro cases: sources resolve, and quiz text hides answers", () => {
  for (const c of NEURO_CASES) {
    const ids = caseCitations(CALCULATORS, c);
    assert.ok(ids.length > 0);
    for (const id of ids) assert.ok(CITATIONS[id], `${c.id}: unknown citation ${id}`);
    const quiz = renderCase(CALCULATORS, c, { quiz: true });
    assert.doesNotMatch(quiz, /Answer:/);
    const full = renderCase(CALCULATORS, c);
    assert.equal((full.match(/Answer:/g) ?? []).length, c.steps.length);
  }
});
