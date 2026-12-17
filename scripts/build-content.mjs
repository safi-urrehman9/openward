#!/usr/bin/env node
// Compiles the reference content (content/drugs/*.json + verification/evidence/doses/*.json) into a typed
// module the app and the connector both read: src/modules/clinical/drugs/data.ts.
// The dose verdicts are recomputed here with the same checker the release gate uses, so a page can never
// show a stale "agree". Disagreements and single-source doses are carried through as held: no value is
// chosen for them. The build fails if a page or fact breaks the project rules (unreviewed label, sources
// with dates and https links, evidence present).
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkFact } from "../verification/scripts/cross-check-doses.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = join(root, "content", "drugs");
const evidenceDir = join(root, "verification", "evidence", "doses");
const out = join(root, "src", "modules", "clinical", "drugs", "data.ts");

const errors = [];
const need = (cond, msg) => { if (!cond) errors.push(msg); };
const https = (u) => typeof u === "string" && /^https:\/\//.test(u);
const isDate = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
const strList = (x) => Array.isArray(x) && x.every((s) => typeof s === "string");
const review = (r, where) => {
  need(r && ["unreviewed", "signed"].includes(r.status), `${where}: review.status must be unreviewed or signed`);
  if (r?.status === "signed") need(r.reviewer && isDate(r.date), `${where}: signed without reviewer and date`);
  return { status: r?.status ?? "unreviewed", reviewer: r?.reviewer ?? null, date: r?.date ?? null };
};

const files = readdirSync(contentDir).filter((f) => f.endsWith(".json")).sort();
const drugs = [];
for (const f of files) {
  const d = JSON.parse(readFileSync(join(contentDir, f), "utf8"));
  const where = `content/drugs/${f}`;
  need(d.id === f.replace(/\.json$/, ""), `${where}: id must match the file name`);
  need(/^[a-z0-9-]{2,40}$/.test(d.id ?? ""), `${where}: bad id`);
  need(d.boxedWarning === null || typeof d.boxedWarning === "string", `${where}: boxedWarning must be text or null`);
  for (const k of ["name", "class", "disclaimer", "wording", "maxDose", "hepatic"]) need(typeof d[k] === "string", `${where}: ${k} must be text`);
  for (const k of ["routes", "adult", "paediatric", "renal", "contraindications", "keyWarnings", "flags"]) need(strList(d[k]), `${where}: ${k} must be a list of text`);
  need(isDate(d.sourceCheckedOn), `${where}: sourceCheckedOn date missing`);
  need(/unreviewed/i.test(d.disclaimer ?? "") || d.review?.status === "signed", `${where}: disclaimer must say unreviewed until signed`);
  need(Array.isArray(d.citations) && d.citations.length >= 2, `${where}: needs at least two citations`);
  for (const c of d.citations ?? []) need(c.id && c.title && c.publisher && https(c.url) && isDate(c.accessed), `${where}: citation ${c.id} incomplete`);
  const evPath = join(evidenceDir, `${d.id}.json`);
  need(existsSync(evPath), `${where}: no evidence file verification/evidence/doses/${d.id}.json`);
  const ev = existsSync(evPath) ? JSON.parse(readFileSync(evPath, "utf8")) : { facts: [] };
  need(Array.isArray(ev.facts) && ev.facts.length > 0, `${where}: evidence has no dose facts`);
  const facts = (ev.facts ?? []).map((fact) => {
    const fw = `${d.id}/${fact.id}`;
    const chk = { ...checkFact(fact) };
    // Stricter than the gate on purpose: "agree" only when every source gives the same fields. If one
    // source has a number the others leave out (e.g. a range low end, an interval), the match is partial
    // and the fact is held for a doctor like a disagreement. Route alone is ignored.
    if (chk.status === "agree") {
      const F = ["amount", "amountLow", "amountHigh", "max", "maxDaily", "intervalHours", "durationDays", "unit", "per"];
      const vals = (fact.sources ?? []).filter((s) => s.value);
      const missing = F.filter((k) => vals.some((v) => v.value[k] != null) && vals.some((v) => v.value[k] == null));
      if (missing.length) { chk.status = "partial"; chk.diffs = missing.map((k) => `${k}: given by ${vals.filter((v) => v.value[k] != null).map((v) => v.publisher).join(", ")} only`); }
    }
    for (const s of fact.sources ?? []) need(s.retrieved && isDate(s.retrieved) && https(s.url), `${fw}: source ${s.id} needs a retrieved date and an https link`);
    return {
      id: fact.id, population: fact.population ?? "", status: chk.status, diffs: chk.diffs, independentSources: chk.independentSources,
      review: review(fact.review, fw),
      sources: (fact.sources ?? []).map((s) => ({ id: s.id, kind: s.kind, role: s.role, publisher: s.publisher, version: s.version ?? "", url: s.url, retrieved: s.retrieved, where: s.section ?? "", value: s.value ?? null })),
    };
  });
  drugs.push({
    id: d.id, name: d.name, class: d.class, routes: d.routes, review: review(d.review, where), disclaimer: d.disclaimer, sourceCheckedOn: d.sourceCheckedOn,
    wording: d.wording, boxedWarning: d.boxedWarning, adult: d.adult, paediatric: d.paediatric, maxDose: d.maxDose, renal: d.renal, hepatic: d.hepatic,
    contraindications: d.contraindications, keyWarnings: d.keyWarnings, flags: d.flags,
    citations: d.citations.map((c) => ({ id: c.id, kind: c.kind, title: c.title, publisher: c.publisher, edition: c.edition ?? "", url: c.url, accessed: c.accessed })),
    facts,
  });
}
if (errors.length) { console.error(`content: ${errors.length} problem(s)\n- ${errors.join("\n- ")}`); process.exit(1); }

const body = `// GENERATED by scripts/build-content.mjs from content/drugs and verification/evidence/doses. Do not edit by hand.
import type { DrugPage } from "./types.js";

export const DRUGS: readonly DrugPage[] = ${JSON.stringify(drugs)};
`;
const prev = existsSync(out) ? readFileSync(out, "utf8") : "";
if (prev !== body) writeFileSync(out, body);
const n = drugs.reduce((m, d) => { for (const f of d.facts) m[f.status] = (m[f.status] ?? 0) + 1; return m; }, {});
console.log(`content: ${drugs.length} drug pages, dose facts ${JSON.stringify(n)}${prev === body ? " (unchanged)" : ""}`);
