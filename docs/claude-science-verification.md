# Claude Science verification (formulas and citations)

Date: 2026-12-17. Nothing in `src/`, `test/` or any dose or formula was edited. Every finding below is reported, not fixed.

## What was run

Computation ran in recorded Claude Science kernel runs (python, project environment). Registry lookups used the PubMed connector tools.

1. `verification/scripts/export-engine-json.mjs` (new, read-only on app code) imports the compiled engine (`dist/src`) and the compiled vectors (`dist/test/vectors.js`) and writes JSON: engine outputs for all 261 vectors in `test/vectors.ts` (57 calculators), engine outputs for the 892 grid cases of `verification/scripts/formula-sweep.mjs`, and the 130-entry citation registry (`src/modules/clinical/citations*.ts`). Output: `verification/out/*.json`.
2. In Claude Science runs `run_75f51b96…`, `run_502qcvs6…` (python), the formulas were re-implemented from the published equations, written fresh in Python and not copied from `src/` or `verification/reference/reference.mjs`, and compared with the engine's raw (unrounded) outputs on every vector input and every grid input where the calculator has a closed-form equation.
3. Replay: the engine's rounded `value` compared with each vector's `expect` field.
4. Citations: all 83 PMIDs looked up in PubMed (title, first author, year, DOI, correction/retraction notices).

Tolerances: "exact" = relative difference <= 1e-6 on every comparison. "close" = every difference <= 1e-3 relative or <= 0.05 absolute. Anything else = mismatch.

## 1. Formula results

1769 output comparisons (165 from vector inputs, 1604 from grid inputs) across 22 calculators, 38 output fields.

| Verdict | Output fields | Comparisons |
|---|---|---|
| exact | 35 | 1705 |
| close | 2 | 45 |
| mismatch | 1 | 19 |

Replay of vector expectations (engine rounded value vs `expect`): 566 of 566 match.

| Calculator | Re-implemented from | Fields | Verdict |
|---|---|---|---|
| cockcroft-gault | Cockcroft & Gault 1976 | crcl | exact (171) |
| ckd-epi-2021 | Inker 2021 NEJM | egfr | exact (93) |
| bsa | Mosteller; DuBois & DuBois | both | exact (19 each) |
| bmi | weight/height^2 | bmi | exact (12) |
| qtc | Bazett, Fridericia, Framingham (QT + 154(1-RR)) | all 4 | exact (16 each) |
| corrected-sodium | Katz 1.6 and Hillier 2.4 per 100 mg/dL above 100 | both | exact (27 each), see note A |
| osmolal-gap | 2Na + glucose/18.016 + urea (BUN/2.801 or urea/6.006) | calculated, gap | close, max abs diff 0.0012 mOsm/kg (unit constants), see note B |
| aa-gradient | FiO2(Patm-47) - PaCO2/0.8 | alveolar, gradient, P/F | exact (58 each) |
| meld-na | UNOS 2016 MELD(i) and MELD-Na | score, meldI | exact (86 each) |
| meld-3 | Kim 2021 | score | exact (5) |
| free-water-deficit | TBW x (Na/target - 1) | tbwFraction, tbw, deficit | exact (27 each) |
| sodium-correction | Adrogue-Madias | tbw, change per litre | exact (366 each) |
| alteplase-stroke | 0.9 mg/kg, max 90, 10% bolus | 3 | exact (11 each) |
| tenecteplase-stroke | label weight bands | dose, volume | exact (16 each) |
| maintenance-fluids | Holliday-Segar (children up to 20 kg) | mlPerDay, mlPerHour | exact (8 each) |
| curb65, qsofa, cha2ds2-vasc, news2, perc, gcs | published point tables | score | exact (11, 3, 3, 5, 3, 3) |
| **corrected-calcium** | Payne 1973 and the 0.8 variant | adjusted | **mismatch, see finding 1 (resolved as a convention difference)** |

Not independently re-implemented in this pass (35 calculators, vectors only replayed): abcd2, abg, alvarado, aspects, bisap, burns-fluids, canadian-ct-head, centor, cha2ds2-va, child-pugh, egris, feverpain, four-score, glasgow-blatchford, has-bled, heart-score, hunt-hess, ich-score, icp-osmotherapy, lund-browder, mcisaac, megos, modified-fisher, mrs, nihss, potassium-infusion, qrs-axis, snakebite-asv, sofa, status-epilepticus, thrombolysis-checklist, timi-nstemi, wells-dvt, wells-pe, wfns. Points tables for many of these are pinned separately in `test/score-pins.ts`; I did not re-derive those.

### Finding 1: corrected calcium, engine 9.5 vs my 9.2 at Ca 8.0, albumin 2.5

