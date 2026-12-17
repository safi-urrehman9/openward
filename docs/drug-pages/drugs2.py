from sources import us, uk, ntg
from drugs1 import F, S
MERO_US = us("b0075b72-c3cc-f844-e053-2a95a90a417f", "Civica", "DailyMed 2026-11-02", "Meropenem for injection (Civica)")
MERO_UK = uk("6731", "Pfizer Limited", "Text revised 03/2026", "Meronem IV 500 mg powder for solution for injection or infusion")
IMI_US = us("f41d8abd-7792-4918-1b93-bd83ea01955e", "Merck Sharp & Dohme", "Revised 5/2022; DailyMed 2024-07-05", "Primaxin (imipenem and cilastatin) for injection")
ERT_US = us("33f3b99b-fa82-42e0-26bf-f49891ae3d22", "Merck/MSD (group)", "Revised 2/2026", "Invanz (ertapenem) for injection")
ERT_UK = uk("1713", "Merck/MSD (group)", "Text revised 25/09/2025", "INVANZ 1 g powder for concentrate for solution for infusion (MSD UK)")
AZT_US = us("9a105eaf-ee77-4016-beeb-d425a5565db2", "Bristol-Myers Squibb (group)", "Revised 3/2023; DailyMed 2025-12-15", "Azactam (aztreonam) for injection (E.R. Squibb)")
AZT_UK = uk("3773", "Bristol-Myers Squibb (group)", "Text revised 12/01/2023", "Azactam 1 g and 2 g powder for solution for injection or infusion")
GEN_US = us("977180b3-a222-4282-d485-4a3217674305", "Hospira (Pfizer)", "Revised 10/2022; DailyMed 2026-05-20", "Gentamicin sulfate injection (Hospira)")
GEN_UK = uk("2394", "Wockhardt UK Ltd", "Text revised 02/04/2024", "Gentamicin 40 mg/ml solution for injection or infusion")
AMK_US = us("c0f57839-1c9b-49e5-8c7a-708e2d16495d", "Fresenius Kabi USA", "Revised 3/2023; DailyMed 2023-05-31", "Amikacin sulfate injection (Fresenius Kabi)")
AMK_UK = uk("14512", "hameln pharma ltd", "Text revised 17/07/2025", "Amikacin 250 mg/ml solution for injection/infusion")
AZM_US = us("db52b91e-79f7-4cc1-9564-f2eee8e31c45", "Pfizer", "Revised 7/2026", "Zithromax (azithromycin) tablets and oral suspension")
AZM_UK = uk("2276", "Milpharm (Aurobindo)", "Text revised 13/05/2026", "Azithromycin 500 mg film-coated tablets")
DOX_US = us("ee45d9e1-65f7-4c6e-87cd-c9afc8eb85c4", "Aphena Pharma (repackager)", "DailyMed 2019-12-26", "Doxycycline hyclate capsules (Aphena repackager)")
DOX_UK = uk("13082", "Waymade (Sovereign Medical)", "Text revised 17/03/2026", "Doxycycline 100 mg capsules")
CIP_US = us("3b3d22dc-df09-4910-8c9b-1204eeedbd68", "Hikma Pharmaceuticals USA", "Revised 10/2024; DailyMed 2026-10-06", "Ciprofloxacin tablets (Hikma)")
CIP_UK = uk("4346", "Sun Pharma UK", "Text revised 07/10/2026", "Ciprofloxacin 500 mg film-coated tablets")
LEV_US = us("05d179f5-b200-8597-e063-6394a90a10cc", "NuCare (repackager)", "Revised 1/2019; DailyMed 2025-03-04", "Levofloxacin tablets (NuCare repackager)")
LEV_UK = uk("12153", "Ipca Laboratories UK", "Text revised 05/2026", "Levofloxacin 500 mg film-coated tablets")
FQ_WARN = ["Disabling, possibly permanent reactions: tendon inflammation and rupture, nerve damage, CNS effects","Worsening of myasthenia gravis","Hypersensitivity","Liver injury","Aortic aneurysm and dissection","C. difficile diarrhoea","QT prolongation","Joint and musculoskeletal problems in children","Photosensitivity"]
AG_BOX = "US boxed warning (own words): needs close clinical watch because of toxicity. Can damage the kidneys and the inner ear and nerves (hearing loss, balance problems), and can block nerve-muscle transmission. Monitor kidney function, hearing and blood levels; avoid other kidney- or nerve-toxic drugs and strong diuretics. Can harm the unborn baby."
DRUGS = []

