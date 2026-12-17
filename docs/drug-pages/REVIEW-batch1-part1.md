# Antibacterial drug pages, batch 1 part 1 (drugs 1-10)

Status: **unreviewed educational drafts**, not checked by a doctor. Generated 2026-12-17. Nothing deployed.

Sources: US label (DailyMed, primary), UK SmPC (eMC) and NCDC NTG v2.0 Nov 2025 (printed page, from the 0.8.0 rows already read against print). Clinicalcalc is not used. Facts where sources disagree are flagged, not resolved.

Verdicts come from `verification/scripts/cross-check-doses.mjs`. 'Compared' lists the numeric fields the sources share; an agree on interval only is weak.

Totals: {'agree': 27, 'disagree': 15, 'single-source': 7, 'partial': 4}

## Amoxicillin-clavulanate (co-amoxiclav)

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-oral-q8h | agree | amount, intervalHours | NTG prints the combined tablet weight (625 mg). Reading it as 500 mg amoxicillin is our interpretation. |
| adult-oral-q12h | agree | amount, intervalHours |  |
| peds-oral-daily | disagree | - | emc:6544: amountLow: 40 vs 20; emc:6544: amountHigh: 45 vs 60 |
| renal-gfr-10-30 | agree | amountHigh, intervalHours |  |
| renal-gfr-under-10 | agree | amountHigh, intervalHours |  |
| adult-iv | single-source | - | No IV product in the US; UK IV SmPC not read yet. Single source. |

Flags:
- Strength notation differs: NTG prints combined tablet weight (625 mg, 1 g, 1.2 g); US and UK print the amoxicillin part. Matched by our interpretation.
- Paediatric range differs across sources; NTG's 90 mg/kg/day needs a high-dose suspension.
- The 'no 875 mg below GFR 30' line was seen in the older brand label, not confirmed in this generic label.
- IV dose is single-source (NTG) until a UK IV SmPC is read.

## Amoxicillin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-oral-q8h | disagree | amountHigh, amountLow, intervalHours | ntg-2025:p47: amountLow: 250 vs 1000; ntg-2025:p47: amountHigh: 500 vs 1000 |
| adult-oral-q12h | single-source | intervalHours | Different strengths: US 875 mg tablet; UK 750 mg to 1 g. Not the same regimen. |
| peds-oral-daily | disagree | amountHigh, amountLow | ntg-2025:p52: amountLow: 20 vs 25; ntg-2025:p52: amountHigh: 45 vs 50 |
| renal-gfr-10-30 | single-source | amountHigh, intervalHours |  |
| renal-gfr-under-10 | single-source | amountHigh, intervalHours |  |

Flags:
- US and UK labels are both from the Sandoz group, so the UK SmPC is not counted as independent of the US label. NTG is the independent source here.
- Paediatric daily range differs across all three sources (20-45 vs 40-90 vs 25-50 mg/kg/day).
- Adult top dose: US 500 mg every 8 h; UK and NTG 1 g every 8 h.

## Ampicillin (injection)

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-im-iv-respiratory | disagree | amountHigh, amountLow, intervalHours | emc:12892: amountLow: 250 vs 500 |
| adult-iv-serious | agree | amount, intervalHours | US label gives weight-based 150-200 mg/kg/day every 3-4 h for meningitis and septicaemia instead. |
| meningitis-mgkgday | disagree | amountHigh, amountLow | emc:12892: amountHigh: 200 vs 150 |
| renal | single-source | - | Neither label gives a renal table. UK says reduce dose or extend interval. |

Flags:
- UK SmPC dose table is scrambled on eMC; read the print version before relying on it.
- Neonatal US Table 3 not transcribed.
- No renal table in any source read. Needs a third source.

## Cefazolin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-severe-daily | agree | maxDaily |  |
| renal-crcl-11-34 | agree | intervalHours |  |
| renal-crcl-10-or-less | agree | amountHigh, amountLow |  |
| peds-daily | agree | amountHigh, amountLow, max |  |

Flags:
- NTG page 89 prints 'Cefazolin (1-2mg 8h)': mg looks like a print error for g. Not used as a source.
- US CrCl 35-54 row not extracted; page uses the UK row.
- Paediatric renal rows are UK-only.

## Ceftazidime

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-severe | agree | amount, intervalHours |  |
| adult-max-daily | disagree | maxDaily | emc:6346: maxDaily: 6 vs 9 |
| renal-crcl-31-50 | agree | amount, intervalHours |  |
| renal-crcl-16-30 | agree | amount, intervalHours |  |
| renal-crcl-6-15 | agree | amount, intervalHours |  |
| renal-crcl-under-5 | agree | amount, intervalHours |  |
| peds-max-daily | agree | maxDaily |  |
| neonate | partial | intervalHours | amount: given by Teligent Pharma only; amountLow: given by Wockhardt UK Ltd only; amountHigh: given by Wockhardt UK Ltd only |

