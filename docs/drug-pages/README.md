# Antibacterial drug pages, batch 1 (34 drugs)

Unreviewed educational drafts, 17 Dec 2026. Wired into the app (#/drugs) and the connector (drug_info) in code 0.9.0; not deployed. `npm run content` rebuilds src/modules/clinical/drugs/data.ts; held doses show every source's number and no chosen value.

- Pages: `content/drugs/<id>.json`, our own wording, with citations, flags and `review.status: unreviewed`.
- Evidence: `verification/evidence/doses/<id>.json`, structured dose facts per source, verdict written by `cross-check-doses.mjs`.
- Review sheets: `REVIEW-batch1-part1.md` to `part4.md`, one row per fact with verdict and the fields compared.
- Generator: `sources.py`, `drugs1.py`..`drugs4.py`, `build.py`, `report.py` (run `BATCH=drugs1 python3 build.py <out>`).

Sources: US label on DailyMed (primary); UK SmPC on eMC or, for polymyxin B, a Health Canada monograph (second); NCDC NTG v2.0 Nov 2025 printed page from the 0.8.0 print-checked rows (second). Same-company US/UK labels share one publisher name so they count once. Clinicalcalc is not used. WHO AWaRe could not be reached from the build container.

The release gate fails on every disagreement by design: a doctor has to choose the value before release.