DRUGS.append(dict(id="meropenem", name="Meropenem", cls="Carbapenem (beta-lactam)", routes=["IV"], labels=[MERO_US, MERO_UK],
 facts=[
  F("adult-ciai", "adults", [S(MERO_US,"primary",{"amount":1,"unit":"g","per":"dose","intervalHours":8},"Complicated intra-abdominal 1 g q8h"),
     S(MERO_UK,"second",{"amountLow":0.5,"amountHigh":1,"unit":"g","per":"dose","intervalHours":8},"4.2 cIAI 500 mg or 1 g q8h"),
     S(ntg(35),"second",{"amount":1,"unit":"g","per":"dose","intervalHours":8},"1g IV q8h")]),
  F("adult-meningitis", "adults", [S(MERO_UK,"primary",{"amount":2,"unit":"g","per":"dose","intervalHours":8},"4.2 meningitis 2 g q8h"),
     S(ntg(18),"second",{"amount":2,"unit":"g","per":"dose","intervalHours":8},"2g IV q8h")], note="US label lists meningitis for children only."),
  F("peds-meningitis", "children 3 months and over", [S(MERO_US,"primary",{"amount":40,"unit":"mg","per":"kg","intervalHours":8,"max":2},"Meningitis 40 mg/kg q8h, up to 2 g"),
     S(MERO_UK,"second",{"amount":40,"unit":"mg","per":"kg","intervalHours":8},"4.2 40 mg/kg q8h"),
     S(ntg(24),"second",{"amount":40,"unit":"mg","per":"kg","intervalHours":8},"CNS dose table 40 mg/kg 8 hrly")]),
  F("peds-cssti", "children 3 months and over", [S(MERO_US,"primary",{"amountLow":10,"amountHigh":10,"unit":"mg","per":"kg","intervalHours":8},"cSSSI 10 mg/kg q8h, up to 500 mg"),
     S(MERO_UK,"second",{"amountLow":10,"amountHigh":20,"unit":"mg","per":"kg","intervalHours":8},"4.2 cSSTI 10 or 20 mg/kg q8h")]),
  F("adult-max-daily", "adults", [S(MERO_US,"primary",{"maxDaily":6,"unit":"g"},"Largest trial dose 2 g q8h"),S(MERO_UK,"second",{"maxDaily":6,"unit":"g"},"4.2 up to 2 g three times daily")]),
  F("renal-crcl-26-50", "adults, CrCl 26-50", [S(MERO_US,"primary",{"amount":1,"unit":"x unit dose","intervalHours":12},"Renal"),S(MERO_UK,"second",{"amount":1,"unit":"x unit dose","intervalHours":12},"4.2 renal")]),
  F("renal-crcl-10-25", "adults, CrCl 10-25", [S(MERO_US,"primary",{"amount":0.5,"unit":"x unit dose","intervalHours":12},"Renal"),S(MERO_UK,"second",{"amount":0.5,"unit":"x unit dose","intervalHours":12},"4.2 renal")]),
  F("renal-crcl-under-10", "adults, CrCl under 10", [S(MERO_US,"primary",{"amount":0.5,"unit":"x unit dose","intervalHours":24},"Renal"),S(MERO_UK,"second",{"amount":0.5,"unit":"x unit dose","intervalHours":24},"4.2 renal")]),
 ],
 page=dict(adult=["Complicated skin infection: 500 mg every 8 hours (1 g if Pseudomonas) (US).","Complicated intra-abdominal infection: 1 g every 8 hours (US; NTG agrees). UK: 500 mg or 1 g.","Meningitis and cystic fibrosis: 2 g every 8 hours (UK and NTG). Febrile neutropenia: 1 g every 8 hours (UK)."],
  paediatric=["3 months and over: skin 10 mg/kg (UK allows 20), intra-abdominal 20 mg/kg, meningitis 40 mg/kg, each every 8 hours.","Per-dose caps (US): 500 mg skin, 1 g intra-abdominal, 2 g meningitis. Over 50 kg: adult dose."],
  max="2 g every 8 hours (6 g a day).",
  renal=["CrCl 26-50: usual dose every 12 hours.","CrCl 10-25: half dose every 12 hours.","CrCl under 10: half dose every 24 hours.","Removed by haemodialysis: give after the session (UK)."],
  hepatic="No dose change.",
  contraindications=["Allergy to meropenem or other carbapenems, or anaphylaxis to any beta-lactam."],
  warnings=["Hypersensitivity","Severe skin reactions","Seizures","Valproate levels fall: breakthrough seizures","C. difficile diarrhoea","Resistance","Overgrowth","Low platelets","Impaired ability to drive or use machines"], boxed=None),
 flags=["US contraindication wording beyond 'this product' was completed from usual wording in the extraction; our page summarises it in our own words.","Paediatric skin dose: US 10 mg/kg; UK 10 or 20 mg/kg."]))

