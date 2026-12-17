# Clinical review workflow

1. **Source**: a contributor adds or updates a Citation and the SourcedConstants, quoting the locator. Primary sources first (guideline, label, original paper); a secondary source is allowed only where it reproduces the primary table, and is labelled as such.
2. **Vectors**: the contributor adds test vectors from worked examples in the source, plus hand-computed values from the equation, computed outside the codebase.
3. **Engineering review**: tests, audits and types pass in CI.
4. **Second-source check** (docs/second-source-check.md, generated from src/modules/clinical/second-source.ts): each dose or limit is compared with a second source independent of its primary source, with the second source's own words; disagreements and partial matches are listed as open flags and shown as calculator warnings where they change a dose. This is a document check by the maintainers, not a clinical review.
5. **Clinical review**: a named clinician checks constants against the source, reads the warnings and limitations, and sets `review = {reviewer, date, status: "approved"}`. Until then the app shows "Not yet clinically reviewed".
5. **Release**: bump `DATA_VERSION`, add a CHANGELOG entry that lists every changed number with old and new value.
6. **Re-review trigger**: a new source edition, a reported discrepancy, or 12 months since last review.

Discrepancy reports (e.g. "your value differs from X") get a public issue, a test that reproduces it, and a written resolution citing the source.

## Open items for the first clinical review (data 2026.12.13-2)

Values the code holds that were **not** read in the primary source's own text (see `check` in `test/source-pins.ts`):
- **AES 2016 Figure 1 (16 values):** the figure is an image in PMC; doses were read in Stony Brook Medicine's reproduction of it. Read the figure in *Epilepsy Currents* 16(1):48-61.
- **Cockcroft-Gault (2 values), Sagie 1992 Framingham QTc (1), Rastegar 2007 delta-ratio cut-offs (2), KDIGO G-stage bounds:** read from the abstract or standard statements, not the full text.

Clinical judgement calls flagged in the output, not changed:
- **Phenobarbital:** AES gives 15 mg/kg with no maximum (1800 mg at 120 kg). Decide whether the app should cap it or dose by another weight.
- **Snake bite, children:** STG per-kg atropine (0.05 mg/kg), neostigmine (0.04 mg/kg) and adrenaline (0.01 mg/kg) exceed the adult dose above about 12, 37 and 50 kg. The app warns but does not cap.
- **Snake bite, neurotoxic infusion time:** the STG says both 30 minutes and 1 hour.
- **CURB-65 score 2:** the abstract's 3% is below score 1's 3.2%; check the paper's full-text table.
- **Engineering tolerances:** 20 ms QTc formula divergence warning and the 0.05 Henderson-Hasselbalch consistency check are our choices, not published values.
