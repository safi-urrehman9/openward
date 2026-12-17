# OpenWard verification (build-time only)

Unreviewed, educational. Nothing here runs in the live app; zero running cost.

## Sources and roles (`sources.json`)

| Source | Role | Reached via |
|---|---|---|
| DailyMed / openFDA labels | Core: doses, renal, boxed warnings | `scripts/fetch-label.mjs` (CI), skill `sci-chem-drug-research` |
| NCDC/ICMR NTG 2025 (PDF) | Core + second source | `sci-core-pdf-explore` on the PDF; `src/.../guides/antibiotics.ts` is our transcription, not a second source |
| WHO AWaRe book / EML | Second source for antibiotic doses | `sci-core-pdf-explore` |
| PubMed / PMC / Europe PMC | Formula papers, citation resolution, retractions | `scripts/check-citations.mjs` (CI), PubMed MCP, `citation-check`, `sci-bio-literature`, `sci-core-lit-review` |
| ChEMBL, PubChem/ChEBI, RxNorm | Enrichment only (ids, mechanism, class) | ChEMBL MCP, `sci-chem-small-molecules` |
| ClinicalTrials.gov | Learning pages only | Clinical Trials MCP |
| `sci-core-read-many` | Bulk extraction over labels | skill |
| bioRxiv / medRxiv | Never for doses or formulas | — |
| Clinicalcalc MCP | **Never**: it is OpenWard's own earlier connector | — |

## Checks

- `scripts/formula-sweep.mjs`: OpenWard's `calculate()` vs `reference/reference.mjs`, which was written from the original papers and labels, not from OpenWard's code. It runs over input grids that cover both unit systems and the branch boundaries. Needs `npx tsc -p tsconfig.json` first.
- `scripts/cross-check-doses.mjs`: a dose passes only when 2 or more independent sources agree exactly. Sources count as independent only if they differ in both publisher and document. Generic labels copying the same reference-listed drug count once (`rldSetId`).
- `scripts/check-citations.mjs`: checks every PMID/DOI resolves, the title matches, and the paper isn't retracted. It also flags corrections. It runs weekly in CI.
- `scripts/gate.mjs [--draft]`: the release gate. Each dose needs 2 sources. Each formula needs a source, `sourceCheckedOn` and a test. Each citation must be clean. Every fact carries `review.status`.
- `node --test verification/test/*.test.mjs`: tests for the checkers themselves. The fixtures use a fictional drug.

The container can't reach api.fda.gov, NCBI or EBI. So `fetch-label` and `check-citations` run in GitHub Actions (`.github/workflows/verify.yml`) or on the Mac.

## Result on 0.8.0 (2026-12-17)

`evidence/formula-sweep-0.8.0.json`: 14 calculators, 2,327 comparisons.

- **Exact (13):** Cockcroft-Gault, CKD-EPI 2021, BSA (Mosteller and DuBois), BMI, QTc (Bazett, Fridericia, Framingham), corrected calcium (Payne 1.0), corrected sodium (Katz, Hillier), A-a gradient and P/F, alteplase dose, Holliday-Segar, free-water deficit, Adrogué-Madias sodium correction, MELD-Na.
- **Close (1):** osmolal gap. OpenWard divided glucose by 18, while its own `si-units-urea` citation gives 18.016 (worst 0.03 mOsm/kg). **Fixed in 0.9.0:** it now uses 18.016; the sweep is exact for all 14.
- **Robustness:** unit enums accept only the micro sign `µ` (U+00B5). An AI client that sends Greek `μ` (U+03BC) gets a validation error. **Fixed in 0.9.0:** Greek mu is accepted in the core, the app and the connector schemas (test/drugs.test.ts).