DRUGS.append(dict(id="imipenem-cilastatin", name="Imipenem-cilastatin", cls="Carbapenem + renal dehydropeptidase inhibitor", routes=["IV"], labels=[IMI_US],
 facts=[
  F("adult-susceptible", "adults, CrCl 90 or more", [S(IMI_US,"primary",{"amount":500,"unit":"mg","per":"dose","intervalHours":6},"500 mg q6h"),S(ntg(35),"second",{"amount":500,"unit":"mg","per":"dose","intervalHours":6},"500mg IV q6h")]),
  F("adult-max-daily", "adults", [S(IMI_US,"primary",{"maxDaily":4,"unit":"g"},"Not over 4 g/day")]),
  F("renal-crcl-30-59", "adults on 500 mg q6h, CrCl 30-59", [S(IMI_US,"primary",{"amount":300,"unit":"mg","intervalHours":6},"Table 3")]),
  F("peds-3m-plus", "children 3 months and over", [S(IMI_US,"primary",{"amountLow":15,"amountHigh":25,"unit":"mg","per":"kg","intervalHours":6},"15-25 mg/kg q6h")]),
 ],
 page=dict(adult=["Susceptible organisms: 500 mg every 6 hours or 1 g every 8 hours (US). NTG uses 500 mg every 6 hours, sometimes after a 1 g first dose.","Intermediate susceptibility: 1 g every 6 hours (US)."],
  paediatric=["3 months and over: 15-25 mg/kg every 6 hours (US).","4 weeks to 3 months: 25 mg/kg every 6 hours (US).","Children: no more than 4 g a day."],
  max="4 g a day.",
  renal=["Dose falls in steps as CrCl falls below 90. Example for the 500 mg every 6 h regimen: CrCl 60-89 gives 400 mg, 30-59 gives 300 mg, 15-29 gives 200 mg, each every 6 hours (US Table 3).","Below CrCl 15: not recommended unless dialysis starts within 48 hours (extraction note, re-read)."],
  hepatic="No hepatic dose guidance in the US label.",
  contraindications=["Allergy to any component."],
  warnings=["Hypersensitivity","Seizures","Valproate levels fall: breakthrough seizures","C. difficile diarrhoea","Resistance"], boxed=None),
 flags=["No independent second source for renal or paediatric doses: the UK eMC page found was Recarbrio (with relebactam), a different product, and the Primaxin SmPC page did not load.","CrCl under 15 rule not confirmed word for word."]))

DRUGS.append(dict(id="ertapenem", name="Ertapenem", cls="Carbapenem (beta-lactam)", routes=["IV","IM"], labels=[ERT_US, ERT_UK],
 facts=[
  F("adult-daily", "13 years and over", [S(ERT_US,"primary",{"amount":1,"unit":"g","per":"dose","intervalHours":24},"1 g once daily"),S(ERT_UK,"context",{"amount":1,"unit":"g","per":"dose","intervalHours":24},"4.2 1 g once daily (same company)"),S(ntg(35),"second",{"amount":1,"unit":"g","per":"dose","intervalHours":24},"1g IV q24h")]),
  F("peds-3m-12y", "children 3 months to 12 years", [S(ERT_US,"primary",{"amount":15,"unit":"mg","per":"kg","intervalHours":12,"maxDaily":1},"15 mg/kg twice daily, max 1 g/day"),S(ERT_UK,"context",{"amount":15,"unit":"mg","per":"kg","intervalHours":12,"maxDaily":1},"4.2 same")]),
  F("renal-severe", "adults, CrCl 30 or less", [S(ERT_US,"primary",{"amount":500,"unit":"mg","intervalHours":24},"500 mg daily")], note="UK SmPC (same company) says not to use in severe renal impairment because data are inadequate."),
 ],
 page=dict(adult=["1 g once a day IV or IM. Course 5-14 days depending on infection (US).","Colorectal surgery prophylaxis: 1 g IV once, 1 hour before incision."],
  paediatric=["3 months to 12 years: 15 mg/kg twice a day, no more than 1 g a day."],
  max="1 g a day.",
  renal=["US: CrCl 30 or less (and end-stage disease): 500 mg once a day. If given within 6 hours before haemodialysis, add 150 mg after the session.","UK: do not use in severe renal impairment or haemodialysis (not enough data)."],
  hepatic="No dose recommendation possible (US); no adjustment (UK).",
  contraindications=["Allergy to ertapenem or other carbapenems, or anaphylaxis to any beta-lactam."],
  warnings=["Hypersensitivity","Seizures","Valproate interaction","C. difficile diarrhoea","IM injection care (lidocaine diluent)","Resistance","Lab monitoring"], boxed=None),
 flags=["US and UK labels are from the same company (Merck/MSD), so the UK SmPC is context only. NTG is the independent source for the adult dose.","Severe renal impairment: US gives 500 mg daily; UK says do not use. Same manufacturer, different regulators.","Paediatric dose is single-source."]))

