#!/usr/bin/env node
// Pull the current US label for a drug from openFDA and pin it to its DailyMed SPL set id + version.
// Output: verification/evidence/labels/<drug>.json (raw sections + provenance + hash).
// The raw text is for extraction and audit only. OpenWard pages are written in our own words.
//
// Usage: node verification/scripts/fetch-label.mjs gentamicin [amikacin ...]
// Free APIs, no key needed: api.fda.gov (1k req/day/IP without key), dailymed.nlm.nih.gov.
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getJSON, writeJSON, sha256, today } from './lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const SECTIONS = [
  'boxed_warning', 'indications_and_usage', 'dosage_and_administration',
  'dosage_forms_and_strengths', 'contraindications', 'warnings_and_cautions',
  'use_in_specific_populations', 'pediatric_use', 'geriatric_use', 'renal_impairment',
];

export async function fetchLabel(drug) {
  const q = encodeURIComponent(`openfda.generic_name:"${drug}"`);
  const fda = await getJSON(`https://api.fda.gov/drug/label.json?search=${q}&limit=25`);
  if (!fda?.results?.length) return { drug, found: false };

  // Prefer the most recently effective label; keep the others' set ids so a human can pick.
  const labels = fda.results
    .map((r) => ({ r, eff: r.effective_time ?? '0' }))
    .sort((a, b) => b.eff.localeCompare(a.eff));
  const pick = labels[0].r;
  const setid = pick.set_id;

  const hist = await getJSON(`https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/${setid}/history.json`);
  const latest = hist?.data?.[0];

  const sections = Object.fromEntries(
    SECTIONS.filter((s) => pick[s]).map((s) => [s, pick[s].join('\n')]));
  return {
    drug,
    found: true,
    source: {
      kind: 'label',
      publisher: (pick.openfda?.manufacturer_name ?? ['unknown'])[0],
      id: `dailymed:${setid}`,
      setid,
      splVersion: latest?.spl_version ?? pick.version ?? null,
      effectiveTime: pick.effective_time ?? null,
      url: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}`,
      retrieved: today(),
      via: 'openFDA drug/label + DailyMed v2 history',
    },
    otherSetIds: labels.slice(1).map((l) => ({
      setid: l.r.set_id, manufacturer: l.r.openfda?.manufacturer_name?.[0], effective: l.eff })),
    sections,
    contentHash: sha256(JSON.stringify(sections)),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const drugs = process.argv.slice(2);
  if (!drugs.length) { console.error('usage: fetch-label.mjs <drug> [...]'); process.exit(2); }
  for (const d of drugs) {
    const out = await fetchLabel(d);
    writeJSON(resolve(here, `../evidence/labels/${d.toLowerCase().replace(/\s+/g, '-')}.json`), out);
    console.log(out.found ? `OK   ${d}  ${out.source.id} v${out.source.splVersion}` : `MISS ${d}`);
  }
}
