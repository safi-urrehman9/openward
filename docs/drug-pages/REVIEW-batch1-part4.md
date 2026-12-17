# Antibacterial drug pages, batch 1 part 4 (drugs 31-34)

Status: **unreviewed educational drafts**, not checked by a doctor. Generated 2026-12-17. Nothing deployed.

Sources: US label (DailyMed, primary), UK SmPC (eMC) and NCDC NTG v2.0 Nov 2025 (printed page, from the 0.8.0 rows already read against print). Clinicalcalc is not used. Facts where sources disagree are flagged, not resolved.

Verdicts come from `verification/scripts/cross-check-doses.mjs`. 'Compared' lists the numeric fields the sources share; an agree on interval only is weak.

Totals: {'single-source': 4, 'agree': 8, 'disagree': 2}

## Colistimethate sodium (colistin)

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult-us-mgkg | single-source | - | UK and NTG dose in IU per day, not mg/kg. By the UK conversion (9 MIU = about 720 mg CBA), 9 MIU/day is about 10 mg CBA/kg/day at 70 kg, twice the US maximum. |
| adult-iu-daily | agree | amount, maxDaily |  |
| renal-crcl-30-49 | single-source | - | UK uses 5.5-7.5 MIU/day for CrCl 30-50: different units, not compared. |

Flags:
- Dose units differ (mg CBA vs IU). By the UK's own conversion, UK/NTG daily doses are about twice the US maximum. A doctor must decide which standard the app shows.
- US warnings list from the extraction is incomplete (old-format label).

## Daptomycin

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| cssti | agree | amount, intervalHours |  |
| sab | disagree | amount, intervalHours | ntg-2025:p14: amount: 6 vs 10 |
| renal-under-30-cssti | agree | amount, intervalHours |  |
| renal-under-30-sab | agree | amount, intervalHours |  |
| peds-cssti-12-17 | agree | amount, intervalHours |  |
| peds-cssti-1-2 | agree | amount, intervalHours |  |

Flags:
- NTG endocarditis dose (10 mg/kg) is higher than both labels (6 mg/kg).

## Polymyxin B (injection)

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| iv-daily-mgkg | agree | amountHigh, amountLow |  |
| iv-max-daily | agree | max |  |
| ntg-fixed | single-source | - | NTG uses fixed doses with a loading dose; labels give units/kg/day without a load. Not directly comparable (for 70 kg, NTG maintenance is about 21,000-29,000 units/kg/day). |

Flags:
- Second source is a 2011 Health Canada monograph (polymyxin B has no UK SmPC). Old but independent.
- NTG uses fixed doses with a loading dose; labels don't load. Not numerically compared.
- Infant dose: US allows up to 40,000 units/kg/day; Health Canada gives none under 2 years.
- Boxed warning re-read on DailyMed 17 Dec: opening confirmed (hospital-only, constant supervision).

## Tigecycline

| Fact | Verdict | Compared | Detail |
|---|---|---|---|
| adult | disagree | amount, intervalHours | ntg-2025:p107: amount: 50 vs 100 |
| hepatic-child-c | single-source | amount, intervalHours |  |

Flags:
- US and UK labels are both Pfizer: UK is context only.
- NTG high dose (100 mg every 12 h after 200 mg) is double the label dose.
- US boxed warning text was cut off in the extraction after 'clinical trials'; our summary covers its known subject (mortality) and needs a re-read.
