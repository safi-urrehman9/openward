from sources import us, uk, ntg
from drugs1 import F, S
from drugs2 import FQ_WARN
VAN_US = us("0543b2b5-b1c7-4ad6-b38c-3be0086f0e06", "Glenmark", "DailyMed 2025-12-23", "Vancomycin injection (Glenmark)")
VAN_UK = uk("15737", "hameln pharma ltd", "Text revised 19/01/2026", "Vancomycin 1000 mg powder for concentrate for solution for infusion")
LZD_US = us("6e70e63b-bfd5-478d-a8ee-8ba22c9efabd", "Pfizer (group)", "Revised 10/2026", "Zyvox (linezolid) injection, tablets, suspension", retrieved="2026-12-17")
LZD_UK = uk("2931", "Pfizer (group)", "Text revised 11/2026", "Zyvox 2 mg/ml solution for infusion")
CLI_US = us("05a75685-0af5-407c-ac57-e380c882b49d", "Pfizer (group)", "Revised 3/2026; DailyMed 2026-07-29", "Cleocin Phosphate (clindamycin injection)")
CLI_UK = uk("1078", "Pfizer (group)", "Text revised 03/2026", "Dalacin C Phosphate sterile solution 150 mg/ml")
MTZ_US = us("291a45f6-ed27-4dcc-8364-358d08623797", "Teva Pharmaceuticals USA", "DailyMed 2024-07-01", "Metronidazole tablets (Teva)")
MTZ_UK = uk("12817", "Milpharm (Aurobindo)", "Text revised 17/04/2025", "Metronidazole 400 mg tablets")
MXF_US = us("815d71cf-02de-4190-9bd1-3fdc67ef0f06", "Aurobindo Pharma USA", "Revised 9/2025; DailyMed 2026-11-20", "Moxifloxacin tablets (Aurobindo, Major packager)")
MXF_UK = uk("11701", "Brown & Burk UK", "Text revised 12/05/2025", "Moxifloxacin 400 mg film-coated tablets")
SXT_US = us("3233c54d-484d-4550-b172-db8af47d1b7f", "Amneal Pharmaceuticals", "DailyMed 2025-02-26", "Sulfamethoxazole and trimethoprim tablets (Amneal)")
SXT_UK = uk("11465", "Tillomed Laboratories", "Text revised 16/08/2025", "Co-trimoxazole 80/400 mg tablets")
NIT_US = us("8f270a9f-12a1-44d4-bc7e-873613555801", "Almatica Pharma", "Revised 2/2025; DailyMed 2025-10-14", "Macrobid (nitrofurantoin monohydrate/macrocrystals) capsules")
NIT_UK = uk("102026", "Glenmark Pharmaceuticals Europe", "Text revised 02/09/2026", "Nitrofurantoin 100 mg prolonged-release capsules")
FOS_US = us("36bca22f-49ea-42ce-926b-035c42eb6038", "ANI Pharmaceuticals", "DailyMed 2026-09-10", "Fosfomycin tromethamine granules (ANI)")
FOS_UK = uk("7329", "Zambon", "Text revised 17/05/2021", "Monuril 3 g granules for oral solution")
FEP_US = us("dd641c7f-b857-48ff-bd9d-747e0c3cc89f", "Apotex Corp.", "Revised 11/2021; DailyMed 2023-05-10", "Cefepime for injection (Apotex)")
FEP_UK = uk("9671", "Renascience Pharma", "Text revised 02/09/2025", "Renapime (cefepime) 1 g powder for solution for injection/infusion")
CFX_US = us("655a59ba-08e9-51d4-e053-2991aa0aef34", "Lupin (Northwind repackager)", "Revised 12/2019", "Suprax (cefixime) tablets, capsules, suspension")
CFX_UK = uk("15047", "Mercury Pharmaceuticals (Advanz)", "Text revised 07/07/2026", "Suprax 200 mg tablets")
DRUGS = []

