import { test } from "node:test";
import assert from "node:assert/strict";
import { ANTIBIOTIC_GUIDE, GUIDE_CITATION, CITATIONS, NOT_CHECKED_WARNING, searchGuide, renderRow } from "../src/index.js";

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ");
const allLines = ANTIBIOTIC_GUIDE.flatMap((r) => [...r.firstLine, ...r.alternative].flatMap((o) => o.together.map((x) => ({ row: r.id, ...x }))));

test("guide cites a registered source", () => {
  assert.ok(CITATIONS[GUIDE_CITATION], `${GUIDE_CITATION} missing from citations`);
});

test("row ids are unique", () => {
  const ids = ANTIBIOTIC_GUIDE.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("every row either names a regimen or says no antimicrobial, never both", () => {
  for (const r of ANTIBIOTIC_GUIDE) {
    assert.ok(r.firstLine.length > 0 || r.none || r.regimenText, `${r.id}: no first line, no 'none' text and no printed regimen text`);
    if (r.none) assert.equal(r.firstLine.length + r.alternative.length, 0, `${r.id}: 'none' row also has drugs`);
    for (const o of [...r.firstLine, ...r.alternative]) assert.ok(o.together.length > 0, `${r.id}: empty option`);
  }
});

// Aliases where the printed text uses another name for the same drug.
const ALIAS: Record<string, string[]> = {
  "amoxicillin-clavulanate": ["amoxicillin-clavulan", "amoxicillin- clavulan", "amoxicillin with clavulan"],
  "cefoperazone-sulbactam": ["cefoperazone-sulbactam", "cefoperazone- sulbactam", "cefoperazone – sulbactam"],
  "piperacillin-tazobactam": ["piperacillin-tazobactam", "piperacillin- tazobactam"],
  "imipenem-cilastatin": ["imipenem-cilastatin", "imipenem- cilastatin", "imipenem -cilastatin"],
  "penicillin G": ["penicillin g", "crystalline penicillin", "penicillin crystalline"],
  vancomycin: ["vancomycin", "vancomcyin"],
  cotrimoxazole: ["cotrimoxazole", "co-trimoxazole", "trimethoprim- sulfamethoxazole"],
  "tetanus immunoglobulin": ["tetanus immunoglobulin", "tetanus immune globulin"],
  "cefalexin": ["cefalexin"],
};

test("each drug name appears in its own printed text", () => {
  const bad = allLines.filter((l) => !(ALIAS[l.drug] ?? [l.drug]).some((n) => norm(l.text).includes(n.toLowerCase())));
  assert.deepEqual(bad.map((l) => `${l.row}: '${l.drug}' not in '${l.text}'`), []);
});

// Lines the guideline prints with no dose or no frequency; each such row carries a flag saying so.
const PRINTED_WITHOUT_DOSE = new Set<string>([
  "Gatifloxacin eye drops", "Levofloxacin eye drops", "Besifloxacin eye drops",
  "Eye drop: Ciprofloxacin/Gentamicin QID (Antibiotics to be administered if evidence of secondary bacterial infection)", "Eye drop Moxifloxacin QID",
  "Tetracycline 1 % eye ointment", "Erythromycin 0.5 % eye ointment",
  "Meropenem", "Imipenem / Meropenem", "Foscarnet (if available) in case of treatment failure",
  "Intravitreal antibiotics: (Inj Vancomycin + Inj Ceftazidime) along with Systemic antibiotics",
  // Single intravitreal or intracameral injections (a procedure, not a schedule).
  "Intravitreal antibiotics: Vancomycin 1 mg/0.1 ml (0.1 ml) intravitreal with Ceftazidime 2.25 mg/0.1 mL (0.1 ml) /intravitreal Amikacin 0.4 mg/0.1 ml (0.1 ml); instead of Ceftazidime if Penicillin allergy.",
  "Intravitreal ceftazidime (2.25 mg/0.1 ml) And Intravitreal vancomycin (1 mg/0.1 ml)",
  "Intravitreal Piperacillin-tazobactam (250 µg/0.1 ml) repeated in 48 hours", "Intracameral Moxifloxacin 500 mcg/0.1 ml- in select cases",
  "Intravitreal antifungal therapy: Amphotericin B (5 micrograms/0.1 ml (0.1 ml)", "Voriconazole 100 micrograms/0.1 ml (0.1 ml)",
  "Valacyclovir/Acyclovir for 7 days", "Co-trimoxazole 15-20 mg/kg of TMP component in divided doses",
  // Topical burn agents, described in prose.
  "Silver sulfadiazine 1% water-soluble cream, is a combination of sulfadiazine and silver with antimicrobial efficacy lasting up to 24 hours.",
  "Silver nitrate (0.5% aqueous) is applied with occlusive dressings but does not penetrate eschar and it depletes electrolytes, and stains the local environment, broad spectrum, may cause methemoglobinemia",
  "Mupirocin is a topical treatment of choice for MRSA infections, Gram-positive microbes, and intranasal carriage, inhibits wound healing by a half-life of 2 days, should not be used for longer than 10 days to prevent development of resistance",
]);
// Lines that point to a dose printed in another row of the same table.
const CROSS_REFERENCE = /dose (as )?mentioned/i;

test("each drug line prints a dose (a number)", () => {
  // Topical lines are printed with no strength or frequency (flagged on their rows).
  const bad = allLines.filter((l) => !/^Topical/.test(l.text) && !PRINTED_WITHOUT_DOSE.has(l.text) && !CROSS_REFERENCE.test(l.text) && !/\d/.test(l.text));
  assert.deepEqual(bad.map((l) => `${l.row}: no number in '${l.text}'`), []);
});

test("drug lines are written as printed, not rewritten in our words", () => {
  // Our house style would write "every 8 hours"; the guideline prints q8h, BD, TDS, OD. A line with none of
  // the guideline's dosing marks is probably ours. Lines the guideline itself prints in words are listed.
  const printedInWords = new Set(["Daptomycin 10mg/kg every 24 hours", "Surgical debridement and Piperacillin-tazobactam 4.5g every 6 hours", "Meropenem 1g IV every 8 hours", "Itraconazole 200 mg per day orally for 14 days.", "Penicillin G benzathine 0.6 million {weight < 27 Kgs}, 1.2 million {>27Kgs} units IM as a single dose", "Fluconazole 6-12mg/kg (200-400 mg orally or IV on day 1 then 200 to 400 mg daily) for 2 weeks.", "Cefixime 20mg/kg/day for 10-14 days", "Azithromycin 20 mg /kg/ day for 7 days (maximum 1g/day)", "Azithromycin 20mg/kg/ day for 7 days for Inpatients",
    "Clotrimazole troches/ lozenges 10mg 4-5 per days for 7 days", "Fluconazole 100–150 mg (3 mg/kg for children) for 7 to 14 days",
    "Cephalexin (500mg three to four times a day) for 5 to 10 days depending on whether incision and drainage is performed",
    "Cephalexin 500 mg every 6 hours for 5 days", "Vancomycin 15 to 20 mg/kg/dose every 8 to 12 hours.",
    "Vancomycin 15 to 20 mg/kg/dose every 8 to 12 hours along with surgical debridement", "Meropenem 1g IV every 8 hours",
    "Inj Vancomycin 15-20 mg/kg/day every 8 to 12 hours.", "Itraconazole 100-200mg/day for 3 weeks", "Fluconazole 100-200mg/day for 1-2 weeks*",
    "Topical corticosteroids, antihistamines, phototherapy, and Itraconazole 100-200mg/day for 3 weeks",
    "Penicillin G 50000 units/kg IV 12 hrly"]);
  const bad = allLines.filter((l) => !printedInWords.has(l.text) && !PRINTED_WITHOUT_DOSE.has(l.text) && !CROSS_REFERENCE.test(l.text) && !/^Topical/.test(l.text)
    && !/q ?\d|\bBD\b|\bTDS\b|\bTID\b|\bOD\b|\bQID\b|hrly|\bstat\b|Stat|\bBID\b|\bdaily\b|\b\d+ ?h\b|\bsingle dose\b|\btimes (a|per|in a) day\b|\btwice\b|\bweekly\b|\bonce\b|\btimes (a|per) week\b|after every feed|per \d+ ?hrs|\b\d+ hr\b|\/day\b|per day\b|every \d+ hours/i.test(l.text));
  assert.deepEqual(bad.map((l) => `${l.row}: '${l.text}' has no printed frequency mark`), []);
});

test("shared lines keep the same printed text wherever they appear", () => {
  const byDrugDose = new Map<string, Set<string>>();
  for (const l of allLines) {
    const k = l.text;
    byDrugDose.set(k, (byDrugDose.get(k) ?? new Set()).add(l.drug));
  }
  for (const [text, drugs] of byDrugDose) assert.equal(drugs.size, 1, `'${text}' is tagged as two different drugs`);
});

test("checked rows name their printed page; summaries are never shown as quotes", () => {
  for (const r of ANTIBIOTIC_GUIDE) {
    if (r.verification === "checked") assert.ok(r.page && r.page > 0, `${r.id}: checked but no printed page`);
    const out = renderRow(r);
    for (const c of r.comments ?? []) {
      assert.ok(out.includes(`Guideline comment (our summary): ${c}`), `${r.id}: summary not labelled`);
      assert.ok(!out.includes(`Guideline note: ${c}`), `${r.id}: summary shown as a printed note`);
    }
  }
});

test("unchecked rows always carry the warning when rendered", () => {
  for (const r of ANTIBIOTIC_GUIDE) {
    const out = renderRow(r);
    if (r.verification !== "checked") assert.ok(out.includes(NOT_CHECKED_WARNING), `${r.id}: warning missing`);
    for (const f of r.flags) assert.ok(out.includes(f));
    for (const n of r.notes) assert.ok(out.includes(n));
  }
});

test("search finds rows by drug, condition and section", () => {
  assert.ok(searchGuide("cystitis").some((r) => r.id === "cystitis"));
  assert.deepEqual(searchGuide("nitrofurantoin").map((r) => r.id), ["cystitis"]);
  assert.ok(searchGuide("nitrofurantoin").some((r) => r.id === "cystitis"));
  assert.deepEqual(searchGuide("enteric fever").map((r) => r.id), ["enteric-uncomplicated", "enteric-complicated"]);
  assert.ok(searchGuide("meningitis").some((r) => r.id === "meningitis"));
  assert.equal(searchGuide("").length, ANTIBIOTIC_GUIDE.length);
  assert.equal(searchGuide("no such thing xyz").length, 0);
});

// Hand-checked against the extracted guideline text, so a later edit that changes a dose fails here.
const SPOT: Array<[string, string]> = [
  ["cystitis", "Nitrofurantoin 100 mg q12h for 5 days"],
  ["pyelonephritis", "Piperacillin-tazobactam 4.5g IV q6h for 7-10 days"],
  ["enteric-uncomplicated", "Azithromycin 20 mg /kg/ day for 7 days (maximum 1g/day)"],
  ["septic-shock-community", "Inj Teicoplanin 400mg IV q12h for 3 doses followed by 6-12mg/kg IV q24h"],
  ["meningitis", "Ceftriaxone 2g IV 12 h"],
  ["ie-native", "Penicillin G 4 million units IV 4th hrly for 4 weeks"],
  ["liver-abscess", "Metronidazole 750mg q8h (IV or oral)"],
  ["pharyngitis-high", "Amoxicillin 1g TDS for 5-7 days"],
  // Chapters 10-19, read against the November 2025 print (pages 60-118).
  ["osteomyelitis-hematogenous", "Inj Cloxacillin 2g q6h IV"],
  ["cap-ward", "Ceftriaxone 2g OD IV"],
  ["cap-opd", "Amoxicillin 1g q8h for 5-7 days"],
  ["tetanus", "Metronidazole 500 mg IV q6h for 7 to 10 days."],
  ["bite-mammal", "Amoxicillin-clavulanic acid 625mg q8h for 3 to 5 days"],
  ["fn-stable", "Piperacillin-tazobactam 4.5g IV q6h"],
  ["cdi", "Oral vancomycin 125mg QID"],
  ["vap-carbapenem", "Colistin 9MU IV stat, then 4.5 MU IV q12h"],
  ["neonatal-psbi", "Gentamicin; < 37 weeks PMA*: 5 mg/kg/dose IV q48h; 37 to <40 weeks PMA: 5 mg/kg/dose IV q36h; ≥40 weeks PMA: 5 mg/kg/dose IV q24h"],
];
test("spot-checked doses are unchanged", () => {
  for (const [id, text] of SPOT) {
    const r = ANTIBIOTIC_GUIDE.find((x) => x.id === id);
    assert.ok(r, id);
    assert.ok([...r.firstLine, ...r.alternative].some((o) => o.together.some((x) => x.text === text)), `${id}: '${text}' missing`);
  }
});

test("all 19 chapters of the guideline are in the guide", () => {
  const chapters = new Set(ANTIBIOTIC_GUIDE.map((r) => Number(r.chapter.split(".")[0])));
  for (let c = 1; c <= 19; c++) assert.ok(chapters.has(c), `chapter ${c} missing`);
});

test("rows with printed text instead of a drug line show that text", () => {
  const r = ANTIBIOTIC_GUIDE.find((x) => x.id === "osteomyelitis-chronic")!;
  assert.match(renderRow(r), /Regimen as printed: Empirical therapy as per guidelines for acute osteomyelitis\./);
});

test("known print problems carry a flag", () => {
  const flagged = (id: string, re: RegExp) => {
    const r = ANTIBIOTIC_GUIDE.find((x) => x.id === id);
    assert.ok(r, id);
    assert.ok(r.flags.some((f) => re.test(f)), `${id}: no flag matching ${re}`);
  };
  flagged("toxic-shock", /milligrams/);
  flagged("neonatal-superficial", /both read/);
  flagged("neonatal-tetanus", /6,000 IU/);
  flagged("endophthalmitis-postop", /240 mg/);
  flagged("cap-icu-pseudomonas", /no dose/);
  flagged("pcp", /Primaquine/);
  flagged("neonatal-psbi-hai", /every 4 hours/);
});

test("search reaches the new chapters", () => {
  assert.ok(searchGuide("neonatal").length >= 5);
  assert.ok(searchGuide("tetanus").some((r) => r.id === "neonatal-tetanus"));
  assert.ok(searchGuide("endophthalmitis").length >= 4);
});
