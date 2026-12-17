from sources import us, uk, ntg
from drugs1 import F, S
PMB_US = us("18daf0d1-b6f5-46f4-ab2f-01a594f3959c", "Hikma Pharmaceuticals USA", "Revised 9/2020; DailyMed 2022-04-28", "Polymyxin B for injection (Hikma)")
PMB_CA = dict(kind="label", id="hc-dpd:00026886", publisher="SteriMax Inc. (Health Canada product monograph)", version="Revised 28 Oct 2011", title="Polymyxin B for injection USP product monograph", url="https://pdf.hres.ca/dpd_pm/00026886.PDF", retrieved="2026-12-17", via="WebFetch of Health Canada DPD monograph PDF")
CMS_US = us("8ec7dc90-825c-422e-9f4b-c8ace9d93af5", "Xellia Pharmaceuticals USA", "DailyMed 2026-03-26", "Colistimethate for injection (Xellia)")
CMS_UK = uk("9664", "Teva UK", "Text revised 19/04/2023", "Colomycin 2 million IU powder for solution for injection, infusion or inhalation")
TGC_US = us("2ccdb48e-c14a-4eeb-348c-4920ccfd7465", "Pfizer (group)", "Revised 3/2025; DailyMed 2025-11-18", "Tygacil (tigecycline) for injection (Wyeth/Pfizer)")
TGC_UK = uk("100741", "Pfizer (group)", "Text revised 09/2025", "Tygacil 50 mg powder for solution for infusion")
DAP_US = us("1a7c9f52-7b58-49e9-93d7-5a26a7d1ef09", "Hikma Pharmaceuticals USA", "DailyMed 2022-04-29", "Daptomycin for injection (Hikma)")
DAP_UK = uk("100525", "Amarox Limited", "Text revised 20/10/2025", "Daptomycin 500 mg powder for solution for injection or infusion")
DRUGS = []

DRUGS.append(dict(id="polymyxin-b", name="Polymyxin B (injection)", cls="Polymyxin", routes=["IV","IM","intrathecal"], labels=[PMB_US, PMB_CA],
 facts=[
  F("iv-daily-mgkg", "adults and children, normal kidneys", [S(PMB_US,"primary",{"amountLow":15000,"amountHigh":25000,"unit":"units","per":"kg"},"15,000-25,000 units/kg/day IV"),S(PMB_CA,"second",{"amountLow":15000,"amountHigh":25000,"unit":"units","per":"kg"},"IV 15,000-25,000 units/kg/day")]),
  F("iv-max-daily", "adults", [S(PMB_US,"primary",{"max":25000,"unit":"units","per":"kg"},"Not over 25,000 units/kg/day"),S(PMB_CA,"second",{"max":25000,"unit":"units","per":"kg"},"Max 25,000 units/kg/day (and 2 million units/day)")]),
  F("ntg-fixed", "adults (NTG regimen)", [S(ntg(29),"primary",{"amountLow":750000,"amountHigh":1000000,"unit":"units","per":"dose","intervalHours":12},"15-20 lakh stat then 7.5-10 lakh q12h")], note="NTG uses fixed doses with a loading dose; labels give units/kg/day without a load. Not directly comparable (for 70 kg, NTG maintenance is about 21,000-29,000 units/kg/day)."),
 ],
 page=dict(adult=["IV: 15,000-25,000 units/kg/day (1 mg = 10,000 units), in 2 doses every 12 hours. No more than 25,000 units/kg/day (US, Health Canada). Health Canada also caps at 2 million units a day.","IM (not usually advised, painful): 25,000-30,000 units/kg/day split every 4-6 hours (US).","NTG: 15-20 lakh (1.5-2 million) units IV first, then 7.5-10 lakh units every 12 hours."],
  paediatric=["Children: same per-kg IV dose as adults.","Infants: up to 40,000 units/kg/day (US). Health Canada gives no IV/IM dose under 2 years.","Intrathecal under 2 years: 20,000 units once daily for 3-4 days (US)."],
  max="25,000 units/kg/day IV (and 2 million units a day, Health Canada).",
  renal=["Reduce from 15,000 units/kg downward in kidney impairment; no set table (US). Check kidney function before and during treatment."],
  hepatic="No hepatic guidance.",
  contraindications=["Past allergy to polymyxins. Health Canada adds myasthenia gravis."],
  warnings=["Kidney damage","Nerve toxicity (numbness, dizziness, weakness, vision changes)","Breathing paralysis from nerve-muscle blockade, especially after anaesthesia or muscle relaxants","Avoid other kidney- or nerve-toxic drugs"],
  boxed="US boxed warning (own words): give IM or intrathecal polymyxin B only to hospital inpatients under constant doctor supervision. Monitor kidney function and cut the dose in kidney damage; watch for nerve toxicity and breathing paralysis; avoid other nerve- or kidney-toxic drugs; safety in pregnancy not established."),
 flags=["Second source is a 2011 Health Canada monograph (polymyxin B has no UK SmPC). Old but independent.","NTG uses fixed doses with a loading dose; labels don't load. Not numerically compared.","Infant dose: US allows up to 40,000 units/kg/day; Health Canada gives none under 2 years.","Boxed warning re-read on DailyMed 17 Dec: opening confirmed (hospital-only, constant supervision)."]))

