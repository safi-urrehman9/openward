import { test } from "node:test";
import assert from "node:assert/strict";
import { GUIDE_CITATION, SECOND_CITATIONS, calculate, CALCULATORS, CITATIONS, allConstants, ValidationError, round, DATA_VERSION, DISCLAIMER } from "../src/index.js";
import { VECTORS } from "./vectors.js";

const base = { confusion: false, urea: 5, ureaUnit: "mmol/L", respiratoryRate: 18, systolicBp: 120, diastolicBp: 80, age: 40 };
const rejects = (id: string, input: unknown, field: string) =>
  assert.throws(() => calculate(id, input), (e: unknown) => e instanceof ValidationError && e.field === field);

test("validation: unknown field is rejected, not ignored", () => rejects("curb65", { ...base, weight: 70 }, "weight"));
test("validation: missing required field", () => { const { age: _a, ...rest } = base; rejects("curb65", rest, "age"); });
test("validation: NaN and Infinity are rejected", () => {
  rejects("alteplase-stroke", { weightKg: Number.NaN }, "weightKg");
  rejects("alteplase-stroke", { weightKg: Number.POSITIVE_INFINITY }, "weightKg");
});
test("validation: numeric strings are rejected (no silent coercion)", () => rejects("alteplase-stroke", { weightKg: "70" }, "weightKg"));
test("validation: out-of-range weight", () => {
  rejects("alteplase-stroke", { weightKg: 0 }, "weightKg");
  rejects("status-epilepticus", { weightKg: 900, ageYears: 30 }, "weightKg");
});
test("validation: bad enum", () => rejects("curb65", { ...base, ureaUnit: "mmol" }, "ureaUnit"));
test("validation: non-object input", () => { rejects("qtc", null, "input"); rejects("qtc", [1, 2], "input"); });
test("validation: implausible creatinine after unit conversion (µmol/L typed as mg/dL)", () =>
  rejects("ckd-epi-2021", { age: 50, sex: "male", creatinine: 132.6, creatinineUnit: "mg/dL" }, "creatinine"));
test("unknown calculator id throws", () => assert.throws(() => calculate("nope", {})));

test("round(): half away from zero, no float surprises", () => {
  assert.equal(round(1.005, 2), 1.01);
  assert.equal(round(2.5, 0), 3);
  assert.equal(round(-2.5, 0), -3);
  assert.equal(round(56.35, 1), 56.4);
});

test("knowledge base: every sourced constant cites a registered source and a locator", () => {
  const all = allConstants();
  assert.ok(all.length >= 30, `only ${all.length} constants`);
  for (const { path, constant } of all) {
    assert.ok(CITATIONS[constant.citation], `${path} cites unknown ${constant.citation}`);
    assert.ok(constant.locator && constant.locator.length > 3, `${path} has no locator`);
  }
});

