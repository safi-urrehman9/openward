# Antibacterial drug pages, batch 1 part 3 (drugs 21-30)

Status: **unreviewed educational drafts**, not checked by a doctor. Generated 2026-12-17. Nothing deployed.

Sources: US label (DailyMed, primary), UK SmPC (eMC) and NCDC NTG v2.0 Nov 2025 (printed page, from the 0.8.0 rows already read against print). Clinicalcalc is not used. Facts where sources disagree are flagged, not resolved.

Verdicts come from `verification/scripts/cross-check-doses.mjs`. 'Compared' lists the numeric fields the sources share; an agree on interval only is weak.

Totals: {'agree': 16, 'disagree': 8, 'partial': 2, 'single-source': 4}

## Cefepime

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-severe | agree | amount, intervalHours |  |
| adult-uti | agree | amountHigh, amountLow, intervalHours |  |
| peds-severe | agree | amount, intervalHours |  |
| renal-2g-q8-crcl-11-29 | agree | amount, intervalHours |  |
| renal-2g-q8-crcl-under-11 | agree | amount, intervalHours |  |

Flags:
- Renal band edges differ: US normal above CrCl 60, UK above 50. UK table scrambled on eMC; columns matched by order.
- NTG p49 prints 'Cefepime or Ceftazidime 2g IV OD': once daily looks unusual; check the print.

## Cefixime

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-daily-max | disagree | maxDaily | ntg-2025:p33: maxDaily: 400 vs 800 |
| peds-daily | disagree | amount | ntg-2025:p28: amount: 8 vs 20 |
| renal-under-20 | agree | maxDaily |  |

Flags:
- Daily dose: 400 mg (US, UK labels) vs 800 mg (NTG 400 mg BD). Children: 8 (US) vs 20 (NTG enteric fever) mg/kg/day.
- CrCl 21-59: US reduces; UK gives the normal dose.

## Clindamycin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-severe-daily | partial | amountHigh | amountLow: given by Pfizer (group) only |
| adult-max-daily | single-source | maxDaily |  |
| peds-daily | partial | - | amount: given by NCDC/ICMR only; amountLow: given by Pfizer (group) only; amountHigh: given by Pfizer (group) only |

Flags:
- US and UK labels are both Pfizer: UK is context only; NTG is the independent source.
- Paediatric low end: 20 (US) vs 15 (UK) mg/kg/day.
- US boxed warning text was cut off in the extraction; our summary needs a re-read.

## Co-trimoxazole (trimethoprim-sulfamethoxazole)

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-standard | agree | amount, intervalHours |  |
| pcp-treatment | disagree | amountHigh, amountLow | emc:11465: amountLow: 15 vs 20 |
| renal-15-30 | agree | amount |  |
| peds-daily | disagree | amount | emc:11465: amount: 8 vs 6 |

Flags:
- Pneumocystis treatment low end: 15 (US, NTG) vs 20 (UK) mg/kg/day.
- Paediatric daily dose: 8 (US) vs about 6 (UK) mg/kg trimethoprim.
- Minimum age: 2 months (US) vs 6 weeks (UK).

## Fosfomycin (oral)

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| cystitis-single | agree | amount |  |
| iv | single-source | - | No IV product in the US; UK IV SmPC not read. Single source. |

Flags:
- IV fosfomycin dose is NTG-only.
- Renal: UK sets a CrCl 10 limit; US label sets none.

## Linezolid

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult | agree | amount, intervalHours |  |
| peds | single-source | - | UK: not recommended under 18. |

Flags:
- US and UK labels are both Pfizer: UK is context only. NTG is the independent source for the adult dose.
- Paediatric dose is US-only; UK does not recommend under 18.
- US renal and hepatic text not reached (page truncated).

## Metronidazole

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| trich-single | agree | amount |  |
| anaerobic-adult | disagree | intervalHours | emc:12817: intervalHours: 6 vs 8; ntg-2025:p35: intervalHours: 6 vs 8 |
| amoebiasis-peds | agree | amountHigh, amountLow |  |
| max-daily | single-source | - |  |

Flags:
- Anaerobic adult dose interval differs: every 6 h (US) vs every 8 h (UK, NTG). Not directly comparable (weight-based vs fixed).
- Some US contraindications came from a paraphrased extraction; re-read before use.

## Moxifloxacin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult | agree | amount, intervalHours |  |

Flags:
- Severe liver disease: US says no change; UK contraindicates. Not a numeric fact, so the gate does not catch it.
- No NTG systemic moxifloxacin row (eye drops only).

## Nitrofurantoin (modified release)

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-uti | disagree | amount, intervalHours | ntg-2025:p39: durationDays: 7 vs 5 |
| renal-cutoff | disagree | amount | emc:102026: unit: mL/min (CrCl) vs mL/min (eGFR); emc:102026: amount: 60 vs 45 |

Flags:
- Course length: 7 days (US, UK) vs 5 days (NTG).
- Kidney cut-off: CrCl 60 (US) vs eGFR 45 (UK).

## Vancomycin (IV)

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-fixed | agree | amount, intervalHours |  |
| adult-mgkg | agree | amountHigh, amountLow | US label (Glenmark) gives a fixed 2 g/day instead. |
| loading | agree | amountLow | Only the low end is comparable: NTG gives 25 mg/kg, UK 25-30. |
| peds | disagree | amountHigh, amountLow, intervalHours | emc:15737: amountHigh: 10 vs 15 |

Flags:
- Dosing basis differs: fixed 2 g/day (US Glenmark) vs weight-based 15-20 mg/kg (UK, NTG).
- US extraction is from labels-raw.md (not a full JSON); renal anuric line needs a re-read.