DRUGS.append(dict(id="aztreonam", name="Aztreonam", cls="Monobactam (beta-lactam)", routes=["IV","IM"], labels=[AZT_US, AZT_UK],
 facts=[
  F("adult-severe", "adults, severe infection", [S(AZT_US,"primary",{"amount":2,"unit":"g","per":"dose"},"2 g every 6 or 8 h"),S(AZT_UK,"context",{"amount":2,"unit":"g","per":"dose"},"4.2 2 g every 6 or 8 h (same company)"),S(ntg(18),"second",{"amount":2,"unit":"g","per":"dose","intervalHours":8},"Aztreonam IV 2g q8h")]),
  F("adult-max-daily", "adults", [S(AZT_US,"primary",{"maxDaily":8,"unit":"g"},"Max 8 g/day"),S(AZT_UK,"context",{"maxDaily":8,"unit":"g"},"4.2 max 8 g")]),
  F("peds-usual", "children", [S(AZT_US,"primary",{"amount":30,"unit":"mg","per":"kg"},"30 mg/kg every 6-8 h"),S(AZT_UK,"context",{"amount":30,"unit":"mg","per":"kg"},"4.2 30 mg/kg")]),
 ],
 page=dict(adult=["Urinary infection: 500 mg or 1 g every 8-12 hours.","Moderately severe infection: 1-2 g every 8-12 hours.","Severe or life-threatening infection, Pseudomonas: 2 g every 6-8 hours (NTG uses 2 g every 8 hours for brain abscess)."],
  paediatric=["30 mg/kg every 6-8 hours; up to 120 mg/kg a day (US). UK: 50 mg/kg every 6-8 hours for severe infection from age 2. No UK dose under 1 week old."],
  max="8 g a day.",
  renal=["CrCl 10-30: after a normal first dose, halve the dose.","CrCl under 10 (UK): normal first dose, then a quarter of it every 6-12 hours; in serious infection add an eighth after each haemodialysis session."],
  hepatic="US: half-life only slightly longer. UK: reduce by 20-25% for long-term use in cirrhosis.",
  contraindications=["Allergy to aztreonam. UK also lists pregnancy."],
  warnings=["Hypersensitivity","C. difficile diarrhoea"], boxed=None),
 flags=["US and UK labels are both Bristol-Myers Squibb, so UK is context only. NTG is the independent source for 2 g severe dose; max and paediatric doses are single-source.","Pregnancy: contraindicated in the UK SmPC, not in the US label."]))

DRUGS.append(dict(id="gentamicin", name="Gentamicin", cls="Aminoglycoside", routes=["IV","IM"], labels=[GEN_US, GEN_UK],
 facts=[
  F("adult-daily-mgkg", "adults, serious infection", [S(GEN_US,"primary",{"amountLow":3,"amountHigh":5,"unit":"mg","per":"kg"},"3 mg/kg/day, up to 5 mg/kg/day"),S(GEN_UK,"second",{"amountLow":3,"amountHigh":5,"unit":"mg","per":"kg"},"4.2 3-5 mg/kg/day"),S(ntg(41),"second",{"amountHigh":5,"unit":"mg","per":"kg"},"5 mg/kg daily IV")]),
  F("peds-child-daily", "children", [S(GEN_US,"primary",{"amountLow":6,"amountHigh":7.5,"unit":"mg","per":"kg"},"6-7.5 mg/kg/day"),S(GEN_UK,"second",{"amountLow":3,"amountHigh":6,"unit":"mg","per":"kg"},"4.2 1 year and over 3-6 mg/kg/day")]),
  F("renal-interval-multiplier", "renal impairment", [S(GEN_US,"primary",{"amount":8,"unit":"x serum creatinine (mg/dL) = hours"},"Interval = SCr x 8"),S(GEN_UK,"second",{"amount":8,"unit":"x serum creatinine (mg/dL) = hours"},"4.2 SCr (mg%) x 8")]),
 ],
 page=dict(adult=["Serious infections: 3 mg/kg/day in 3 doses every 8 hours; up to 5 mg/kg/day in 3-4 doses for life-threatening infection, cut back as soon as possible (US).","NTG uses 5 mg/kg once daily for many infections, and 1 mg/kg every 8 hours with other drugs for endocarditis."],
  paediatric=["Children: 6-7.5 mg/kg/day in 3 doses (US). UK: 3-6 mg/kg/day, once daily preferred.","Infants and neonates: 7.5 mg/kg/day in 3 doses (US). UK: 4.5-7.5 mg/kg/day after the first month.","Neonates 1 week old or less: 5 mg/kg/day in 2 doses (US). UK: 4-7 mg/kg once daily. NTG neonates: 5 mg/kg every 24-48 hours by postmenstrual age."],
  max="US: up to 5 mg/kg/day, only for life-threatening infection.",
  renal=["Lengthen the interval: hours between doses = serum creatinine (mg/dL) x 8 (US and UK agree). Or keep the interval and divide the dose by the serum creatinine (US).","Use blood levels to guide dosing."],
  hepatic="No hepatic dose guidance.",
  contraindications=["Allergy to gentamicin. UK also lists myasthenia gravis."],
  warnings=["Kidney damage","Hearing and balance damage, higher risk with certain mitochondrial DNA variants","Nerve-muscle blockade","Harm to the unborn baby"], boxed=AG_BOX),
 flags=["Paediatric daily dose differs: 6-7.5 (US) vs 3-6 (UK) mg/kg/day.","Once-daily dosing appears in NTG and the UK SmPC but not in the US label extraction.","Boxed warning re-read on DailyMed 17 Dec: opening sentence confirmed (close observation because of potential toxicity)."]))

