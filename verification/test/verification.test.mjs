// node --test verification/test/
// Fixtures use a fictional drug with made-up numbers. They test the checker, not medicine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkFact, independent } from '../scripts/cross-check-doses.mjs';
import { sweep } from '../scripts/formula-sweep.mjs';
import { reference } from '../reference/reference.mjs';
import { gate } from '../scripts/gate.mjs';
import { collectCitations } from '../scripts/check-citations.mjs';

const src = (o) => ({ role: 'second', kind: 'guideline', retrieved: '2026-12-17', ...o });
const primary = src({ role: 'primary', kind: 'label', id: 'dailymed:AAA', publisher: 'Maker A',
  value: { amount: 5, unit: 'mg', per: 'kg', intervalHours: 24, route: 'IV' } });

test('agree when an independent second source matches', () => {
  const r = checkFact({ sources: [primary, src({ id: 'ntg-2025:t1', publisher: 'NCDC',
    value: { amount: 5, unit: 'mg', per: 'kg', intervalHours: 24, route: 'IV' } })] });
  assert.equal(r.status, 'agree');
});

test('partial when one source gives a field the other leaves out (route ignored)', () => {
  const r = checkFact({ sources: [src({ ...primary, value: { amountLow: 3, amountHigh: 5, unit: 'mg', per: 'kg' } }),
    src({ id: 'ntg-2025:t1', publisher: 'NCDC', value: { amountHigh: 5, unit: 'mg', per: 'kg', route: 'IV' } })] });
  assert.equal(r.status, 'partial');
  assert.match(r.diffs[0], /amountLow: given by Maker A only/);
});

test('disagree on any numeric or unit difference', () => {
  const r = checkFact({ sources: [primary, src({ id: 'ntg-2025:t1', publisher: 'NCDC',
    value: { amount: 7, unit: 'mg', per: 'kg', intervalHours: 24 } })] });
  assert.equal(r.status, 'disagree');
  assert.match(r.diffs[0], /amount: 5 vs 7/);
});

test('generic label copying the same RLD is not independent', () => {
  const copy = src({ kind: 'label', id: 'dailymed:BBB', publisher: 'Maker B', rldSetId: 'AAA', value: primary.value });
  assert.equal(independent({ ...primary, setid: 'AAA' }, copy), false);
  assert.equal(checkFact({ sources: [{ ...primary, setid: 'AAA' }, copy] }).status, 'single-source');
});

test('sweep says exact when OpenWard matches the reference', async () => {
  const res = await sweep((calc, i) => reference[calc](i));
  assert.ok(Object.values(res).every((r) => r.verdict === 'exact'));
});

test('sweep catches the 0.8 calcium factor as diverging', async () => {
  const res = await sweep((calc, i) => calc === 'corrected-calcium'
    ? { adjusted: i.calcium + 0.8 * (4 - i.albumin) } : reference[calc](i));
  assert.equal(res['corrected-calcium'].verdict, 'diverges');
});

test('gate fails single-source doses, passes them as warnings in draft mode', async () => {
  const root = mkdtempSync(join(tmpdir(), 'ow-'));
  mkdirSync(join(root, 'doses')); mkdirSync(join(root, 'formulas'));
  writeFileSync(join(root, 'doses', 'fictional.json'), JSON.stringify({
    drug: 'fictionalmycin', facts: [{ id: 'adult', population: 'adult', sources: [primary], review: { status: 'unreviewed' } }] }));
  assert.equal((await gate({ root })).errors.length, 1);
  const d = await gate({ root, draft: true });
  assert.equal(d.errors.length, 0);
  assert.ok(d.warnings.some((w) => /only one independent source/.test(w)));
});

test('gate fails a formula with no test', async () => {
  const root = mkdtempSync(join(tmpdir(), 'ow-'));
  mkdirSync(join(root, 'doses')); mkdirSync(join(root, 'formulas'));
  writeFileSync(join(root, 'formulas', 'x.json'), JSON.stringify({ id: 'x', sources: [{ pmid: '1' }],
    sourceCheckedOn: '2026-12-17', review: { status: 'unreviewed' }, tests: [] }));
  assert.ok((await gate({ root })).errors.some((e) => /no test/.test(e)));
});

test('citations are collected and de-duplicated', () => {
  const root = mkdtempSync(join(tmpdir(), 'ow-'));
  const f = join(root, 'a.json');
  writeFileSync(f, JSON.stringify({ sources: [{ pmid: '1' }], facts: [{ id: 'k', sources: [{ pmid: '1' }, { doi: '10.1/X' }] }] }));
  const c = collectCitations([f]);
  assert.equal(c.length, 2);
  assert.equal(c.find((x) => x.key === 'pmid:1').usedIn.length, 2);
});