- Engine: `adjusted = Ca - albumin + 4.0` (`src/modules/clinical/constants.ts`, `correctedCa.reference`). Ca 8.0, albumin 2.5 gives 9.5.
- My first-pass implementation used the common later form `Ca + 0.8 x (4.0 - albumin)`: 8.0 + 0.8 x 1.5 = 9.2. Differences up to 0.5 mg/dL across 14 of 19 comparisons (albumin 1.5 gives 0.5, albumin 5 gives 0.2 in the other direction). File: `verification/out/formula_mismatches.csv`.
- Source check: the PubMed abstract of Payne 1973 (PMID 4758544, 10.1136/bmj.4.5893.643) states: "Adjusted calcium = calcium - albumin + 4.0, where calcium is in mg/100 ml and albumin in g/100 ml." So the engine matches the primary source; my 0.8 form is the later convention (the MSD Manual states about 0.8 mg/dL per g/dL; the repo's `second-source.ts` records MSD as agreeing only on the 4.0 reference, which is accurate). Status: not a defect. Worth a clinician decision whether to also offer the 0.8 variant; no change made.

### Notes on how the comparison went (disclosed, not hidden)

- A. My first pass swapped the Hillier and Katz factor labels (my error: Hillier is 2.4, Katz is 1.6). Corrected before the final numbers. A second adjustment was made after seeing a diff: the engine floors the glucose excess at 100 mg/dL (no downward correction when glucose is under 100: 7 cases at glucose 5 mmol/L, 80 and 90 mg/dL). My re-implementation now floors the same way. The published equations are stated for hyperglycaemia, so this is a reasonable convention, but it was aligned after the fact and is a choice made by the app.
- B. Osmolal gap: constants for urea (6.006 vs 6.0) and glucose (18.016 vs 18) differ in the third decimal between conventions. Max absolute difference 0.0012. Not a finding.
- C. Two vector inputs were outside my implementation's scope (GCS with "NT" not testable; one osmolal vector without a measured value) and were skipped for those fields.

## 2. Citation check

The Crossref route (`verify_dois`) was refused by the sandbox proxy (403 "no rule allows this host") for all 77 DOIs, so DOIs were not resolved at Crossref. Instead every PMID was resolved in PubMed and the PubMed record's DOI compared with the registry DOI.

- Registry: 130 entries. 83 have a PMID (all 83 resolve in PubMed). 46 have neither PMID nor DOI (drug labels, web pages, national protocols, MSD/NICE/WHO pages, 2 historical papers Bazett 1920 and Fridericia 1920): these cannot be checked by identifier and are **unverified**, not suspect.
- Of the 77 DOIs, 76 sit on entries that also have a PMID and **all 76 match the PubMed DOI**. 1 DOI-only entry (`kdigo-2024-ckd`, 10.1016/j.kint.2023.10.018) is not in PubMed and could not be resolved: **unverified**.
- Titles: 81 of 83 match PubMed title. Two differences, both harmless: `merck-henderson-hasselbalch` (PMID 4898409) has a descriptive title naming the Merck calculator while the PMID is the Bleich 1969 paper it cites ("Computer evaluation of acid-base disorders"); `silbergleit-2011-rampart` has the title with "(methods)" appended.
- Years match PubMed, except `dubois-1916-bsa` (registry "1989 reprint", PubMed 1989, consistent) and the Merck web entry.
- Retraction: none of the 83 records carries a "Retracted Publication" type or retraction notice in PubMed. Retraction status in Crossref was not checked.
- Corrections published (PubMed lists a correction notice). These are **flagged**; I did not read the errata to see whether any touches a number the app uses:

| Registry id | PMID | Correction |
|---|---|---|
| mcisaac-2004-pharyngitis | 15069046 | JAMA 2005;294(21):2700 |
| little-2013-feverpain | 24114306 | BMJ 2018;360:k1068 |
| barber-2000-aspects | 10905241 | Lancet 2000;355(9221):2170 |
| teasdale-2014-gcs | 25030516 | Lancet Neurol 2014;13(9):863 |
| joglar-2023-af | 38033089 | Circulation 2024;149(1):e167; 149(9):e936; 149(24):e1413 |
| seymour-2016-qsofa | 26903335 | JAMA 2016;315(20):2237 |
| who-2004-asian-bmi | 14726171 | Lancet 2004;363(9412):902 |
| aha-2026-ais | 41582814 | Stroke 2026;57(8):e461 |
| doets-2022-megos | 34937789 | Neurology 2024;103(9):e209968 |
| al-khatib-2017-va | 29097296 | JACC 2018;72(14):1760 |
| spasovski-2014-hyponatraemia | 24569125 | Eur J Endocrinol 2014;171(1):X1 |

Per-entry results: `verification/out/citations_pubmed_check.csv` (80 of 83 records; the last 3 PMIDs, 20119550 Parsons 2009, 24569125 Spasovski 2014 and 3131498 WFNS 1988, were checked by hand against PubMed and match). This check confirms that an identifier is the paper named; it does not read papers or confirm that they say what the app claims. Registries read for notices: PubMed only.

## Files

- `verification/scripts/export-engine-json.mjs`
- `verification/out/engine-vectors.json`, `engine-grid.json`, `citations.json`
- `verification/out/formula_summary.csv`, `formula_comparisons_all.csv`, `formula_mismatches.csv`, `citations_pubmed_check.csv`