DRUGS.append(dict(id="amikacin", name="Amikacin", cls="Aminoglycoside", routes=["IV","IM"], labels=[AMK_US, AMK_UK],
 facts=[
  F("adult-daily-mgkg", "adults and children, normal kidneys", [S(AMK_US,"primary",{"amount":15,"unit":"mg","per":"kg"},"15 mg/kg/day"),S(AMK_UK,"second",{"amount":15,"unit":"mg","per":"kg"},"4.2 15 mg/kg/day"),S(ntg(39),"second",{"amount":15,"unit":"mg","per":"kg","intervalHours":24},"15mg/kg IV OD")]),
  F("adult-max-daily", "heavier adults", [S(AMK_US,"primary",{"maxDaily":1.5,"unit":"g"},"Not over 1.5 g/day"),S(AMK_UK,"second",{"maxDaily":1.5,"unit":"g"},"4.2 not over 1.5 g")]),
  F("neonate", "newborns", [S(AMK_US,"primary",{"amount":7.5,"unit":"mg","per":"kg","intervalHours":12},"Load 10 mg/kg then 7.5 mg/kg q12h"),S(AMK_UK,"second",{"amount":7.5,"unit":"mg","per":"kg","intervalHours":12},"4.2 load 10 then 7.5 q12h")]),
  F("renal-interval-multiplier", "renal impairment", [S(AMK_US,"primary",{"amount":9,"unit":"x serum creatinine (mg/dL) = hours"},"Interval = SCr x 9")], note="UK maintenance formula is an image on eMC; not read."),
 ],
 page=dict(adult=["15 mg/kg/day, as 7.5 mg/kg every 12 hours or 5 mg/kg every 8 hours. Usually 7-10 days (US). UK and NTG also allow once daily.","UK: twice daily, not once daily, for endocarditis and febrile neutropenia."],
  paediatric=["Children: 15 mg/kg/day (US). UK, 4 weeks to 12 years: 15-20 mg/kg/day.","Newborns: 10 mg/kg first, then 7.5 mg/kg every 12 hours, infused over 1-2 hours."],
  max="1.5 g a day (US and UK).",
  renal=["Lengthen the interval: hours = serum creatinine (mg/dL) x 9 (US). Or divide the dose by the serum creatinine.","Avoid once-daily dosing below CrCl 20 (UK). Haemodialysis: about 5 mg/kg after each session (UK)."],
  hepatic="No hepatic dose guidance.",
  contraindications=["Allergy to amikacin. UK adds: past serious reaction to any aminoglycoside; sulfite allergy in people with asthma."],
  warnings=["Kidney damage","Hearing and balance damage, higher risk with certain mitochondrial DNA variants","Nerve-muscle blockade and breathing paralysis","Safety beyond 14 days not established"], boxed=AG_BOX.replace(" Can harm the unborn baby.","")+" Safety beyond 14 days is not established."),
 flags=["Renal formula is single-source (UK formula not readable).","Boxed warning re-read on DailyMed 17 Dec: opening sentence confirmed (ototoxicity and nephrotoxicity)."]))