DRUGS.append(dict(id="vancomycin", name="Vancomycin (IV)", cls="Glycopeptide", routes=["IV","oral (C. difficile only)"], labels=[VAN_US, VAN_UK],
 facts=[
  F("adult-fixed", "adults", [S(VAN_US,"primary",{"amount":1,"unit":"g","per":"dose","intervalHours":12},"2 g/day as 1 g q12h (or 500 mg q6h)"),S(ntg(18),"second",{"amount":1,"unit":"g","per":"dose","intervalHours":12},"1g IV q12h")]),
  F("adult-mgkg", "adults", [S(VAN_UK,"primary",{"amountLow":15,"amountHigh":20,"unit":"mg","per":"kg"},"4.2 15-20 mg/kg q8-12h, max 2 g a dose"),S(ntg(53),"second",{"amountLow":15,"amountHigh":20,"unit":"mg","per":"kg"},"15 to 20 mg/kg/dose every 8 to 12 hours")], note="US label (Glenmark) gives a fixed 2 g/day instead."),
  F("loading", "seriously ill adults", [S(VAN_UK,"primary",{"amountLow":25,"unit":"mg","per":"kg"},"4.2 load 25-30 mg/kg"),S(ntg(18),"second",{"amountLow":25,"unit":"mg","per":"kg"},"25 mg/kg IV stat")], note="Only the low end is comparable: NTG gives 25 mg/kg, UK 25-30."),
  F("peds", "children 1 month to 12 years", [S(VAN_US,"primary",{"amountLow":10,"amountHigh":10,"unit":"mg","per":"kg","intervalHours":6},"10 mg/kg q6h"),S(VAN_UK,"second",{"amountLow":10,"amountHigh":15,"unit":"mg","per":"kg","intervalHours":6},"4.2 10-15 mg/kg q6h")]),
 ],
 page=dict(adult=["US label: 2 g a day, as 500 mg every 6 hours or 1 g every 12 hours, each over at least 60 minutes.","UK and NTG: 15-20 mg/kg every 8-12 hours (no more than 2 g a dose), with a 25-30 mg/kg loading dose when seriously ill. Adjust by blood levels."],
  paediatric=["1 month to 12 years: 10 mg/kg every 6 hours (US); UK 10-15 mg/kg every 6 hours.","Neonates (UK): 15 mg/kg every 24 h under 29 weeks postmenstrual age, every 12 h at 29-35 weeks, every 8 h over 35 weeks."],
  max="UK: 2 g per dose; over 60 mg/kg/day generally not recommended.",
  renal=["Do not cut the first dose (at least 15 mg/kg) in any kidney impairment (US and UK).","Then lengthen the interval and follow blood levels. UK: CrCl 20-49, 15-20 mg/kg every 24 hours; below 20, by levels.","Anuric patients (US): 15 mg/kg, then about 1.9 mg/kg every 24 hours."],
  hepatic="No change (UK).",
  contraindications=["Allergy to vancomycin. UK: never give IM."],
  warnings=["Infusion reactions (go slowly)","Kidney damage","Hearing damage","Severe skin reactions","C. difficile diarrhoea","Hemorrhagic occlusive retinal vasculitis (intraocular use)","Neutropenia","Phlebitis","Resistance"], boxed=None),
 flags=["Dosing basis differs: fixed 2 g/day (US Glenmark) vs weight-based 15-20 mg/kg (UK, NTG).","US extraction is from labels-raw.md (not a full JSON); renal anuric line needs a re-read."]))