DRUGS.append(dict(id="colistimethate", name="Colistimethate sodium (colistin)", cls="Polymyxin", routes=["IV","IM","inhaled"], labels=[CMS_US, CMS_UK],
 facts=[
  F("adult-us-mgkg", "adults, normal kidneys (US units)", [S(CMS_US,"primary",{"amountLow":2.5,"amountHigh":5,"unit":"mg CBA","per":"kg"},"2.5-5 mg/kg/day colistin base activity")], note="UK and NTG dose in IU per day, not mg/kg. By the UK conversion (9 MIU = about 720 mg CBA), 9 MIU/day is about 10 mg CBA/kg/day at 70 kg, twice the US maximum."),
  F("adult-iu-daily", "adults, normal kidneys (IU)", [S(CMS_UK,"primary",{"amount":9000000,"unit":"IU","maxDaily":9000000},"9 MIU/day in 2-3 doses, 9 MIU load"),S(ntg(29),"second",{"amount":9000000,"unit":"IU","maxDaily":9000000},"9MU stat, then 4.5 MU q12h")]),
  F("renal-crcl-30-49", "CrCl 30-49", [S(CMS_US,"primary",{"amount":2.5,"unit":"mg CBA","per":"kg"},"2.5 mg/kg once or twice daily")], note="UK uses 5.5-7.5 MIU/day for CrCl 30-50: different units, not compared."),
 ],
 page=dict(adult=["US: 2.5-5 mg/kg/day of colistin base activity (CBA) in 2-4 doses, no more than 5 mg/kg/day.","UK and NTG: 9 million IU first (critically ill), then 9 million IU a day in 2-3 doses (NTG: 4.5 million IU every 12 hours).","Units trap: 1 million IU is about 80 mg CBA or 34 mg colistimethate (UK SmPC). Always check which unit a dose uses."],
  paediatric=["US: same mg/kg as adults, with close monitoring.","UK, 40 kg or less: 75,000-150,000 IU/kg/day in 3 doses, by lean body weight."],
  max="US: 5 mg CBA/kg/day with normal kidneys. UK: up to 12 MIU/day modelled but safety not established.",
  renal=["US (mg CBA/kg/day): CrCl 50-79, 2.5-3.8 in 2 doses; 30-49, 2.5 once or twice daily; 10-29, 1.5 every 36 hours.","UK (MIU/day, twice daily): CrCl 30-49, 5.5-7.5; 10-29, 4.5-5.5; under 10, 3.5."],
  hepatic="No data (UK); no US guidance.",
  contraindications=["Allergy to colistimethate. UK adds colistin and polymyxin B allergy."],
  warnings=["Kidney damage","Nerve toxicity and breathing arrest (nerve-muscle blockade)","Electrolyte and acid-base problems"], boxed=None),
 flags=["Dose units differ (mg CBA vs IU). By the UK's own conversion, UK/NTG daily doses are about twice the US maximum. A doctor must decide which standard the app shows.","US warnings list from the extraction is incomplete (old-format label)."]))

DRUGS.append(dict(id="tigecycline", name="Tigecycline", cls="Glycylcycline (tetracycline class)", routes=["IV"], labels=[TGC_US, TGC_UK],
 facts=[
  F("adult", "adults", [S(TGC_US,"primary",{"amount":50,"unit":"mg","per":"dose","intervalHours":12},"100 mg first, then 50 mg q12h"),S(TGC_UK,"context",{"amount":50,"unit":"mg","per":"dose","intervalHours":12},"4.2 same (same company)"),S(ntg(107),"second",{"amount":100,"unit":"mg","per":"dose","intervalHours":12},"200mg stat and 100mg IV BD")]),
  F("hepatic-child-c", "severe liver disease", [S(TGC_US,"primary",{"amount":25,"unit":"mg","per":"dose","intervalHours":12},"25 mg q12h"),S(TGC_UK,"context",{"amount":25,"unit":"mg","per":"dose","intervalHours":12},"4.2 25 mg q12h")]),
 ],
 page=dict(adult=["100 mg first, then 50 mg every 12 hours for 5-14 days (US and UK, same company).","NTG uses a double dose for resistant infections: 200 mg first, then 100 mg every 12 hours."],
  paediatric=["Only when nothing else works. 8-11 years: 1.2 mg/kg every 12 hours, no more than 50 mg a dose. 12-17 years: 50 mg every 12 hours. Not under 8."],
  max="Label: 50 mg every 12 hours after the first dose. NTG: 100 mg every 12 hours.",
  renal=["No change, including haemodialysis."],
  hepatic="Child-Pugh C: 100 mg first, then 25 mg every 12 hours.",
  contraindications=["Allergy to tigecycline. Possible cross-allergy with tetracyclines."],
  warnings=["Higher death rate than comparators","More deaths and lower cure in hospital pneumonia","Anaphylaxis","Liver injury","Pancreatitis","Clotting tests","Tooth staining and bone growth effects in children","C. difficile diarrhoea","Sepsis after bowel perforation","Tetracycline-class effects","Resistance"],
  boxed="US boxed warning (own words): an analysis of trials found more deaths from any cause with tigecycline than with comparator drugs. Use only when other options are not suitable."),
 flags=["US and UK labels are both Pfizer: UK is context only.","NTG high dose (100 mg every 12 h after 200 mg) is double the label dose.","US boxed warning text was cut off in the extraction after 'clinical trials'; our summary covers its known subject (mortality) and needs a re-read."]))