DRUGS.append(dict(id="azithromycin", name="Azithromycin", cls="Macrolide", routes=["oral"], labels=[AZM_US, AZM_UK],
 facts=[
  F("adult-3-5-day-course", "adults, respiratory and skin", [S(AZM_US,"primary",{"amount":1.5,"unit":"g total course"},"500 mg day 1 then 250 mg days 2-5"),S(AZM_UK,"second",{"amount":1.5,"unit":"g total course"},"4.2 1,500 mg total"),S(ntg(33),"second",{"amount":1.5,"unit":"g total course"},"500mg OD for 3 days")]),
  F("sti-single", "adults, chlamydia / non-gonococcal urethritis", [S(AZM_US,"primary",{"amount":1,"unit":"g","per":"dose"},"Single 1 g"),S(AZM_UK,"second",{"amount":1,"unit":"g","per":"dose"},"4.2 1,000 mg"),S(ntg(42),"second",{"amount":1,"unit":"g","per":"dose"},"1g stat")]),
  F("gonorrhoea-single", "adults, gonococcal urethritis", [S(AZM_US,"primary",{"amountLow":2,"amountHigh":2,"unit":"g","per":"dose"},"Single 2 g"),S(AZM_UK,"second",{"amountLow":1,"amountHigh":2,"unit":"g","per":"dose"},"4.2 1,000 or 2,000 mg")]),
  F("peds-cap", "children, pneumonia", [S(AZM_US,"primary",{"amount":10,"unit":"mg","per":"kg"},"10 mg/kg day 1 then 5 mg/kg days 2-5")], note="UK tablet SmPC has no child dose."),
 ],
 page=dict(adult=["Pneumonia, throat (second line), skin: 500 mg on day 1, then 250 mg daily on days 2-5. Or 500 mg daily for 3 days (UK, NTG). Same 1.5 g total.","Sinusitis: 500 mg daily for 3 days (US).","Chlamydia and non-gonococcal urethritis: 1 g once. Gonorrhoea: 2 g once (US); UK allows 1 or 2 g."],
  paediatric=["Ear infection: 30 mg/kg once, or 10 mg/kg daily for 3 days.","Pneumonia: 10 mg/kg on day 1, then 5 mg/kg on days 2-5.","Throat infection: 12 mg/kg daily for 5 days (US).","NTG enteric fever rows use 20 mg/kg/day for 7 days (up to 1 g a day)."],
  max="No daily maximum in the US label; children over about 42 kg got the adult 500 mg a day in trials.",
  renal=["No US renal guidance in the extraction. UK: no change if GFR is 10 or more; caution below 10."],
  hepatic="US: not studied. UK: no change in Child-Pugh A or B; caution in C.",
  contraindications=["Allergy to azithromycin, erythromycin, any macrolide or ketolide.","Past jaundice or liver problems with azithromycin (US)."],
  warnings=["Hypersensitivity","Liver injury","Pyloric stenosis in infants","QT prolongation","Cardiovascular death","C. difficile diarrhoea","Worsening of myasthenia gravis","Resistance in STIs","Resistance"], boxed=None),
 flags=["Gonorrhoea single dose: 2 g (US) vs 1 or 2 g (UK).","Paediatric doses are US-only (UK tablet SmPC has none)."]))

DRUGS.append(dict(id="doxycycline", name="Doxycycline", cls="Tetracycline", routes=["oral","IV"], labels=[DOX_US, DOX_UK],
 facts=[
  F("adult-day1", "adults", [S(DOX_US,"primary",{"amount":200,"unit":"mg","per":"dose"},"200 mg day 1"),S(DOX_UK,"second",{"amount":200,"unit":"mg","per":"dose"},"4.2 200 mg day 1"),S(ntg(58),"second",{"amount":200,"unit":"mg","per":"dose"},"200mg on day 1")]),
  F("adult-severe-daily", "adults, severe infection", [S(DOX_US,"primary",{"maxDaily":200,"unit":"mg"},"100 mg every 12 h"),S(DOX_UK,"second",{"maxDaily":200,"unit":"mg"},"4.2 200 mg daily"),S(ntg(53),"second",{"maxDaily":200,"unit":"mg"},"100 mg q12h")]),
  F("peds-under-45kg-severe", "children under 45 kg, severe", [S(DOX_US,"primary",{"maxDaily":4.4,"unit":"mg","per":"kg"},"2.2 mg/kg q12h"),S(DOX_UK,"second",{"maxDaily":4.4,"unit":"mg","per":"kg"},"4.2 up to 4.4 mg/kg")]),
 ],
 page=dict(adult=["200 mg on day 1 (100 mg every 12 hours), then 100 mg a day.","More severe infections: 100 mg every 12 hours (200 mg a day) throughout."],
  paediatric=["Under 45 kg with severe or life-threatening infection (such as anthrax or Rocky Mountain spotted fever): 2.2 mg/kg every 12 hours, at any age (US).","Over 8 years and under 45 kg, less severe: 4.4 mg/kg on day 1 in 2 doses, then 2.2 mg/kg a day (US; UK limits this to ages 8-12 when other drugs can't be used).","45 kg or more: adult dose. UK: do not use under 8 years."],
  max="200 mg a day in adults; 4.4 mg/kg a day in children under 45 kg.",
  renal=["No change: does not build up in kidney failure (US and UK)."],
  hepatic="No dose guidance; UK advises caution.",
  contraindications=["Allergy to any tetracycline. UK also lists pregnancy and breastfeeding."],
  warnings=["Permanent tooth staining if used while teeth form (up to age 8)","C. difficile diarrhoea","Raised intracranial pressure","Harm to the unborn baby","Photosensitivity"], boxed=None),
 flags=["US label is a 2019 repackager copy; a newer manufacturer label should replace it.","Children under 8: US allows short courses for severe infection; UK says do not use.","US warnings list was paraphrased by the extraction (old-format label)."]))