DRUGS.append(dict(id="linezolid", name="Linezolid", cls="Oxazolidinone", routes=["IV","oral"], labels=[LZD_US, LZD_UK],
 facts=[
  F("adult", "adults and adolescents", [S(LZD_US,"primary",{"amount":600,"unit":"mg","per":"dose","intervalHours":12},"600 mg q12h IV or oral"),S(LZD_UK,"context",{"amount":600,"unit":"mg","per":"dose","intervalHours":12},"4.2 600 mg twice daily (same company)"),S(ntg(53),"second",{"amount":600,"unit":"mg","per":"dose","intervalHours":12},"600mg q12 h")]),
  F("peds", "birth to 11 years", [S(LZD_US,"primary",{"amount":10,"unit":"mg","per":"kg","intervalHours":8},"10 mg/kg q8h")], note="UK: not recommended under 18."),
 ],
 page=dict(adult=["600 mg every 12 hours IV or by mouth, no change when switching (pneumonia, complicated skin infection: 10-14 days; VRE: 14-28 days).","Uncomplicated skin infection: 400 mg every 12 hours (adults), 600 mg (adolescents).","UK: maximum course 28 days."],
  paediatric=["Birth to 11 years: 10 mg/kg every 8 hours (US). Uncomplicated skin, 5-11 years: every 12 hours.","Preterm babies under 7 days: start at 10 mg/kg every 12 hours (US).","UK: not recommended under 18."],
  max="600 mg every 12 hours; UK limits a course to 28 days.",
  renal=["No change, including severe impairment; give after haemodialysis (UK). US renal section not yet read."],
  hepatic="No change (UK); limited data.",
  contraindications=["Allergy to linezolid.","Taking an MAO inhibitor now or in the past 2 weeks."],
  warnings=["Bone marrow suppression","Peripheral and optic nerve damage","Serotonin syndrome","Higher deaths in a catheter-infection study","C. difficile diarrhoea","Blood pressure rise with some drugs","Lactic acidosis","Seizures","Rhabdomyolysis","Low blood sugar","Low sodium / SIADH","Phenylketonuria","Resistance"], boxed=None),
 flags=["US and UK labels are both Pfizer: UK is context only. NTG is the independent source for the adult dose.","Paediatric dose is US-only; UK does not recommend under 18.","US renal and hepatic text not reached (page truncated)."]))

DRUGS.append(dict(id="clindamycin", name="Clindamycin", cls="Lincosamide", routes=["IV","IM","oral"], labels=[CLI_US, CLI_UK],
 facts=[
  F("adult-severe-daily", "adults, more severe infection", [S(CLI_US,"primary",{"amountLow":1.2,"amountHigh":2.7,"unit":"g"},"1.2-2.7 g/day in 2-4 doses"),S(CLI_UK,"context",{"amountLow":1.2,"amountHigh":2.7,"unit":"g"},"4.2 1.2-2.7 g/day (same company)"),S(ntg(53),"second",{"amountHigh":2.7,"unit":"g"},"600-900 mg IV TDS (1.8-2.7 g/day)")]),
  F("adult-max-daily", "adults, life-threatening", [S(CLI_US,"primary",{"maxDaily":4.8,"unit":"g"},"Up to 4.8 g/day IV given"),S(CLI_UK,"context",{"maxDaily":4.8,"unit":"g"},"4.2 up to 4.8 g/day")]),
  F("peds-daily", "children over 1 month", [S(CLI_US,"primary",{"amountLow":20,"amountHigh":40,"unit":"mg","per":"kg"},"20-40 mg/kg/day"),S(CLI_UK,"context",{"amountLow":15,"amountHigh":40,"unit":"mg","per":"kg"},"4.2 15-40 mg/kg/day"),S(ntg(53),"second",{"amount":20,"unit":"mg","per":"kg"},"20mg/kg/day")]),
 ],
 page=dict(adult=["IV/IM: 600 mg-1.2 g a day for serious infections, 1.2-2.7 g a day for more severe ones, in 2-4 doses. NTG often uses 600-900 mg IV every 8 hours.","Oral: 150-300 mg every 6 hours; 300-450 mg every 6 hours for more severe infections (US capsule label).","No more than 600 mg in one IM injection or 1.2 g in one 1-hour infusion (UK)."],
  paediatric=["Over 1 month: 20-40 mg/kg/day in 3-4 doses (US); UK 15-40.","Under 1 month: 15-20 mg/kg/day in 3-4 doses (US). UK: injection with benzyl alcohol is contraindicated in neonates."],
  max="Up to 4.8 g a day IV has been given in life-threatening infection.",
  renal=["No dose change in kidney disease (US)."],
  hepatic="Half-life longer in moderate to severe liver disease; no set dose change. Check liver tests on long courses.",
  contraindications=["Allergy to clindamycin or lincomycin.","UK: premature babies and neonates (benzyl alcohol)."],
  warnings=["C. difficile diarrhoea, can be severe or fatal","Anaphylaxis and severe skin reactions","Benzyl alcohol 'gasping syndrome' in neonates","Kidney injury","Does not reach CSF well: not for meningitis"],
  boxed="US boxed warning (own words): C. difficile diarrhoea, from mild to fatal colitis, has been reported; keep clindamycin for serious infections where less toxic drugs are not suitable."),
 flags=["US and UK labels are both Pfizer: UK is context only; NTG is the independent source.","Paediatric low end: 20 (US) vs 15 (UK) mg/kg/day.","US boxed warning text was cut off in the extraction; our summary needs a re-read."]))

