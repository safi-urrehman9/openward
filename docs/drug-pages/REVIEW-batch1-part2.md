# Antibacterial drug pages, batch 1 part 2 (drugs 11-20)

Status: **unreviewed educational drafts**, not checked by a doctor. Generated 2026-12-17. Nothing deployed.

Sources: US label (DailyMed, primary), UK SmPC (eMC) and NCDC NTG v2.0 Nov 2025 (printed page, from the 0.8.0 rows already read against print). Clinicalcalc is not used. Facts where sources disagree are flagged, not resolved.

Verdicts come from `verification/scripts/cross-check-doses.mjs`. 'Compared' lists the numeric fields the sources share; an agree on interval only is weak.

Totals: {'partial': 5, 'agree': 22, 'single-source': 9, 'disagree': 6}

## Amikacin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-daily-mgkg | partial | amount | intervalHours: given by NCDC/ICMR only |
| adult-max-daily | agree | maxDaily |  |
| neonate | agree | amount, intervalHours |  |
| renal-interval-multiplier | single-source | - | UK maintenance formula is an image on eMC; not read. |

Flags:
- Renal formula is single-source (UK formula not readable).
- Boxed warning re-read on DailyMed 17 Dec: opening sentence confirmed (ototoxicity and nephrotoxicity).

## Azithromycin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-3-5-day-course | agree | amount |  |
| sti-single | agree | amount |  |
| gonorrhoea-single | disagree | amountHigh, amountLow | emc:2276: amountLow: 2 vs 1 |
| peds-cap | single-source | - | UK tablet SmPC has no child dose. |

Flags:
- Gonorrhoea single dose: 2 g (US) vs 1 or 2 g (UK).
- Paediatric doses are US-only (UK tablet SmPC has none).

## Aztreonam

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-severe | partial | amount | intervalHours: given by NCDC/ICMR only |
| adult-max-daily | single-source | maxDaily |  |
| peds-usual | single-source | amount |  |

Flags:
- US and UK labels are both Bristol-Myers Squibb, so UK is context only. NTG is the independent source for 2 g severe dose; max and paediatric doses are single-source.
- Pregnancy: contraindicated in the UK SmPC, not in the US label.

## Ciprofloxacin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-lrti | agree | amountHigh, amountLow, intervalHours |  |
| adult-uti | agree | amountHigh, amountLow, intervalHours |  |
| peds-cuti | agree | amountHigh, amountLow, intervalHours, max |  |
| renal-crcl-30-50 | agree | amountHigh, amountLow, intervalHours |  |
| renal-crcl-under-30 | disagree | amountHigh, amountLow, intervalHours | emc:4346: intervalHours: 18 vs 24 |
| dialysis | agree | amountHigh, amountLow, intervalHours |  |

Flags:
- Renal: below CrCl 30 the interval is 18 h (US) vs 24 h (UK); the CrCl bands also differ (US 30-50 vs UK 30-60).
- US hepatic section not extracted.

## Doxycycline

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-day1 | agree | amount |  |
| adult-severe-daily | agree | maxDaily |  |
| peds-under-45kg-severe | agree | maxDaily |  |

Flags:
- US label is a 2019 repackager copy; a newer manufacturer label should replace it.
- Children under 8: US allows short courses for severe infection; UK says do not use.
- US warnings list was paraphrased by the extraction (old-format label).

## Ertapenem

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-daily | agree | amount, intervalHours |  |
| peds-3m-12y | single-source | amount, intervalHours, maxDaily |  |
| renal-severe | single-source | - | UK SmPC (same company) says not to use in severe renal impairment because data are inadequate. |

Flags:
- US and UK labels are from the same company (Merck/MSD), so the UK SmPC is context only. NTG is the independent source for the adult dose.
- Severe renal impairment: US gives 500 mg daily; UK says do not use. Same manufacturer, different regulators.
- Paediatric dose is single-source.

## Gentamicin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-daily-mgkg | partial | amountHigh | amountLow: given by Hospira (Pfizer), Wockhardt UK Ltd only |
| peds-child-daily | disagree | amountHigh, amountLow | emc:2394: amountLow: 6 vs 3; emc:2394: amountHigh: 7.5 vs 6 |
| renal-interval-multiplier | agree | amount |  |

Flags:
- Paediatric daily dose differs: 6-7.5 (US) vs 3-6 (UK) mg/kg/day.
- Once-daily dosing appears in NTG and the UK SmPC but not in the US label extraction.
- Boxed warning re-read on DailyMed 17 Dec: opening sentence confirmed (close observation because of potential toxicity).

## Imipenem-cilastatin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-susceptible | agree | amount, intervalHours |  |
| adult-max-daily | single-source | - |  |
| renal-crcl-30-59 | single-source | - |  |
| peds-3m-plus | single-source | - |  |

Flags:
- No independent second source for renal or paediatric doses: the UK eMC page found was Recarbrio (with relebactam), a different product, and the Primaxin SmPC page did not load.
- CrCl under 15 rule not confirmed word for word.

## Levofloxacin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-cap | agree | amount, intervalHours |  |
| adult-cuti | disagree | amount, intervalHours | emc:12153: amount: 750 vs 500; emc:12153: durationDays: 5 vs 7 |
| renal-20-49-500 | agree | amount, intervalHours |  |
| renal-10-19-500 | disagree | amount, intervalHours | emc:12153: amount: 250 vs 125; emc:12153: intervalHours: 48 vs 24 |

Flags:
- Complicated UTI: 750 mg x5 days (US) vs 500 mg x7-14 days (UK).
- Renal CrCl 10-19: US vs UK differ; UK table scrambled on eMC.
- US renal rows mapped to CrCl columns by the extraction from table order; HD/CAPD cells not returned.
- US label is a repackager copy (NuCare) of a 2019 text.
- No NTG systemic levofloxacin row; NTG lists only eye drops.

## Meropenem

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-ciai | partial | intervalHours | amount: given by Civica, NCDC/ICMR only; amountLow: given by Pfizer Limited only; amountHigh: given by Pfizer Limited only |
| adult-meningitis | agree | amount, intervalHours | US label lists meningitis for children only. |
| peds-meningitis | partial | amount, intervalHours | max: given by Civica only |
| peds-cssti | disagree | amountHigh, amountLow, intervalHours | emc:6731: amountHigh: 10 vs 20 |
| adult-max-daily | agree | maxDaily |  |
| renal-crcl-26-50 | agree | amount, intervalHours |  |
| renal-crcl-10-25 | agree | amount, intervalHours |  |
| renal-crcl-under-10 | agree | amount, intervalHours |  |

Flags:
- US contraindication wording beyond 'this product' was completed from usual wording in the extraction; our page summarises it in our own words.
- Paediatric skin dose: US 10 mg/kg; UK 10 or 20 mg/kg.
