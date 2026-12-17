import { test } from "node:test";
import assert from "node:assert/strict";
import { allConstants, CITATIONS, K, SECOND_CHECKS, secondSourceFlags, calculate } from "../src/index.js";

const constants = new Map(allConstants().map((c) => [c.path, c.constant]));

test("second source: every entry names a real constant, once, and a known independent citation", () => {
  const seen = new Set<string>();
  for (const s of SECOND_CHECKS) {
    const c = constants.get(s.path);
    assert.ok(c, `second-source entry for unknown constant ${s.path}`);
    assert.ok(!seen.has(s.path), `duplicate entry ${s.path}`); seen.add(s.path);
    assert.ok(CITATIONS[s.source], `unknown citation ${s.source}`);
    assert.notEqual(s.source, c!.citation, `${s.path}: the second source is the primary source`);
  }
});

test("second source: an 'agrees' or 'same-issuer' quote shows the constant's own number", () => {
  const bad: string[] = [];
  for (const s of SECOND_CHECKS) {
    if (s.verdict !== "agrees" && s.verdict !== "same-issuer") continue;
    const v = constants.get(s.path)!.value;
    if (s.adds) {
      const sum = s.adds.reduce((a, b) => a + b, 0);
      if (sum !== v || !s.adds.every((n) => s.quote.includes(String(n)))) bad.push(`${s.path}=${v}: adds ${s.adds.join("+")}`);
      continue;
    }
    const forms = [String(v), String(v).replace(/^0\./, "."), `${v * 100}%`,
      ({ 1: "1 h", 3: "three", 6: "six", 8: "eight", 0.1: "10%" } as Record<number, string>)[v]].filter(Boolean) as string[];
    if (!forms.some((f) => s.quote.includes(f))) bad.push(`${s.path}=${v}: "${s.quote}"`);
  }
  assert.deepEqual(bad, []);
});

test("second source: every 'not-found', 'partly' or 'disagrees' entry explains itself; agreements carry a quote", () => {
  for (const s of SECOND_CHECKS) {
    if (s.verdict === "not-found") assert.equal(s.quote, "", s.path);
    else assert.ok(s.quote.length > 10, `${s.path} has no quote`);
    if (s.verdict === "partly" || s.verdict === "disagrees") assert.ok(s.note && s.note.length > 20, `${s.path} needs a note`);
  }
});

test("second source: all dose constants of status epilepticus, thrombolysis, snake bite, potassium and mannitol are covered", () => {
  const covered = new Set(SECOND_CHECKS.map((s) => s.path));
  const want = [...constants.keys()].filter((p) =>
    /^(statusEpilepticus|alteplase|tenecteplase|snakebite|fluids\.potassium)\./.test(p) || /^icp\.mannitol/.test(p));
  assert.deepEqual(want.filter((p) => !covered.has(p)), []);
});

test("second source: tenecteplase bands equal 0.25 mg/kg x band top, capped at 25 mg", () => {
  for (const b of K.tenecteplase.bands) {
    const top = Number.isFinite(b.toKg) ? b.toKg : Infinity;
    const expect = Math.min(K.tenecteplase.mgPerKg.value * top, K.tenecteplase.maxMg.value);
    assert.equal(b.mg.value, expect, `band ${b.fromKg}-${b.toKg}`);
  }
});

test("second source: the open flags are the known ones", () => {
  const flags = secondSourceFlags().map((s) => `${s.path}:${s.verdict}`).sort();
  assert.deepEqual(flags, [
    "acidBase.acidemiaPh:disagrees",
    "acidBase.alkalemiaPh:disagrees",
    "acidBase.metAcidHco3:disagrees",
    "acidBase.metAlkHco3:disagrees",
    "acidBase.metAlkSlope:partly",
    "acidBase.respAcidAcute:partly",
    "acidBase.respAcidChronic:partly",
    "acidBase.respAcidPco2:disagrees",
    "acidBase.respAlkAcute:disagrees",
    "acidBase.respAlkChronic:partly",
    "bmi.indiaObese:partly",
    "fluids.sodium.bolus3pctMin:disagrees",
    "fluids.sodium.bolus3pctMl:disagrees",
    "fluids.sodium.bolusTargetRise:partly",
    "fluids.sodium.firstDayLimit:disagrees",
    "fluids.sodium.mildLow:disagrees",
    "fluids.sodium.moderateLow:disagrees",
    "fluids.sodium.nacl5:partly",
    "meld3.max:partly",
    "osmolality.gapThreshold:partly",
    "snakebite.adrenalineChildMgPerKg:partly",
    "statusEpilepticus.midazolamImAdultMinKg:partly",
    "statusEpilepticus.phenytoinChildRateMgKgMin:partly",
    "statusEpilepticus.phenytoinMgPerKg:disagrees",
  ]);
});

test("second source: status epilepticus shows the phenytoin disagreement and the 40 kg boundary", () => {
  const r = calculate("status-epilepticus", { weightKg: 40, ageYears: 30 });
  const codes = r.warnings.map((w) => w.code);
  assert.ok(codes.includes("phenytoin-dose-sources-differ"));
  assert.ok(codes.includes("midazolam-40kg-boundary"));
  const r2 = calculate("status-epilepticus", { weightKg: 70, ageYears: 30 });
  assert.ok(!r2.warnings.some((w) => w.code === "midazolam-40kg-boundary"));
});

test("second source: summary counts", () => {
  const by: Record<string, number> = {};
  for (const s of SECOND_CHECKS) by[s.verdict] = (by[s.verdict] ?? 0) + 1;
  console.log(`# second-source check: ${SECOND_CHECKS.length} of ${constants.size} constants checked`, JSON.stringify(by));
  assert.ok(SECOND_CHECKS.length > 0);
});

test("second source: ABG says when a value sits between UCSF's and MSD's cut-offs", () => {
  const between = calculate("abg", { ph: 7.36, pco2: 41, hco3: 23 });
  const w = between.warnings.find((x) => x.code === "cutoffs-differ");
  assert.ok(w, "expected cutoffs-differ");
  assert.match(w!.message, /pH 7\.36/); assert.match(w!.message, /HCO3 23/); assert.match(w!.message, /pCO2 41/);
  const clear = calculate("abg", { ph: 7.25, pco2: 30, hco3: 13 });
  assert.ok(!clear.warnings.some((x) => x.code === "cutoffs-differ"));
  const normal = calculate("abg", { ph: 7.40, pco2: 40, hco3: 24.5 });
  assert.ok(!normal.warnings.some((x) => x.code === "cutoffs-differ"));
});

test("second source: severe hyponatraemia shows both the ESE and the MSD bolus", () => {
  const r = calculate("sodium-correction", { serumNa: 118, weightKg: 70, patientGroup: "adult male", infusate: "3% sodium chloride (513)", severeSymptoms: true });
  const bolus = JSON.stringify(r.outputs);
  assert.match(bolus, /150 ml of 3% saline over 20 minutes/);
  assert.match(bolus, /MSD gives 100 ml over 15 minutes/);
});