DRUGS.append(dict(id="metronidazole", name="Metronidazole", cls="Nitroimidazole", routes=["oral","IV"], labels=[MTZ_US, MTZ_UK],
 facts=[
  F("trich-single", "adults, trichomoniasis", [S(MTZ_US,"primary",{"amount":2,"unit":"g","per":"dose"},"2 g single dose"),S(MTZ_UK,"second",{"amount":2,"unit":"g","per":"dose"},"4.2 2000 mg single")]),
  F("anaerobic-adult", "adults, anaerobic infection", [S(MTZ_US,"primary",{"intervalHours":6},"7.5 mg/kg q6h (weight-based: only the interval is compared)"),S(MTZ_UK,"second",{"amount":400,"unit":"mg","intervalHours":8},"4.2 400 mg q8h after 800 mg"),S(ntg(35),"second",{"amount":500,"unit":"mg","intervalHours":8},"500 mg IV q8h")]),
  F("amoebiasis-peds", "children, amoebiasis", [S(MTZ_US,"primary",{"amountLow":35,"amountHigh":50,"unit":"mg","per":"kg"},"35-50 mg/kg/24 h in 3 doses"),S(MTZ_UK,"second",{"amountLow":35,"amountHigh":50,"unit":"mg","per":"kg"},"4.2 35-50 mg/kg/day in 3 doses")]),
  F("max-daily", "adults", [S(MTZ_US,"primary",{"maxDaily":4,"unit":"g"},"Max 4 g/24 h")]),
 ],
 page=dict(adult=["Trichomoniasis: 2 g once (or split into two 1 g doses the same day), or 250 mg three times a day for 7 days (US). UK: 2 g once, or 200 mg three times or 400 mg twice a day for 5-7 days.","Amoebic dysentery: 750 mg three times a day for 5-10 days; liver abscess 500-750 mg three times a day (US).","Anaerobic infection: US 7.5 mg/kg every 6 hours (about 500 mg). UK oral: 800 mg, then 400 mg every 8 hours. NTG: 500 mg IV every 8 hours or 400 mg three times a day."],
  paediatric=["Amoebiasis: 35-50 mg/kg/day in 3 doses for 10 days (US); UK same range for 5-10 days, max 2.4 g a day.","Anaerobic infection (UK): 8 weeks to 12 years 20-30 mg/kg/day (up to 40); under 8 weeks 15 mg/kg/day. NTG CNS table: 10 mg/kg every 8 hours."],
  max="4 g in 24 hours (US).",
  renal=["No routine change. Removed by haemodialysis: consider a top-up after the session (US). No change on CAPD."],
  hepatic="Severe liver disease (Child-Pugh C): halve the dose (US). Severe, sometimes fatal liver injury in Cockayne syndrome.",
  contraindications=["Cockayne syndrome.","Allergy to metronidazole or other nitroimidazoles; first-trimester trichomoniasis; disulfiram in the past 2 weeks; alcohol during and for 3 days after (US, extraction paraphrased)."],
  warnings=["Carcinogenic in rodents: avoid needless use","Hypersensitivity","Severe skin reactions","Brain and nerve effects (encephalopathy, neuropathy, seizures)","Liver failure in Cockayne syndrome","Candida overgrowth","Blood disorders"], boxed=None),
 flags=["Anaerobic adult dose interval differs: every 6 h (US) vs every 8 h (UK, NTG). Not directly comparable (weight-based vs fixed).","Some US contraindications came from a paraphrased extraction; re-read before use."]))