DRUGS.append(dict(id="daptomycin", name="Daptomycin", cls="Cyclic lipopeptide", routes=["IV"], labels=[DAP_US, DAP_UK],
 facts=[
  F("cssti", "adults, complicated skin infection", [S(DAP_US,"primary",{"amount":4,"unit":"mg","per":"kg","intervalHours":24},"4 mg/kg q24h"),S(DAP_UK,"second",{"amount":4,"unit":"mg","per":"kg","intervalHours":24},"4.2 4 mg/kg q24h")]),
  F("sab", "adults, S. aureus bacteraemia / right-sided endocarditis", [S(DAP_US,"primary",{"amount":6,"unit":"mg","per":"kg","intervalHours":24},"6 mg/kg q24h"),S(DAP_UK,"second",{"amount":6,"unit":"mg","per":"kg","intervalHours":24},"4.2 6 mg/kg q24h"),S(ntg(14),"second",{"amount":10,"unit":"mg","per":"kg","intervalHours":24},"10mg/kg IV OD (endocarditis)")]),
  F("renal-under-30-cssti", "CrCl under 30, skin infection", [S(DAP_US,"primary",{"amount":4,"unit":"mg","per":"kg","intervalHours":48},"4 mg/kg q48h"),S(DAP_UK,"second",{"amount":4,"unit":"mg","per":"kg","intervalHours":48},"4.2 4 mg/kg q48h")]),
  F("renal-under-30-sab", "CrCl under 30, bacteraemia", [S(DAP_US,"primary",{"amount":6,"unit":"mg","per":"kg","intervalHours":48},"6 mg/kg q48h"),S(DAP_UK,"second",{"amount":6,"unit":"mg","per":"kg","intervalHours":48},"4.2 6 mg/kg q48h")]),
  F("peds-cssti-12-17", "12-17 years, skin infection", [S(DAP_US,"primary",{"amount":5,"unit":"mg","per":"kg","intervalHours":24},"5 mg/kg q24h"),S(DAP_UK,"second",{"amount":5,"unit":"mg","per":"kg","intervalHours":24},"4.2 5 mg/kg q24h")]),
  F("peds-cssti-1-2", "1 to under 2 years, skin infection", [S(DAP_US,"primary",{"amount":10,"unit":"mg","per":"kg","intervalHours":24},"10 mg/kg q24h"),S(DAP_UK,"second",{"amount":10,"unit":"mg","per":"kg","intervalHours":24},"4.2 10 mg/kg q24h")]),
 ],
 page=dict(adult=["Complicated skin infection: 4 mg/kg once a day for 7-14 days.","S. aureus bloodstream infection including right-sided endocarditis: 6 mg/kg once a day for 2-6 weeks.","NTG endocarditis rows use 10 mg/kg once a day."],
  paediatric=["Skin infection, once daily: 12-17 years 5 mg/kg; 7-11 years 7 mg/kg; 2-6 years 9 mg/kg; 1 to under 2 years 10 mg/kg.","S. aureus bacteraemia: 12-17 years 7 mg/kg; 7-11 years 9 mg/kg; 1-6 years 12 mg/kg.","Not under 1 year (muscle and nerve effects in animal studies)."],
  max="Label doses go to 6 mg/kg/day in adults; NTG uses 10 mg/kg/day for endocarditis.",
  renal=["CrCl 30 or more: no change.","CrCl under 30, haemodialysis or CAPD: same dose every 48 hours (after dialysis on dialysis days).","Children with kidney impairment: not established."],
  hepatic="No change in mild to moderate disease; no data in severe.",
  contraindications=["Allergy to daptomycin."],
  warnings=["Anaphylaxis","Muscle damage and rhabdomyolysis (check CK weekly)","Eosinophilic pneumonia","DRESS","Interstitial nephritis","Peripheral neuropathy","Under 12 months: muscle and nerve effects","C. difficile diarrhoea","Persistent S. aureus bacteraemia","Less effective with moderate kidney impairment","False INR rise"], boxed=None),
 flags=["NTG endocarditis dose (10 mg/kg) is higher than both labels (6 mg/kg)."]))