DRUGS.append(dict(id="ciprofloxacin", name="Ciprofloxacin", cls="Fluoroquinolone", routes=["oral","IV"], labels=[CIP_US, CIP_UK],
 facts=[
  F("adult-lrti", "adults", [S(CIP_US,"primary",{"amountLow":500,"amountHigh":750,"unit":"mg","per":"dose","intervalHours":12},"LRTI 500-750 mg q12h"),S(CIP_UK,"second",{"amountLow":500,"amountHigh":750,"unit":"mg","per":"dose","intervalHours":12},"4.2 LRTI 500-750 mg bd")]),
  F("adult-uti", "adults", [S(CIP_US,"primary",{"amountLow":250,"amountHigh":500,"unit":"mg","per":"dose","intervalHours":12},"UTI 250-500 mg q12h"),S(CIP_UK,"second",{"amountLow":250,"amountHigh":500,"unit":"mg","per":"dose","intervalHours":12},"4.2 uncomplicated cystitis 250-500 mg bd")]),
  F("peds-cuti", "children 1-17 years", [S(CIP_US,"primary",{"amountLow":10,"amountHigh":20,"unit":"mg","per":"kg","intervalHours":12,"max":750},"10-20 mg/kg q12h, max 750 mg"),S(CIP_UK,"second",{"amountLow":10,"amountHigh":20,"unit":"mg","per":"kg","intervalHours":12,"max":750},"4.2 10-20 mg/kg, max 750 mg")]),
  F("renal-crcl-30-50", "adults, CrCl 30-50 (UK band 30-60)", [S(CIP_US,"primary",{"amountLow":250,"amountHigh":500,"unit":"mg","intervalHours":12},"Renal"),S(CIP_UK,"second",{"amountLow":250,"amountHigh":500,"unit":"mg","intervalHours":12},"4.2 renal 30-60")]),
  F("renal-crcl-under-30", "adults, CrCl under 30", [S(CIP_US,"primary",{"amountLow":250,"amountHigh":500,"unit":"mg","intervalHours":18},"CrCl 5-29: q18h"),S(CIP_UK,"second",{"amountLow":250,"amountHigh":500,"unit":"mg","intervalHours":24},"4.2 CrCl 30 or less: q24h")]),
  F("dialysis", "haemodialysis", [S(CIP_US,"primary",{"amountLow":250,"amountHigh":500,"unit":"mg","intervalHours":24},"After dialysis"),S(CIP_UK,"second",{"amountLow":250,"amountHigh":500,"unit":"mg","intervalHours":24},"4.2 after dialysis")]),
 ],
 page=dict(adult=["Respiratory, skin, bone and joint: 500-750 mg every 12 hours.","Urinary infection: 250-500 mg every 12 hours.","Intra-abdominal (with other drugs): 500 mg every 12 hours (US). Infectious diarrhoea: 500 mg every 12 hours for 5-7 days (US)."],
  paediatric=["Complicated urinary infection or pyelonephritis, 1-17 years: 10-20 mg/kg every 12 hours, no more than 750 mg a dose.","Anthrax after exposure: 15 mg/kg every 12 hours (max 500 mg a dose) for 60 days. Plague: 15 mg/kg every 8-12 hours (max 500 mg).","NTG neonates: 10 mg/kg IV every 12 hours, and suggests avoiding it in neonates."],
  max="Highest listed adult dose: 750 mg every 12 hours. Children: 750 mg a dose.",
  renal=["CrCl 30-50: 250-500 mg every 12 hours (UK band is 30-60).","CrCl under 30: every 18 hours (US) vs every 24 hours (UK).","Dialysis: 250-500 mg every 24 hours, after the session."],
  hepatic="UK: no change. US: not extracted.",
  contraindications=["Allergy to ciprofloxacin or other quinolones.","Taking tizanidine."],
  warnings=FQ_WARN+["Theophylline toxicity"],
  boxed="US boxed warning (own words): fluoroquinolones can cause disabling and possibly permanent tendon inflammation and rupture, nerve damage and central nervous system effects, and can worsen myasthenia gravis."),
 flags=["Renal: below CrCl 30 the interval is 18 h (US) vs 24 h (UK); the CrCl bands also differ (US 30-50 vs UK 30-60).","US hepatic section not extracted."]))