DRUGS.append(dict(id="moxifloxacin", name="Moxifloxacin", cls="Fluoroquinolone", routes=["oral","IV"], labels=[MXF_US, MXF_UK],
 facts=[
  F("adult", "adults", [S(MXF_US,"primary",{"amount":400,"unit":"mg","per":"dose","intervalHours":24},"400 mg q24h"),S(MXF_UK,"second",{"amount":400,"unit":"mg","per":"dose","intervalHours":24},"4.2 400 mg once daily")]),
 ],
 page=dict(adult=["400 mg once a day. Pneumonia 7-14 days, complicated skin 7-21 days, complicated intra-abdominal 5-14 days, sinusitis 10 days (US); UK sinusitis 7 days, PID 14 days."],
  paediatric=["Not established under 18 (US); contraindicated under 18 (UK)."],
  max="400 mg a day.",
  renal=["No change, including dialysis (US and UK)."],
  hepatic="US: no change at any severity. UK: contraindicated in Child-Pugh C or transaminases over 5 times normal.",
  contraindications=["Allergy to moxifloxacin or other quinolones.","UK adds: pregnancy and breastfeeding; under 18; past quinolone tendon problems; QT prolongation, low potassium, slow heart rate, heart failure with low ejection fraction, past arrhythmia, other QT-prolonging drugs; severe liver disease."],
  warnings=FQ_WARN+["Blood sugar swings"],
  boxed="US boxed warning (own words): fluoroquinolones can cause disabling and possibly permanent tendon inflammation and rupture, nerve damage and central nervous system effects, and can worsen myasthenia gravis."),
 flags=["Severe liver disease: US says no change; UK contraindicates. Not a numeric fact, so the gate does not catch it.","No NTG systemic moxifloxacin row (eye drops only)."]))

DRUGS.append(dict(id="cotrimoxazole", name="Co-trimoxazole (trimethoprim-sulfamethoxazole)", cls="Sulfonamide + dihydrofolate reductase inhibitor", routes=["oral","IV"], labels=[SXT_US, SXT_UK],
 facts=[
  F("adult-standard", "adults", [S(SXT_US,"primary",{"amount":160,"unit":"mg TMP","per":"dose","intervalHours":12},"1 DS tablet q12h"),S(SXT_UK,"second",{"amount":160,"unit":"mg TMP","per":"dose","intervalHours":12},"4.2 2 tablets (160/800) q12h"),S(ntg(39),"second",{"amount":160,"unit":"mg TMP","per":"dose","intervalHours":12},"960 mg BD")]),
  F("pcp-treatment", "adults, Pneumocystis pneumonia", [S(SXT_US,"primary",{"amountLow":15,"amountHigh":20,"unit":"mg TMP","per":"kg"},"15-20 mg/kg/day TMP"),S(SXT_UK,"second",{"amountLow":20,"amountHigh":20,"unit":"mg TMP","per":"kg"},"4.2 20 mg/kg/day TMP"),S(ntg(104),"second",{"amountLow":15,"amountHigh":20,"unit":"mg TMP","per":"kg"},"15-20 mg/kg of TMP")]),
  F("renal-15-30", "CrCl 15-30", [S(SXT_US,"primary",{"amount":0.5,"unit":"x usual regimen"},"Half the usual regimen"),S(SXT_UK,"second",{"amount":0.5,"unit":"x usual regimen"},"4.2 1 tablet q12h (half)")]),
  F("peds-daily", "children", [S(SXT_US,"primary",{"amount":8,"unit":"mg TMP","per":"kg"},"8 mg/kg/day TMP in 2 doses"),S(SXT_UK,"second",{"amount":6,"unit":"mg TMP","per":"kg"},"4.2 over 12 years about 6 mg/kg/day TMP")]),
 ],
 page=dict(adult=["Urinary and most other infections: 160/800 mg (one double-strength tablet) every 12 hours.","Pneumocystis treatment: 15-20 mg/kg/day of trimethoprim in 3-4 doses for 14-21 days (US; NTG agrees). UK: 20 mg/kg/day.","Pneumocystis prevention: one double-strength tablet daily (US); UK also allows three times a week."],
  paediatric=["2 months and over: 8 mg/kg/day trimethoprim (40 mg/kg sulfamethoxazole) in 2 doses (US). UK over 12 years: about 6 mg/kg/day.","Pneumocystis prevention: 150 mg/m2/day trimethoprim in 2 doses, no more than 320 mg a day (US).","Contraindicated under 2 months (US) / first 6 weeks (UK)."],
  max="Children's prophylaxis: no more than 320 mg trimethoprim a day.",
  renal=["CrCl over 30: usual dose.","CrCl 15-30: half the usual dose.","CrCl under 15: not recommended."],
  hepatic="Avoid in liver impairment (US); contraindicated in severe liver impairment (UK).",
  contraindications=["Allergy to trimethoprim or sulfonamides.","Past drug-induced immune thrombocytopenia from either drug.","Megaloblastic anaemia from folate deficiency.","Babies under 2 months (US) or 6 weeks (UK).","Marked liver damage; severe kidney failure without level monitoring; dofetilide (US). UK adds acute porphyria."],
  warnings=["Harm to the unborn baby","Severe and fatal reactions (skin, liver, blood)","Lung hypersensitivity and respiratory failure","Shock","HLH","Low platelets","Not for strep throat","C. difficile diarrhoea","Leucovorin in Pneumocystis","Folate deficiency, haemolysis, low blood sugar, high potassium, crystals in urine"], boxed=None),
 flags=["Pneumocystis treatment low end: 15 (US, NTG) vs 20 (UK) mg/kg/day.","Paediatric daily dose: 8 (US) vs about 6 (UK) mg/kg trimethoprim.","Minimum age: 2 months (US) vs 6 weeks (UK)."]))

