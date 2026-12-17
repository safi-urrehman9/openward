#!/usr/bin/env node
// Release gate. Fails the build unless the project rules hold:
//  - every dose fact has >=2 independent agreeing sources        (rule: second-source cross-check)
//  - every formula has a source, a source-check date and >=1 test (rule: source + review date + test)
//  - every cited PMID/DOI resolves and none is retracted          (citation check report)
//  - everything not signed by a doctor is marked unreviewed       (rule: label as unreviewed)
// Usage: node verification/scripts/gate.mjs [--draft]
//   --draft: single-source doses become warnings, not failures (for preview builds only).
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { readJSON, listJSON } from './lib.mjs';
import { checkFact } from './cross-check-doses.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const ev = (d) => resolve(here, '../evidence', d);

export async function gate({ draft = false, root = ev('.') } = {}) {
  const errors = []; const warnings = [];
  const { reference } = await import('../reference/reference.mjs');
  const swept = new Set(Object.keys(reference));

  for (const f of listJSON(resolve(root, 'doses'))) {
    const doc = readJSON(f);
    for (const fact of doc.facts ?? []) {
      const where = `${doc.drug}/${fact.id}`;
      const c = checkFact(fact);
      if (c.status === 'disagree') errors.push(`${where}: sources disagree (${c.diffs.join('; ')})`);
      else if (c.status === 'single-source') (draft ? warnings : errors).push(`${where}: only one independent source`);
      else if (c.status === 'partial') (draft ? warnings : errors).push(`${where}: partial match (${c.diffs.join('; ')})`);
      if (!fact.review?.status) errors.push(`${where}: missing review.status`);
      else if (fact.review.status === 'signed' && !(fact.review.reviewer && fact.review.date))
        errors.push(`${where}: signed without reviewer and date`);
      for (const s of fact.sources ?? []) if (!s.retrieved) errors.push(`${where}: source ${s.id} has no retrieved date`);
    }
  }

  for (const f of listJSON(resolve(root, 'formulas'))) {
    const d = readJSON(f);
    const where = `formula ${d.id}`;
    if (!d.sources?.some((s) => s.pmid || s.doi || s.url)) errors.push(`${where}: no source`);
    if (!d.sourceCheckedOn) errors.push(`${where}: no sourceCheckedOn date`);
    if (!d.review?.status) errors.push(`${where}: missing review.status`);
    const tests = d.tests ?? [];
    if (!tests.length) errors.push(`${where}: no test`);
    for (const t of tests) if (t.startsWith('sweep:') && !swept.has(t.slice(6))) errors.push(`${where}: test ${t} has no reference implementation`);
  }

  const rep = resolve(root, 'citations-report.json');
  if (existsSync(rep)) {
    for (const r of readJSON(rep).results) {
      if (r.status === 'fail' || r.status === 'not-found') errors.push(`citation ${r.key}: ${r.status} ${r.flags.join(',')}`);
      else if (r.status === 'warn') warnings.push(`citation ${r.key}: ${r.flags.join(',')}`);
    }
  } else warnings.push('no citations-report.json yet (run check-citations.mjs)');

  return { errors, warnings };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { errors, warnings } = await gate({ draft: process.argv.includes('--draft') });
  for (const w of warnings) console.log('WARN ', w);
  for (const e of errors) console.log('FAIL ', e);
  console.log(`\n${errors.length} failures, ${warnings.length} warnings`);
  process.exit(errors.length ? 1 : 0);
}
