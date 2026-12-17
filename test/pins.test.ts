import { test } from "node:test";
import assert from "node:assert/strict";
import { allConstants, CITATIONS, K } from "../src/index.js";
import { PINS, TABLE_PINS } from "./source-pins.js";

const constants = new Map(allConstants().map((c) => [c.path, c.constant]));

test("pins: every sourced constant in the knowledge base has a hand-typed source pin", () => {
  const pinned = new Set(PINS.map((p) => p.path));
  const missing = [...constants.keys()].filter((p) => !pinned.has(p));
  assert.deepEqual(missing, [], `constants with no source pin: ${missing.join(", ")}`);
});

test("pins: no pin points at a constant that no longer exists, and no path is pinned twice", () => {
  const seen = new Set<string>();
  for (const p of PINS) {
    assert.ok(constants.has(p.path), `pin for unknown constant ${p.path}`);
    assert.ok(!seen.has(p.path), `duplicate pin ${p.path}`); seen.add(p.path);
  }
});

for (const p of PINS) {
  test(`pin: ${p.path} = ${p.value} (${p.citation}, ${p.check})`, () => {
    const c = constants.get(p.path)!;
    assert.ok(c, `no constant ${p.path}`);
    assert.equal(c.value, p.value, `knowledge base has ${c.value}, source says ${p.value}`);
    assert.equal(c.citation, p.citation, `knowledge base cites ${c.citation}, pin cites ${p.citation}`);
    assert.ok(CITATIONS[p.citation], `unknown citation ${p.citation}`);
    if (p.check === "read" || p.check === "secondary") {
      const shown = [String(p.value), String(p.value).replace(/^0\./, "."), String(Math.abs(p.value))];
      assert.ok(shown.some((s) => p.quote.includes(s)), `quote for ${p.path} does not contain ${p.value}: "${p.quote}"`);
    }
  });
}

test("pins: drug-label and guideline doses are not pinned to an institutional chart", () => {
  for (const { path, constant } of allConstants()) {
    const kind = CITATIONS[constant.citation].kind;
    if (/Mg|Vials|Ml|mgPer|bands/.test(path)) assert.notEqual(kind, "institutional-protocol", `${path} dose cites an institutional protocol`);
  }
});

test("pins: CURB-65 mortality table matches the paper's abstract", () => {
  assert.deepEqual([...K.curb65.mortalityPct], TABLE_PINS.curb65MortalityPct.value);
});

test("pins: KDIGO GFR categories match", () => {
  assert.deepEqual(K.ckdEpi2021.categories.map(([g, v]) => [g, v]), TABLE_PINS.kdigoGfrCategories.value);
});

test("pins: list of values still needing a clinician to read the primary source", () => {
  const open = PINS.filter((p) => p.check === "secondary" || p.check === "unread").map((p) => p.path);
  // Not a failure: printed so the review list in docs/review-workflow.md stays honest.
  console.log(`# ${open.length} of ${PINS.length} pinned values need a primary-source read by a clinician`);
  assert.ok(open.length < PINS.length);
});