DRUGS.append(dict(id="nitrofurantoin", name="Nitrofurantoin (modified release)", cls="Nitrofuran", routes=["oral"], labels=[NIT_US, NIT_UK],
 facts=[
  F("adult-uti", "adults, acute cystitis", [S(NIT_US,"primary",{"amount":100,"unit":"mg","per":"dose","intervalHours":12,"durationDays":7},"100 mg q12h x7 days"),S(NIT_UK,"second",{"amount":100,"unit":"mg","per":"dose","intervalHours":12,"durationDays":7},"4.2 100 mg bd x7 days"),S(ntg(39),"second",{"amount":100,"unit":"mg","per":"dose","intervalHours":12,"durationDays":5},"100 mg q12h for 5 days")]),
  F("renal-cutoff", "kidney function below which it is contraindicated", [S(NIT_US,"primary",{"amount":60,"unit":"mL/min (CrCl)"},"Contraindicated CrCl under 60"),S(NIT_UK,"second",{"amount":45,"unit":"mL/min (eGFR)"},"4.3 contraindicated eGFR under 45")]),
 ],
 page=dict(adult=["100 mg every 12 hours with food for 7 days (US, UK). NTG uses 5 days."],
  paediatric=["Over 12 years: adult dose. Not established under 12 (US). Contraindicated under 1 month (US) / 3 months (UK)."],
  max="100 mg every 12 hours.",
  renal=["Contraindicated with CrCl under 60 (US) or eGFR under 45 (UK; short courses at 30-44 with caution)."],
  hepatic="No dose change; stop if hepatitis develops. Contraindicated after past nitrofurantoin jaundice (US).",
  contraindications=["Reduced kidney function (thresholds above).","Pregnancy at term (38-42 weeks) and labour.","Babies under 1 month (US) / 3 months (UK).","Past nitrofurantoin jaundice or liver injury (US). UK adds G6PD deficiency and acute porphyria."],
  warnings=["Lung reactions, acute and chronic","Liver injury","Peripheral neuropathy","Haemolytic anaemia","C. difficile diarrhoea"], boxed=None),
 flags=["Course length: 7 days (US, UK) vs 5 days (NTG).","Kidney cut-off: CrCl 60 (US) vs eGFR 45 (UK)."]))