DRUGS.append(dict(id="levofloxacin", name="Levofloxacin", cls="Fluoroquinolone", routes=["oral","IV"], labels=[LEV_US, LEV_UK],
 facts=[
  F("adult-cap", "adults", [S(LEV_US,"primary",{"amount":500,"unit":"mg","per":"dose","intervalHours":24},"CAP 500 mg daily 7-14 days"),S(LEV_UK,"second",{"amount":500,"unit":"mg","per":"dose","intervalHours":24},"4.2 CAP 500 mg once (or twice) daily")]),
  F("adult-cuti", "adults", [S(LEV_US,"primary",{"amount":750,"unit":"mg","per":"dose","intervalHours":24,"durationDays":5},"cUTI 750 mg x5 days"),S(LEV_UK,"second",{"amount":500,"unit":"mg","per":"dose","intervalHours":24,"durationDays":7},"4.2 cUTI 500 mg daily 7-14 days (low end)")]),
  F("renal-20-49-500", "adults on 500 mg daily, CrCl 20-49", [S(LEV_US,"primary",{"amount":250,"unit":"mg","intervalHours":24},"500 mg first, then 250 mg q24h"),S(LEV_UK,"second",{"amount":250,"unit":"mg","intervalHours":24},"4.2 500 then 250 mg/24h")]),
  F("renal-10-19-500", "adults on 500 mg daily, CrCl 10-19", [S(LEV_US,"primary",{"amount":250,"unit":"mg","intervalHours":48},"500 first, then 250 mg q48h"),S(LEV_UK,"second",{"amount":125,"unit":"mg","intervalHours":24},"4.2 then 125 mg/24h (table scrambled)")]),
 ],
 page=dict(adult=["250, 500 or 750 mg once a day depending on infection.","Pneumonia: 500 mg daily for 7-14 days or 750 mg daily for 5 days; hospital pneumonia 750 mg daily for 7-14 days (US). UK allows 500 mg twice daily.","Complicated urinary infection or pyelonephritis: 750 mg daily for 5 days (US); UK 500 mg daily for 7-14 days.","Sinusitis: 750 mg for 5 days or 500 mg for 10-14 days."],
  paediatric=["US: only for anthrax or plague: 50 kg or more, 500 mg every 24 hours; 30-49 kg, 250 mg every 12 hours; not tablets under 30 kg.","UK: contraindicated under 18."],
  max="Highest listed dose: 750 mg a day (US); 500 mg twice a day (UK).",
  renal=["On 500 mg daily: CrCl 20-49, 500 mg first then 250 mg every 24 hours (US and UK agree).","CrCl 10-19: 250 mg every 48 hours (US) vs 125 mg every 24 hours (UK).","On 750 mg daily (US): CrCl 20-49, 750 mg every 48 hours; CrCl 10-19, 750 mg first then 500 mg every 48 hours."],
  hepatic="Not studied (US). UK: no change; mostly cleared by the kidney.",
  contraindications=["Allergy to levofloxacin or other quinolones. UK adds: epilepsy, past fluoroquinolone tendon problems, children and growing adolescents, pregnancy, breastfeeding."],
  warnings=FQ_WARN+["Blood sugar swings"],
  boxed="US boxed warning (own words): serious reactions including tendon inflammation and rupture, nerve damage and central nervous system effects, and worsening of myasthenia gravis."),
 flags=["Complicated UTI: 750 mg x5 days (US) vs 500 mg x7-14 days (UK).","Renal CrCl 10-19: US vs UK differ; UK table scrambled on eMC.","US renal rows mapped to CrCl columns by the extraction from table order; HD/CAPD cells not returned.","US label is a repackager copy (NuCare) of a 2019 text.","No NTG systemic levofloxacin row; NTG lists only eye drops."]))