Flags:
- Adult maximum: 6 g/day (US) vs 9 g/day in cystic fibrosis (UK).
- US label text dates from 2017. A newer US label (Tazicef, Hospira) exists and should replace it.
- Renal table identical in US and UK.

## Ceftriaxone

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-daily | partial | intervalHours | amount: given by NCDC/ICMR only; amountLow: given by Xellia Pharmaceuticals, Roche Products Limited only; amountHigh: given by Xellia Pharmaceuticals, Roche Products Limited only |
| adult-max-daily | agree | maxDaily |  |
| gonorrhoea-im | disagree | amount | ntg-2025:p42: amount: 250 vs 500 |
| peds-meningitis | partial | amount | maxDaily: given by Xellia Pharmaceuticals, Roche Products Limited only |
| peds-other | disagree | amountHigh, amountLow | emc:7932: amountHigh: 75 vs 80 |

Flags:
- Gonorrhoea dose: 250 mg (US label) vs 500 mg (NTG).
- Combined renal and hepatic cap: wording differs (US: both impaired; UK: CrCl under 10).
- US label is the Xellia generic of 2022; US quotes were browser-checked against print on 15 Dec.

## Cefuroxime

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-iv-range | partial | intervalHours | amount: given by NCDC/ICMR only; amountLow: given by Hikma Pharmaceuticals USA, Sandoz Pharmaceuticals d.d. only; amountHigh: given by Hikma Pharmaceuticals USA, Sandoz Pharmaceuticals d.d. only |
| adult-severe | disagree | amount, intervalHours | emc:14843: amount: 1.5 vs 0.75 |
| renal-crcl-10-20 | agree | amount, intervalHours |  |
| renal-crcl-under-10 | agree | amount, intervalHours |  |
| peds-iv-daily | disagree | amountHigh, amountLow | emc:14843: amountLow: 50 vs 30 |
| adult-oral | agree | amount, intervalHours |  |

Flags:
- Severe adult dose differs: 1.5 g every 6 h (US) vs 750 mg every 6 h or 1.5 g every 8 h (UK). UK table partly scrambled on eMC.
- Paediatric low end: 50 (US) vs 30 (UK) mg/kg/day.
- NTG page 58 gives 1.5 g every 12 h for one row; other rows give every 8 h.

## Cephalexin (cefalexin)

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-usual | agree | amount, intervalHours |  |
| adult-max-daily | agree | maxDaily |  |
| peds-daily | agree | amountHigh, amountLow |  |
| renal-crcl-15-29 | single-source | - | UK SmPC has no renal table. Single source. |

Flags:
- Renal table is US-only; UK gives only 'reduce if markedly impaired'.
- Dialysis: US says insufficient data; UK says max 500 mg/day.

## Benzathine penicillin G

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-strep-single | agree | amount |  |
| syphilis-early | agree | amount |  |
| syphilis-late | agree | amount, intervalHours |  |
| child-weight-band | disagree | amountHigh, amountLow | emc:11044: amountLow: 0.3 vs 0.6; ntg-2025:p17: amountLow: 0.3 vs 0.6 |
| congenital-syphilis | agree | amount |  |
| rf-prophylaxis-interval | disagree | intervalHours | emc:11044: intervalHours: 672 vs 504; ntg-2025:p17: intervalHours: 672 vs 504 |

Flags:
- Child weight band differs: 27 kg (US, NTG) vs 30 kg (UK); older-child dose 900,000 (US) vs 1.2 million (UK, NTG).
- Rheumatic fever prophylaxis interval differs: monthly (US) vs every 3 weeks (NTG) vs 3-4 weeks (UK).
- Renal adjustment is UK-only.

## Piperacillin-tazobactam

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-usual | disagree | amount, intervalHours | emc:6526: amount: 3.375 vs 4.5; emc:6526: intervalHours: 6 vs 8; ntg-2025:p36: amount: 3.375 vs 4.5 |
| adult-hap | agree | amount, intervalHours |  |
| renal-crcl-20-40 | disagree | amount, intervalHours | emc:6526: amount: 2.25 vs 4.5; emc:6526: intervalHours: 6 vs 8 |
| renal-crcl-under-20 | disagree | amount, intervalHours | emc:6526: amount: 2.25 vs 4.5; emc:6526: intervalHours: 8 vs 12 |
| peds-2-12y | single-source | - | US paediatric section not yet extracted. Single source. |

Flags:
- Usual adult dose differs across US, UK and NTG.
- Renal doses differ: US reduces each dose; UK keeps 4.5 g and lengthens the interval.
- US paediatric dosing not yet extracted; UK is the only paediatric source.