DRUGS.append(dict(id="fosfomycin", name="Fosfomycin (oral)", cls="Phosphonic acid", routes=["oral","IV (not in US)"], labels=[FOS_US, FOS_UK],
 facts=[
  F("cystitis-single", "women, acute cystitis", [S(FOS_US,"primary",{"amount":3,"unit":"g","per":"dose"},"One 3 g sachet"),S(FOS_UK,"second",{"amount":3,"unit":"g","per":"dose"},"4.2 3 g once"),S(ntg(111),"second",{"amount":3,"unit":"g","per":"dose"},"3g stat PO")]),
  F("iv", "adults (IV, India)", [S(ntg(107),"primary",{"amount":4,"unit":"g","per":"dose","intervalHours":6},"4g IV q6h")], note="No IV product in the US; UK IV SmPC not read. Single source."),
 ],
 page=dict(adult=["Uncomplicated cystitis in women: one 3 g sachet once. Do not repeat for the same episode (US).","UK: 3 g before and 3 g 24 hours after transrectal prostate biopsy.","IV (India, not US): NTG uses 4 g every 6 hours for resistant infections."],
  paediatric=["Not established at 12 and under (US); not for under 12 (UK)."],
  max="One 3 g dose per episode of cystitis.",
  renal=["US: no dose change stated; excretion falls in kidney failure. UK: not recommended below CrCl 10."],
  hepatic="No guidance.",
  contraindications=["Allergy to fosfomycin."],
  warnings=["C. difficile diarrhoea"], boxed=None),
 flags=["IV fosfomycin dose is NTG-only.","Renal: UK sets a CrCl 10 limit; US label sets none."]))

DRUGS.append(dict(id="cefepime", name="Cefepime", cls="Fourth-generation cephalosporin", routes=["IV","IM"], labels=[FEP_US, FEP_UK],
 facts=[
  F("adult-severe", "adults, febrile neutropenia / very severe", [S(FEP_US,"primary",{"amount":2,"unit":"g","per":"dose","intervalHours":8},"2 g q8h"),S(FEP_UK,"second",{"amount":2,"unit":"g","per":"dose","intervalHours":8},"4.2 2 g q8h"),S(ntg(21),"second",{"amount":2,"unit":"g","per":"dose","intervalHours":8},"2g IV q8h")]),
  F("adult-uti", "adults, mild-moderate UTI", [S(FEP_US,"primary",{"amountLow":0.5,"amountHigh":1,"unit":"g","per":"dose","intervalHours":12},"0.5-1 g q12h"),S(FEP_UK,"second",{"amountLow":0.5,"amountHigh":1,"unit":"g","per":"dose","intervalHours":12},"4.2 500 mg-1 g q12h")]),
  F("peds-severe", "children over 2 months, 40 kg or less", [S(FEP_US,"primary",{"amount":50,"unit":"mg","per":"kg","intervalHours":8},"50 mg/kg q8h"),S(FEP_UK,"second",{"amount":50,"unit":"mg","per":"kg","intervalHours":8},"4.2 50 mg/kg q8h")]),
  F("renal-2g-q8-crcl-11-29", "on 2 g q8h, CrCl 11-29", [S(FEP_US,"primary",{"amount":2,"unit":"g","intervalHours":24},"Renal table"),S(FEP_UK,"second",{"amount":2,"unit":"g","intervalHours":24},"4.2 renal (table scrambled)")]),
  F("renal-2g-q8-crcl-under-11", "on 2 g q8h, CrCl under 11", [S(FEP_US,"primary",{"amount":1,"unit":"g","intervalHours":24},"Renal table"),S(FEP_UK,"second",{"amount":1,"unit":"g","intervalHours":24},"4.2 renal (table scrambled)")]),
 ],
 page=dict(adult=["Pneumonia: 1-2 g every 8-12 hours. Febrile neutropenia: 2 g every 8 hours.","Mild to moderate urinary infection: 0.5-1 g every 12 hours; severe: 2 g every 12 hours.","Complicated intra-abdominal (with metronidazole): 2 g every 8-12 hours."],
  paediatric=["Over 2 months, up to 40 kg: 50 mg/kg every 12 hours (urinary, skin, pneumonia) or every 8 hours (Pseudomonas pneumonia, febrile neutropenia). Never more than the adult dose.","1-2 months (UK): 30 mg/kg every 8-12 hours with monitoring. NTG neonates: 30-50 mg/kg every 12 hours by gestational age."],
  max="2 g every 8 hours.",
  renal=["Dose by the usual regimen and CrCl (US Table). For the 2 g every 8 h regimen: CrCl 30-60, 2 g every 12 h; 11-29, 2 g every 24 h; under 11, 1 g every 24 h.","Haemodialysis: 1 g on day 1, then 500 mg daily (1 g daily in febrile neutropenia), after dialysis."],
  hepatic="No change.",
  contraindications=["Immediate allergy to cefepime, cephalosporins, penicillins or other beta-lactams."],
  warnings=["Hypersensitivity","Neurotoxicity (encephalopathy, seizures), mostly when the dose is not cut in kidney impairment","C. difficile diarrhoea","Resistance","Lab test interference"], boxed=None),
 flags=["Renal band edges differ: US normal above CrCl 60, UK above 50. UK table scrambled on eMC; columns matched by order.","NTG p49 prints 'Cefepime or Ceftazidime 2g IV OD': once daily looks unusual; check the print."]))

