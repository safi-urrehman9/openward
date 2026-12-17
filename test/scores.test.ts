import { test } from "node:test";
import assert from "node:assert/strict";
import { CALCULATORS } from "../src/index.js";
import { itemPoints } from "../src/core/score.js";
import type { ScoreDef } from "../src/core/score.js";
import { SCORE_PINS, EDGE_PINS } from "./score-pins.js";

const byId = new Map(CALCULATORS.map((c) => [c.id, c]));

test("score pins: every calculator with a points table has a hand-typed pin, and every pin has a calculator", () => {
  const withTable = CALCULATORS.filter((c) => c.pointsTable).map((c) => c.id).sort();
  assert.deepEqual(withTable, Object.keys(SCORE_PINS).sort());
});

for (const [id, pin] of Object.entries(SCORE_PINS)) {
  test(`score pin: ${id} points table matches the hand-typed source table`, () => {
    const t = byId.get(id)?.pointsTable;
    assert.ok(t, `${id} has no points table`);
    const grouped: Array<[string, Array<number | null>]> = [];
    for (const r of t) {
      const last = grouped[grouped.length - 1];
      if (last && last[0] === r.item) last[1].push(r.points); else grouped.push([r.item, [r.points]]);
    }
    assert.deepEqual(grouped, pin);
  });
}

test("score options: a leading number in an option's text equals its points; untestable options carry no number", () => {
  for (const c of CALCULATORS.filter((x) => "__items" in x || x.id === "gcs")) for (const f of c.inputs) for (const o of f.options ?? []) {
    const row = c.pointsTable?.find((r) => r.choice === o);
    if (!row) continue;
    const lead = /^(-?\d+(?:\.\d+)?) /.exec(o);
    if (row.points === null) assert.equal(lead, null, `${c.id}: "${o}" is untestable but starts with a number`);
    else assert.ok(lead && Number(lead[1]) === row.points, `${c.id}: "${o}" scores ${row.points}`);
  }
});

// Band edges are checked on the score items directly, so the pins test the definitions, not a re-implementation.
test("band edges: each edge scores as typed by hand from the source", () => {
  for (const [id, item, value, pts] of EDGE_PINS) {
    const spec = byId.get(id)!;
    const items = (spec as unknown as { __items?: ScoreDef["items"] }).__items;
    assert.ok(items, `${id} does not expose its items`);
    const it = items.find((x) => x.name === item);
    assert.ok(it, `${id} has no item ${item}`);
    assert.equal(itemPoints(it, value), pts, `${id}.${item} = ${value}`);
  }
});

