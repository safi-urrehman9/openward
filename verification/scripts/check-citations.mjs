#!/usr/bin/env node
// Verify every citation in the evidence files: does the PMID/DOI resolve, does the title match,
// and has the paper been retracted or corrected?
// Sources (free, no key): NCBI E-utilities esummary (pubtype "Retracted Publication",
// "Retraction of Publication"), Europe PMC REST (pubTypeList, commentCorrectionList).
// Usage: node verification/scripts/check-citations.mjs [--json] [--offline-cache path]
// Collects citations from evidence/doses/*.json and evidence/formulas/*.json.
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getJSON, readJSON, listJSON, writeJSON, argFlag, today } from './lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const ev = (d) => resolve(here, '../evidence', d);

export function collectCitations(files) {
  const seen = new Map();
  const add = (c, where) => {
    if (!c || (!c.pmid && !c.doi)) return;
    const key = c.pmid ? `pmid:${c.pmid}` : `doi:${c.doi.toLowerCase()}`;
    if (!seen.has(key)) seen.set(key, { key, ...c, usedIn: [] });
    seen.get(key).usedIn.push(where);
  };
  for (const f of files) {
    const doc = readJSON(f);
    for (const s of doc.sources ?? []) add(s, f);
    for (const fact of doc.facts ?? []) for (const s of fact.sources ?? []) add(s, `${f}#${fact.id}`);
  }
  return [...seen.values()];
}

const norm = (t) => (t ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export async function checkOne(c) {
  const out = { key: c.key, pmid: c.pmid ?? null, doi: c.doi ?? null, checked: today(), flags: [] };
  let pmid = c.pmid;
  if (!pmid && c.doi) {
    const epmc = await getJSON(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:%22${encodeURIComponent(c.doi)}%22&format=json&resultType=core`);
    pmid = epmc?.resultList?.result?.[0]?.pmid;
    if (!pmid) { out.flags.push('doi-not-in-pubmed'); out.status = 'unverified'; return out; }
    out.pmid = pmid;
  }
  const es = await getJSON(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${pmid}&retmode=json`);
  const rec = es?.result?.[pmid];
  if (!rec || rec.error) { out.status = 'not-found'; out.flags.push('pmid-does-not-resolve'); return out; }
  out.title = rec.title;
  out.pubtypes = rec.pubtype ?? [];
  if (c.title && !norm(rec.title).startsWith(norm(c.title).slice(0, 40))) out.flags.push('title-mismatch');
  if (out.pubtypes.some((p) => /retracted publication/i.test(p))) out.flags.push('RETRACTED');

  const epmc = await getJSON(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:${pmid}%20AND%20SRC:MED&format=json&resultType=core`);
  const r = epmc?.resultList?.result?.[0];
  const cc = r?.commentCorrectionList?.commentCorrection ?? [];
  if (cc.some((x) => /retraction in/i.test(x.type))) out.flags.push('RETRACTED');
  if (cc.some((x) => /(erratum|correction) in/i.test(x.type))) out.flags.push('corrected');
  if (cc.some((x) => /expression of concern/i.test(x.type))) out.flags.push('expression-of-concern');
  out.flags = [...new Set(out.flags)];
  out.status = out.flags.includes('RETRACTED') || out.flags.includes('title-mismatch') ? 'fail'
    : out.flags.length ? 'warn' : 'ok';
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const cites = collectCitations([...listJSON(ev('doses')), ...listJSON(ev('formulas'))]);
  const results = [];
  for (const c of cites) results.push({ ...(await checkOne(c)), usedIn: c.usedIn });
  writeJSON(ev('citations-report.json'), { generated: today(), results });
  if (argFlag(args, '--json')) console.log(JSON.stringify(results, null, 2));
  else for (const r of results) console.log(`${r.status.toUpperCase().padEnd(10)} ${r.key.padEnd(28)} ${r.flags.join(',')}`);
  process.exit(results.some((r) => r.status === 'fail' || r.status === 'not-found') ? 1 : 0);
}