DRUGS.append(dict(id="cefixime", name="Cefixime", cls="Third-generation cephalosporin (oral)", routes=["oral"], labels=[CFX_US, CFX_UK],
 facts=[
  F("adult-daily-max", "adults", [S(CFX_US,"primary",{"maxDaily":400,"unit":"mg"},"400 mg daily"),S(CFX_UK,"second",{"maxDaily":400,"unit":"mg"},"4.2 200-400 mg daily"),S(ntg(33),"second",{"maxDaily":800,"unit":"mg"},"400mg BD")]),
  F("peds-daily", "children", [S(CFX_US,"primary",{"amount":8,"unit":"mg","per":"kg"},"8 mg/kg/day"),S(ntg(28),"second",{"amount":20,"unit":"mg","per":"kg"},"20mg/kg/day (enteric fever)")]),
  F("renal-under-20", "CrCl 20 or less", [S(CFX_US,"primary",{"maxDaily":200,"unit":"mg"},"Half tablet (200 mg) daily"),S(CFX_UK,"second",{"maxDaily":200,"unit":"mg"},"4.2 not over 200 mg once daily")]),
 ],
 page=dict(adult=["400 mg a day, once or as 200 mg every 12 hours (US). UK: 200-400 mg a day.","NTG uses 400 mg twice a day (800 mg a day) for enteric fever and other rows, and 800 mg once for gonorrhoea."],
  paediatric=["8 mg/kg/day of suspension, once or as 4 mg/kg every 12 hours (US). Over 45 kg or 12 years: adult dose.","NTG enteric fever: 20 mg/kg/day for 10-14 days."],
  max="US and UK: 400 mg a day. NTG regimens go to 800 mg a day.",
  renal=["CrCl 60 or more: usual dose (US).","CrCl 21-59 or haemodialysis: reduce; the 400 mg tablet is not suitable (US uses suspension). UK: normal dose down to CrCl 20.","CrCl 20 or less: 200 mg a day (US and UK agree)."],
  hepatic="No guidance.",
  contraindications=["Allergy to cefixime or other cephalosporins."],
  warnings=["Hypersensitivity","C. difficile diarrhoea","Dose changes in kidney impairment","Bleeding (prothrombin time)","Resistance","Phenylketonuria (chewable tablets)"], boxed=None),
 flags=["Daily dose: 400 mg (US, UK labels) vs 800 mg (NTG 400 mg BD). Children: 8 (US) vs 20 (NTG enteric fever) mg/kg/day.","CrCl 21-59: US reduces; UK gives the normal dose."]))
