#!/usr/bin/env node
// Second-source dose cross-check. For each fact in evidence/doses/<drug>.json, compares the
// structured value each source gives and sets fact.check = agree | disagree | single-source.
// Writes the verdict back into the file and prints a summary. Never edits the values.
//
// Independence rule: two sources count as independent only if they differ in BOTH
// publisher and document id. Two generic labels copying the same RLD text are one source.
// A connector that re-serves a guideline (e.g. Clinicalcalc antibiotic_guide -> NCDC NTG)
// must be cited as the guideline itself, and counts once.
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJSON, writeJSON, listJSON, today } from './lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const NUMERIC = ['amount', 'amountLow', 'amountHigh', 'max', 'maxDaily', 'intervalHours', 'durationDays'];
const CATEGORICAL = ['unit', 'per', 'route'];
const PARTIAL_FIELDS = [...NUMERIC, 'unit', 'per']; // route alone never makes a match partial

export function independent(a, b) {
  const pub = (s) => (s.publisher ?? '').toLowerCase().trim();
  const rld = (s) => s.rldSetId ?? s.setid ?? s.id;
  return pub(a) !== pub(b) && rld(a) !== rld(b) && a.id !== b.id;
}

export function compareValues(a, b, relTol = 0) {
  const diffs = [];
  for (const k of CATEGORICAL) if (a[k] != null && b[k] != null && a[k] !== b[k]) diffs.push(`${k}: ${a[k]} vs ${b[k]}`);
  for (const k of NUMERIC) {
    if (a[k] == null || b[k] == null) continue;
    const d = Math.abs(a[k] - b[k]);
    if (d > relTol * Math.max(Math.abs(a[k]), Math.abs(b[k]))) diffs.push(`${k}: ${a[k]} vs ${b[k]}`);
  }
  return diffs;
}

export function checkFact(fact) {
  const srcs = (fact.sources ?? []).filter((s) => s.value);
  const primary = srcs.find((s) => s.role === 'primary') ?? srcs[0];
  const others = srcs.filter((s) => s !== primary && independent(primary, s));
  if (!primary || !others.length) return { status: 'single-source', diffs: [], independentSources: srcs.length ? 1 : 0 };
  const diffs = others.flatMap((s) => compareValues(primary.value, s.value, fact.tolerance ?? 0)
    .map((d) => `${s.id}: ${d}`));
  if (diffs.length) return { status: 'disagree', diffs, independentSources: 1 + others.length };
  // Partial: every shared field matches, but one source gives a number or unit the other leaves out
  // (e.g. a range low end or an interval). Held like single-source: a warning in draft, a failure on release.
  const vals = [primary, ...others];
  const missing = PARTIAL_FIELDS.filter((k) => vals.some((s) => s.value[k] != null) && vals.some((s) => s.value[k] == null));
  if (missing.length) return { status: 'partial', diffs: missing.map((k) => `${k}: given by ${vals.filter((s) => s.value[k] != null).map((s) => s.publisher).join(', ')} only`), independentSources: 1 + others.length };
  return { status: 'agree', diffs, independentSources: 1 + others.length };
}

export function crossCheckFile(path) {
  const doc = readJSON(path);
  const rows = [];
  for (const fact of doc.facts ?? []) {
    fact.check = { ...checkFact(fact), checkedOn: today() };
    rows.push({ drug: doc.drug, fact: fact.id, ...fact.check });
  }
  writeJSON(path, doc);
  return rows;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2).length ? process.argv.slice(2) : listJSON(resolve(here, '../evidence/doses'));
  const rows = files.flatMap(crossCheckFile);
  for (const r of rows) console.log(`${r.status.padEnd(14)} ${r.drug}/${r.fact} ${r.diffs.join(' | ')}`);
  const counts = rows.reduce((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {});
  console.log('\n', counts);
  process.exit(rows.some((r) => r.status === 'disagree') ? 1 : 0); // partial and single-source are reported, not fatal here
}