test("knowledge base: every citation has title, publisher, https URL and access date", () => {
  for (const [id, c] of Object.entries(CITATIONS)) {
    assert.equal(c.id, id);
    assert.ok(c.title && c.publisher, `${id} incomplete`);
    assert.match(c.url, /^https:\/\//, `${id} url`);
    assert.match(c.accessed, /^\d{4}-\d{2}-\d{2}$/, `${id} accessed`);
  }
});

test("knowledge base: every registered citation is used by a calculator, a constant or a guide", () => {
  const used = new Set<string>([GUIDE_CITATION]);
  for (const c of CALCULATORS) c.citations.forEach((x) => used.add(x));
  for (const { constant } of allConstants()) used.add(constant.citation);
  for (const id of Object.keys(SECOND_CITATIONS)) used.add(id);
  for (const id of Object.keys(CITATIONS)) assert.ok(used.has(id), `orphan citation ${id}`);
});

test("calculators: unique ids, semver versions, citations, limitations, review status present", () => {
  const ids = new Set<string>();
  for (const c of CALCULATORS) {
    assert.ok(!ids.has(c.id), `duplicate ${c.id}`); ids.add(c.id);
    assert.match(c.version, /^\d+\.\d+\.\d+$/);
    assert.ok(c.citations.length > 0 && c.limitations.length > 0, `${c.id} lacks citations/limitations`);
    assert.ok(c.review && c.review.status, `${c.id} lacks review block`);
    for (const f of c.inputs) if (f.type === "number" && !f.optional) assert.ok(f.min !== undefined && f.max !== undefined, `${c.id}.${f.name} unbounded`);
  }
});

test("every result carries data version, disclaimer and resolved citations", () => {
  for (const v of VECTORS) {
    const r = calculate(v.calc, v.input);
    assert.equal(r.dataVersion, DATA_VERSION);
    assert.equal(r.disclaimer, DISCLAIMER);
    assert.ok(r.citations.length > 0 && r.citations.every((c) => c.url));
    for (const [k, o] of Object.entries(r.outputs)) assert.ok(o.citations.length > 0, `${v.calc}.${k} uncited`);
  }
});

test("property: alteplase never exceeds 90 mg and bolus is 10% for every weight 30-300 kg", () => {
  for (let w = 30; w <= 300; w += 0.5) {
    const o = calculate("alteplase-stroke", { weightKg: w }).outputs;
    assert.ok((o.totalMg.raw as number) <= 90 + 1e-9);
    assert.ok(Math.abs((o.bolusMg.raw as number) - 0.1 * (o.totalMg.raw as number)) < 1e-9);
  }
});
test("property: tenecteplase dose is always a label Table 1 value, never above 25 mg, and within 2.5 mg of the exact 0.25 mg/kg (≥60 kg)", () => {
  const table = new Set([15, 17.5, 20, 22.5, 25]);
  for (let w = 30; w <= 300; w += 0.1) {
    const o = calculate("tenecteplase-stroke", { weightKg: Math.round(w * 10) / 10 }).outputs;
    const d = o.doseMg.value as number;
    assert.ok(table.has(d), `${w} kg → ${d} not a label value`);
    assert.ok(d <= 25);
    if (w >= 60) assert.ok(Math.abs(d - Math.min(25, 0.25 * w)) <= 2.5 + 1e-9, `${w} kg → ${d}`);
  }
});
test("property: status epilepticus doses never exceed their caps at any weight", () => {
  const caps: Record<string, number> = { lorazepamIv: 4, diazepamIvHigh: 10, fosphenytoin: 1500, valproate: 3000, levetiracetam: 4500, phenytoin: 2000 };
  for (let w = 3; w <= 250; w += 1) {
    const o = calculate("status-epilepticus", { weightKg: w, ageYears: 30 }).outputs;
    for (const [k, cap] of Object.entries(caps)) assert.ok((o[k].value as number) <= cap, `${k} at ${w} kg = ${o[k].value}`);
  }
});
test("property: CKD-EPI 2021 eGFR falls as creatinine rises (monotonic)", () => {
  for (const sex of ["male", "female"]) {
    let prev = Infinity;
    for (let cr = 0.2; cr <= 15; cr += 0.05) {
      const e = calculate("ckd-epi-2021", { age: 50, sex, creatinine: cr, creatinineUnit: "mg/dL" }).outputs.egfr.raw as number;
      assert.ok(e < prev, `not monotonic at ${cr}`); prev = e;
    }
  }
});
test("determinism: same input gives identical output", () => {
  for (const v of VECTORS) assert.deepEqual(calculate(v.calc, v.input), calculate(v.calc, v.input));
});

test("calculators: every calculator names the knowledge-base subtrees it reads, and each exists", () => {
  const paths = allConstants().map((c) => c.path);
  for (const c of CALCULATORS) {
    assert.ok(c.knowledgeBase.length > 0 || (c.pointsTable?.length ?? 0) > 0, `${c.id} has neither knowledgeBase nor pointsTable`);
    for (const kb of c.knowledgeBase) assert.ok(paths.some((p) => p === kb || p.startsWith(kb + ".")), `${c.id}: no constants under ${kb}`);
  }
});

test("caps: every capped output carries the uncapped value, and it is above the cap", () => {
  const cases: Array<[string, Record<string, unknown>]> = [
    ["alteplase-stroke", { weightKg: 150 }], ["tenecteplase-stroke", { weightKg: 150 }],
    ["status-epilepticus", { weightKg: 200, ageYears: 40 }],
  ];
  for (const [id, input] of cases) {
    const r = calculate(id, input);
    const capped = Object.entries(r.outputs).filter(([, o]) => o.capped);
    assert.ok(capped.length > 0, `${id}: expected a capped output at this weight`);
    for (const [k, o] of capped) {
      assert.equal(typeof o.uncapped, "number", `${id}.${k} lacks uncapped`);
      assert.ok((o.uncapped as number) > (o.value as number), `${id}.${k}: uncapped ${o.uncapped} not above ${o.value}`);
    }
    for (const [k, o] of Object.entries(r.outputs)) if (!o.capped) assert.equal(o.uncapped, undefined, `${id}.${k} has uncapped without cap`);
  }
});

test("modules: a module may only cite its own sources, and calculator ids are unique across modules", async () => {
  const { MODULES, checkManifest, CALCULATORS: all } = await import("../src/index.js");
  assert.deepEqual(MODULES.map((m) => m.id), ["clinical"]);
  const stub = (over: Partial<import("../src/index.js").ModuleManifest>) => ({
    id: "stub", name: "Stub", audience: "tests", banner: "Test banner", dataVersion: "0", citations: {}, knowledgeBase: {}, calculators: [], ...over,
  });
  // A second domain that reuses a clinical calculator id is refused.
  assert.throws(() => checkManifest(stub({ calculators: [all[0]] }), all.map((c) => c.id)), /already used/);
  // A second domain whose constant cites a clinical source is refused: no borrowing evidence across modules.
  assert.throws(() => checkManifest(stub({ knowledgeBase: { x: { value: 1, unit: "", citation: "lim-2003-curb65", locator: "" } } })), /not in stub's sources/);
  // A well-formed empty module passes.
  checkManifest(stub({}), all.map((c) => c.id));
});
