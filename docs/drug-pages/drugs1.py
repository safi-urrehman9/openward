from sources import us, uk, ntg
def F(id, population, sources, indication=None, note=None, tol=0):
    return dict(id=id, population=population, indication=indication, sources=sources, note=note, tolerance=tol)
def S(src, role, value, section=None):
    d = dict(src); d["role"] = role; d["value"] = value
    if section: d["section"] = section
    return d

AMOX_US = us("13bd4214-9b7f-425b-af5f-fc1ddc678230", "Sandoz (group)", "Revised 2/2024; DailyMed 2026-11-24", "Amoxicillin capsules, tablets, oral suspension (Sandoz Inc)")
AMOX_UK = uk("15728", "Sandoz (group)", "Text revised 13/03/2026", "Amoxicillin 500 mg hard capsules (Sandoz Ltd)")
COAMOX_US = us("c4a6deb5-0bcd-4fa3-b19b-a82fa1dd14f3", "USAntibiotics, LLC", "Revised 5/2024; DailyMed 2026-07-07", "Amoxicillin and clavulanate potassium tablets / suspension")
COAMOX_UK = uk("6544", "Sandoz Ltd", "Text revised 15/04/2026", "Co-amoxiclav 500/125 mg tablets")
AMP_US = us("302e6df7-37c5-4625-8a61-3e2f302addf2", "Heritage Pharmaceuticals (Avet)", "Revised 9/2024; DailyMed 2025-11-07", "Ampicillin for injection")
AMP_UK = uk("12892", "Chemidex Pharma Limited", "Text revised August 2024", "Ampicillin 500 mg powder for solution for injection")
BPG_US = us("012d46f1-d0a0-4676-a879-cd320297ab16", "Pfizer", "Revised 6/2026; DailyMed 2026-07-21", "Bicillin L-A (penicillin G benzathine injectable suspension)")
BPG_UK = uk("11044", "Brancaster Pharma Limited", "Text revised 05/12/2025", "Benzylpenicillin benzathine 2.4 million IU powder for suspension for injection")
PT_US = us("bbd1e6ae-e19a-4572-a0ec-e78c8aa31d2a", "Armas Pharmaceuticals", "DailyMed 2024-09-27", "Piperacillin and tazobactam for injection")
PT_UK = uk("6526", "Wockhardt UK Limited", "Text revised 04/07/2025", "Piperacillin/Tazobactam 4 g/0.5 g powder for solution for infusion")
CFZ_US = us("18e7366a-1b3e-4010-8f4a-dd559d4f2146", "Sandoz (group)", "Revised 2/2025; DailyMed 2025-02-05", "Cefazolin for injection (Sandoz Inc)")
CFZ_UK = uk("102464", "ACS Dobfar S.p.A.", "Text revised 22/04/2026", "Cefazolin 2 g powder for solution for injection/infusion")
CLX_US = us("cb64cab2-5297-4ed2-a50a-2e5d5e14fa8d", "Alkem Laboratories (AHP repackager)", "Revised 12/2021; DailyMed 2024-12-17", "Cephalexin capsules")
CLX_UK = uk("9140", "Flynn Pharma Limited", "Text revised 02/06/2025", "Keflex (cefalexin) 250 mg capsules")
CXM_US = us("79f5cf6f-a5e2-49a2-9704-fa1bd21338c3", "Hikma Pharmaceuticals USA", "Revised 11/2021; DailyMed 2022-02-16", "Cefuroxime for injection")
CXM_UK = uk("14843", "Sandoz Pharmaceuticals d.d.", "Text revised 14/06/2024", "Zinacef 1.5 g powder for solution for injection or infusion")
CXM_US_ORAL = us("fd79c41e-b0e9-47dc-a3ce-caacdc66bc96", "NorthStar Rx", "Revised 4/2021", "Cefuroxime axetil tablets")
CRO_US = us("2b662308-1d22-4f44-9d4f-088db5883212", "Xellia Pharmaceuticals", "DailyMed 2022-04-07", "Ceftriaxone for injection (Xellia)")
CRO_UK = uk("7932", "Roche Products Limited", "Text revised 03/01/2025", "Rocephin 2 g powder for solution for injection or infusion")
CAZ_US = us("78982c98-7866-49f1-989f-a289c4242358", "Teligent Pharma", "DailyMed 2019-09-13 (text last updated 2017)", "Fortaz (ceftazidime) for injection")
CAZ_UK = uk("6346", "Wockhardt UK Ltd", "Text revised 02/10/2024", "Ceftazidime 1 g powder for solution for injection or infusion")

DRUGS = []

DRUGS.append(dict(id="amoxicillin", name="Amoxicillin", cls="Aminopenicillin (beta-lactam)", routes=["oral"],
 labels=[AMOX_US, AMOX_UK],
 facts=[
  F("adult-oral-q8h", "adults and children 40 kg or more", [
     S(AMOX_US, "primary", {"amountLow":250,"amountHigh":500,"unit":"mg","per":"dose","route":"oral","intervalHours":8}, "Dosage table (mild to severe ENT/skin/GU/LRTI)"),
     S(AMOX_UK, "second", {"amountLow":500,"amountHigh":1000,"unit":"mg","per":"dose","route":"oral","intervalHours":8}, "4.2 community-acquired pneumonia"),
     S(ntg(47), "second", {"amountLow":1000,"amountHigh":1000,"unit":"mg","per":"dose","route":"oral","intervalHours":8}, "URTI table")], indication="common respiratory, ENT, skin and urinary infections",
     note="US top of range is 500 mg every 8 h (or 875 mg every 12 h); UK SmPC and NTG go to 1 g every 8 h."),
  F("adult-oral-q12h", "adults", [
     S(AMOX_US, "primary", {"amount":875,"unit":"mg","per":"dose","route":"oral","intervalHours":12}, "Dosage table (severe / LRTI)"),
     S(AMOX_UK, "second", {"amountLow":750,"amountHigh":1000,"unit":"mg","per":"dose","route":"oral","intervalHours":12}, "4.2 acute bacterial sinusitis")],
     note="Different strengths: US 875 mg tablet; UK 750 mg to 1 g. Not the same regimen."),
  F("peds-oral-daily", "children over 3 months, under 40 kg", [
     S(AMOX_US, "primary", {"amountLow":20,"amountHigh":45,"unit":"mg","per":"kg","route":"oral"}, "Pediatric dosing (mg/kg/day)"),
     S(AMOX_UK, "second", {"amountLow":40,"amountHigh":90,"unit":"mg","per":"kg","route":"oral"}, "4.2 children <40 kg (mg/kg/day)"),
     S(ntg(52), "second", {"amountLow":25,"amountHigh":50,"unit":"mg","per":"kg","route":"oral"}, "SSTI table (25-50 mg/kg/day)")],
     note="Daily totals. Three sources give three ranges."),
  F("renal-gfr-10-30", "adults, GFR 10-30 mL/min", [
     S(AMOX_US, "primary", {"amountHigh":500,"unit":"mg","per":"dose","intervalHours":12}, "Renal impairment"),
     S(AMOX_UK, "second", {"amountHigh":500,"unit":"mg","per":"dose","intervalHours":12}, "4.2 renal table")]),
  F("renal-gfr-under-10", "adults, GFR under 10 mL/min", [
     S(AMOX_US, "primary", {"amountHigh":500,"unit":"mg","per":"dose","intervalHours":24}, "Renal impairment"),
     S(AMOX_UK, "second", {"amountHigh":500,"unit":"mg","per":"dose","intervalHours":24}, "4.2 renal table")]),
 ],
 page=dict(
  adult=["250-500 mg every 8 hours, or 500-875 mg every 12 hours, depending on site and severity (US label).",
         "UK and NTG regimens go up to 1 g every 8 hours."],
  paediatric=["Over 3 months and under 40 kg: 20-45 mg/kg/day in 2-3 doses (US label). UK SmPC: 40-90 mg/kg/day. NTG skin infections: 25-50 mg/kg/day.",
              "3 months or younger: up to 30 mg/kg/day in 2 doses (US label).",
              "40 kg or more: adult dose."],
  max="No single daily maximum in the US label. UK SmPC caps early Lyme disease at 4 g/day.",
  renal=["GFR 10-30: 250-500 mg every 12 hours. Do not use 875 mg tablets below GFR 30.",
         "GFR under 10: 250-500 mg every 24 hours.",
         "Haemodialysis: 250-500 mg every 24 hours, with an extra dose during and at the end of dialysis."],
  hepatic="The US label gives no liver guidance. UK SmPC: use with caution and check liver tests regularly.",
  contraindications=["Past serious allergic reaction (such as anaphylaxis or Stevens-Johnson syndrome) to amoxicillin or other beta-lactams."],
  warnings=["Anaphylaxis","Severe skin reactions","Drug-induced enterocolitis syndrome","C. difficile diarrhoea","Rash in infectious mononucleosis","Resistance"],
  boxed=None),
 flags=["US and UK labels are both from the Sandoz group, so the UK SmPC is not counted as independent of the US label. NTG is the independent source here.",
        "Paediatric daily range differs across all three sources (20-45 vs 40-90 vs 25-50 mg/kg/day).",
        "Adult top dose: US 500 mg every 8 h; UK and NTG 1 g every 8 h."]))

DRUGS.append(dict(id="amoxicillin-clavulanate", name="Amoxicillin-clavulanate (co-amoxiclav)", cls="Aminopenicillin + beta-lactamase inhibitor", routes=["oral","IV (not in US)"],
 labels=[COAMOX_US, COAMOX_UK],
 facts=[
  F("adult-oral-q8h", "adults and children 40 kg or more", [
     S(COAMOX_US, "primary", {"amount":500,"unit":"mg","per":"dose","route":"oral","intervalHours":8}, "Adults: 500 mg tablet every 8 h (amoxicillin component)"),
     S(COAMOX_UK, "second", {"amount":500,"unit":"mg","per":"dose","route":"oral","intervalHours":8}, "4.2 500/125 mg three times a day"),
     S(ntg(52), "second", {"amount":500,"unit":"mg","per":"dose","route":"oral","intervalHours":8}, "SSTI table: 625 mg q8h (read as 500 mg amoxicillin + 125 mg clavulanate)")],
     note="NTG prints the combined tablet weight (625 mg). Reading it as 500 mg amoxicillin is our interpretation."),
  F("adult-oral-q12h", "adults", [
     S(COAMOX_US, "primary", {"amount":875,"unit":"mg","per":"dose","route":"oral","intervalHours":12}, "Adults: 875 mg tablet every 12 h"),
     S(ntg(47), "second", {"amount":875,"unit":"mg","per":"dose","route":"oral","intervalHours":12}, "URTI table: 875/125 mg q12h")]),
  F("peds-oral-daily", "children 12 weeks or older, under 40 kg", [
     S(COAMOX_US, "primary", {"amountLow":40,"amountHigh":45,"unit":"mg","per":"kg","route":"oral"}, "Pediatric (mg/kg/day, amoxicillin)"),
     S(COAMOX_UK, "second", {"amountLow":20,"amountHigh":60,"unit":"mg","per":"kg","route":"oral"}, "4.2 children <40 kg (mg/kg/day)"),
     S(ntg(78), "second", {"amount":90,"unit":"mg","per":"kg","route":"oral"}, "ENT table: 90/6.4 mg/kg/day BID")],
     note="NTG's 90 mg/kg/day uses a 14:1 high-dose suspension, a different product from the US 4:1/7:1 and UK 4:1 tablets."),
  F("renal-gfr-10-30", "adults, GFR 10-30 mL/min", [
     S(COAMOX_US, "primary", {"amountHigh":500,"unit":"mg","per":"dose","intervalHours":12}, "Renal impairment"),
     S(COAMOX_UK, "second", {"amountHigh":500,"unit":"mg","per":"dose","intervalHours":12}, "4.2 renal table")]),
  F("renal-gfr-under-10", "adults, GFR under 10 mL/min", [
     S(COAMOX_US, "primary", {"amountHigh":500,"unit":"mg","per":"dose","intervalHours":24}, "Renal impairment"),
     S(COAMOX_UK, "second", {"amountHigh":500,"unit":"mg","per":"dose","intervalHours":24}, "4.2 renal table")]),
  F("adult-iv", "adults", [
     S(ntg(84), "primary", {"amount":1.2,"unit":"g","per":"dose","route":"IV","intervalHours":8}, "1.2 g IV q8h")],
     note="No IV product in the US; UK IV SmPC not read yet. Single source."),
 ],
 page=dict(
  adult=["Oral: 500/125 mg every 8 hours, or 875/125 mg every 12 hours for more severe and respiratory infections. Milder infections: 250/125 mg every 8 hours or 500/125 mg every 12 hours (US label).",
         "IV (India and UK, not US): NTG regimens use 1.2 g IV every 8 hours."],
  paediatric=["12 weeks or older, under 40 kg: 40-45 mg/kg/day (amoxicillin part) in 2-3 doses (US). UK: 20-60 mg/kg/day in 3 doses. NTG ear and sinus rows: 90/6.4 mg/kg/day in 2 doses, using a high-dose suspension.",
              "Under 12 weeks: 30 mg/kg/day in 2 doses, suspension only (US).",
              "40 kg or more: adult dose."],
  max="US: 875 mg every 12 hours is the highest adult oral dose. UK: 2,400 mg amoxicillin per day in children under 40 kg.",
  renal=["GFR 10-30: 250-500 mg every 12 hours. An older brand label also says not to use the 875 mg tablet below GFR 30 (not confirmed in the current label).","GFR under 10: 250-500 mg every 24 hours.","Haemodialysis: every 24 hours, with an extra dose during and at the end of dialysis."],
  hepatic="Check liver function regularly in liver disease. Contraindicated after previous co-amoxiclav liver injury.",
  contraindications=["Past serious allergic reaction to amoxicillin-clavulanate or other beta-lactams.","Past jaundice or liver injury from amoxicillin-clavulanate."],
  warnings=["Hypersensitivity","Severe skin reactions","Drug-induced enterocolitis syndrome","Liver injury","C. difficile diarrhoea","Rash in mononucleosis","Overgrowth","Phenylketonuria","Resistance"],
  boxed=None),
 flags=["Strength notation differs: NTG prints combined tablet weight (625 mg, 1 g, 1.2 g); US and UK print the amoxicillin part. Matched by our interpretation.",
        "Paediatric range differs across sources; NTG's 90 mg/kg/day needs a high-dose suspension.",
        "The 'no 875 mg below GFR 30' line was seen in the older brand label, not confirmed in this generic label.",
        "IV dose is single-source (NTG) until a UK IV SmPC is read."]))

DRUGS.append(dict(id="ampicillin", name="Ampicillin (injection)", cls="Aminopenicillin (beta-lactam)", routes=["IV","IM"],
 labels=[AMP_US, AMP_UK],
 facts=[
  F("adult-im-iv-respiratory", "40 kg or more", [
     S(AMP_US, "primary", {"amountLow":250,"amountHigh":500,"unit":"mg","per":"dose","intervalHours":6}, "Respiratory tract"),
     S(AMP_UK, "second", {"amountLow":500,"amountHigh":500,"unit":"mg","per":"dose","intervalHours":6}, "4.2: 500 mg four times a day (table scrambled)")],
     note="UK SmPC table is scrambled on eMC; pairing of dose with indication is unsure."),
  F("adult-iv-serious", "adults", [
     S(AMP_UK, "primary", {"amount":2,"unit":"g","per":"dose","route":"IV","intervalHours":6}, "4.2 adult 2 g six-hourly IV"),
     S(ntg(41), "second", {"amount":2,"unit":"g","per":"dose","route":"IV","intervalHours":6}, "2g IV q6h")],
     note="US label gives weight-based 150-200 mg/kg/day every 3-4 h for meningitis and septicaemia instead."),
  F("meningitis-mgkgday", "adults and children", [
     S(AMP_US, "primary", {"amountLow":150,"amountHigh":200,"unit":"mg","per":"kg"}, "Bacterial meningitis (mg/kg/day, every 3-4 h)"),
     S(AMP_UK, "second", {"amountLow":150,"amountHigh":150,"unit":"mg","per":"kg"}, "4.2 children 150 mg/kg daily IV")],
     note="UK value is the US low end; UK gives a child figure only."),
  F("renal", "renal impairment", [S(AMP_US, "primary", {}, "No renal dose table")], note="Neither label gives a renal table. UK says reduce dose or extend interval."),
 ],
 page=dict(
  adult=["Respiratory and soft tissue (40 kg or more): 250-500 mg every 6 hours IV/IM (US).",
         "GI and urinary infections: 500 mg every 6 hours (US).",
         "Meningitis and septicaemia: 150-200 mg/kg/day IV split every 3-4 hours (US). NTG uses 2 g IV every 6 hours (and 2 g every 4 hours for endocarditis and Listeria)."],
  paediatric=["Under 40 kg: 25-50 mg/kg/day split every 6-8 hours (US).","Meningitis: 150-200 mg/kg/day (US), 150 mg/kg/day (UK).","Neonates: dose by gestational and postnatal age (US Table 3, not yet transcribed; NTG page 113 has its own neonatal table)."],
  max="No maximum stated in either label.",
  renal=["No dose table in the US or UK label. The UK label says to reduce the dose or lengthen the interval. Removed by haemodialysis, not peritoneal dialysis (US)."],
  hepatic="No hepatic dose guidance in either label.",
  contraindications=["Past allergic reaction to any penicillin."],
  warnings=["Anaphylaxis","C. difficile diarrhoea"],
  boxed=None),
 flags=["UK SmPC dose table is scrambled on eMC; read the print version before relying on it.","Neonatal US Table 3 not transcribed.","No renal table in any source read. Needs a third source."]))

DRUGS.append(dict(id="penicillin-g-benzathine", name="Benzathine penicillin G", cls="Long-acting penicillin (beta-lactam)", routes=["deep IM only"],
 labels=[BPG_US, BPG_UK],
 facts=[
  F("adult-strep-single", "adults", [
     S(BPG_US, "primary", {"amount":1.2,"unit":"million units","per":"dose","route":"IM"}, "Streptococcal upper respiratory infection"),
     S(BPG_UK, "second", {"amount":1.2,"unit":"million units","per":"dose","route":"IM"}, "4.2 general therapy"),
     S(ntg(17), "second", {"amount":1.2,"unit":"million units","per":"dose","route":"IM"}, "Rheumatic fever, over 27 kg")]),
  F("syphilis-early", "adults", [
     S(BPG_US, "primary", {"amount":2.4,"unit":"million units","per":"dose","route":"IM"}, "Primary, secondary, early latent"),
     S(BPG_UK, "second", {"amount":2.4,"unit":"million units","per":"dose","route":"IM"}, "4.2 primary and secondary syphilis")]),
  F("syphilis-late", "adults", [
     S(BPG_US, "primary", {"amount":2.4,"unit":"million units","per":"dose","route":"IM","intervalHours":168}, "Late syphilis, 3 doses"),
     S(BPG_UK, "second", {"amount":2.4,"unit":"million units","per":"dose","route":"IM","intervalHours":168}, "4.2 late-stage syphilis, weekly x3")]),
  F("child-weight-band", "children", [
     S(BPG_US, "primary", {"amountLow":0.3,"amountHigh":0.6,"unit":"million units","per":"dose"}, "Under 60 lb (27 kg)"),
     S(BPG_UK, "second", {"amountLow":0.6,"amountHigh":0.6,"unit":"million units","per":"dose"}, "4.2 under 30 kg"),
     S(ntg(17), "second", {"amountLow":0.6,"amountHigh":0.6,"unit":"million units","per":"dose"}, "under 27 kg")],
     note="Weight cut-off differs: US and NTG 27 kg; UK 30 kg. US older children get 900,000 units; UK and NTG give 1.2 million above the cut-off."),
  F("congenital-syphilis", "infants", [
     S(BPG_US, "primary", {"amount":50000,"unit":"units","per":"kg"}, "Congenital syphilis, under 2 years"),
     S(BPG_UK, "second", {"amount":50000,"unit":"units","per":"kg"}, "4.2 congenital syphilis")]),
  F("rf-prophylaxis-interval", "secondary prevention of rheumatic fever", [
     S(BPG_US, "primary", {"amount":1.2,"unit":"million units","intervalHours":672}, "Prophylaxis: 1.2 million monthly (extraction paraphrased)"),
     S(BPG_UK, "second", {"amount":1.2,"unit":"million units","intervalHours":504}, "4.2 every 3-4 weeks (lower bound used)"),
     S(ntg(17), "second", {"amountLow":0.6,"amountHigh":1.2,"unit":"million units","intervalHours":504}, "comment: every 3 weeks")],
     note="US gives monthly; NTG every 3 weeks; UK every 3-4 weeks. US line came from a paraphrased extraction: re-read."),
 ],
 page=dict(
  adult=["Streptococcal throat infection: 1.2 million units once.","Primary, secondary or early latent syphilis: 2.4 million units once.","Late or tertiary syphilis: 2.4 million units weekly for 3 doses.","Yaws, bejel, pinta: 1.2 million units once.","Rheumatic fever prevention: 1.2 million units every 3-4 weeks (sources differ, see flags)."],
  paediatric=["Smaller children: 300,000-600,000 units once (US, under 27 kg). Older children: 900,000 units (US) or 1.2 million units (UK above 30 kg, NTG above 27 kg).","Congenital syphilis: 50,000 units/kg once."],
  max="UK: children's syphilis doses capped at 2.4 million units; no more than 5 mL per injection site.",
  renal=["US label: no dose table; toxicity risk may be higher in renal impairment.","UK SmPC: CrCl 15-59 give 75% of the dose; under 15 give 20-50% (max 1-3 million units/day)."],
  hepatic="No hepatic dose guidance. UK: caution; clearance may be delayed in severe combined liver and kidney failure.",
  contraindications=["Past allergic reaction to any penicillin.","UK adds: severe immediate reaction to another beta-lactam."],
  warnings=["Never inject into a vein or artery. UK: shock-like reactions after injection into a vein; blocked vessels and gangrene after injection into an artery, especially in children","Anaphylaxis","Severe skin reactions","C. difficile diarrhoea"],
  boxed="US boxed warning: for deep intramuscular use only. Never give intravenously."),
 flags=["Child weight band differs: 27 kg (US, NTG) vs 30 kg (UK); older-child dose 900,000 (US) vs 1.2 million (UK, NTG).","Rheumatic fever prophylaxis interval differs: monthly (US) vs every 3 weeks (NTG) vs 3-4 weeks (UK).","Renal adjustment is UK-only."]))

DRUGS.append(dict(id="piperacillin-tazobactam", name="Piperacillin-tazobactam", cls="Ureidopenicillin + beta-lactamase inhibitor", routes=["IV"],
 labels=[PT_US, PT_UK],
 facts=[
  F("adult-usual", "adults", [
     S(PT_US, "primary", {"amount":3.375,"unit":"g","per":"dose","route":"IV","intervalHours":6}, "Usual adult dose"),
     S(PT_UK, "second", {"amount":4.5,"unit":"g","per":"dose","route":"IV","intervalHours":8}, "4.2 usual dose 4 g/0.5 g q8h"),
     S(ntg(36), "second", {"amount":4.5,"unit":"g","per":"dose","route":"IV","intervalHours":6}, "4.5g IV q6h")],
     note="Three different usual regimens: 3.375 g q6h (US), 4.5 g q8h (UK), 4.5 g q6h (NTG)."),
  F("adult-hap", "adults, nosocomial pneumonia", [
     S(PT_US, "primary", {"amount":4.5,"unit":"g","per":"dose","route":"IV","intervalHours":6}, "Nosocomial pneumonia"),
     S(PT_UK, "second", {"amount":4.5,"unit":"g","per":"dose","route":"IV","intervalHours":6}, "4.2 severe pneumonia q6h (table scrambled)"),
     S(ntg(34), "second", {"amount":4.5,"unit":"g","per":"dose","route":"IV","intervalHours":6}, "4.5g IV q6h")]),
  F("renal-crcl-20-40", "adults, CrCl 20-40 mL/min", [
     S(PT_US, "primary", {"amount":2.25,"unit":"g","per":"dose","intervalHours":6}, "Renal table, usual"),
     S(PT_UK, "second", {"amount":4.5,"unit":"g","per":"dose","intervalHours":8}, "4.2 renal: max 4 g/0.5 g q8h")]),
  F("renal-crcl-under-20", "adults, CrCl under 20 mL/min", [
     S(PT_US, "primary", {"amount":2.25,"unit":"g","per":"dose","intervalHours":8}, "Renal table, usual"),
     S(PT_UK, "second", {"amount":4.5,"unit":"g","per":"dose","intervalHours":12}, "4.2 renal: max 4 g/0.5 g q12h")]),
  F("peds-2-12y", "children 2-12 years", [
     S(PT_UK, "primary", {"amount":100,"unit":"mg","per":"kg","route":"IV","intervalHours":8,"max":4.5}, "4.2 cIAI 100 mg/kg piperacillin q8h")],
     note="US paediatric section not yet extracted. Single source."),
 ],
 page=dict(
  adult=["Usual: 3.375 g every 6 hours (US), 4.5 g every 8 hours (UK), 4.5 g every 6 hours (NTG). Sources differ, see flags.","Hospital-acquired pneumonia and neutropenic fever: 4.5 g every 6 hours (all three agree)."],
  paediatric=["2-12 years: 100 mg/kg (piperacillin part) every 8 hours for intra-abdominal infection; 80 mg/kg every 6 hours for neutropenic fever; no more than 4.5 g per dose (UK).","Neonates: NTG page 113 doses by postmenstrual age.","US paediatric dosing: not yet extracted."],
  max="UK: no more than 4 g/0.5 g per paediatric dose.",
  renal=["US: CrCl 20-40 gives 2.25 g every 6 hours (3.375 g for pneumonia); under 20 gives 2.25 g every 8 hours (every 6 for pneumonia); haemodialysis 2.25 g every 12 hours (every 8 hours for pneumonia).","UK: CrCl 20-40 up to 4.5 g every 8 hours; under 20 up to 4.5 g every 12 hours."],
  hepatic="No dose change in liver disease (US and UK).",
  contraindications=["Past allergic reaction to penicillins, cephalosporins or beta-lactamase inhibitors."],
  warnings=["Hypersensitivity","Severe skin reactions","Haemophagocytic lymphohistiocytosis","Rhabdomyolysis","Bleeding and low blood counts","Nervous system effects","Kidney injury in critically ill patients","Electrolyte effects","C. difficile diarrhoea","Resistance"],
  boxed=None),
 flags=["Usual adult dose differs across US, UK and NTG.","Renal doses differ: US reduces each dose; UK keeps 4.5 g and lengthens the interval.","US paediatric dosing not yet extracted; UK is the only paediatric source."]))

DRUGS.append(dict(id="cefazolin", name="Cefazolin", cls="First-generation cephalosporin", routes=["IV","IM"],
 labels=[CFZ_US, CFZ_UK],
 facts=[
  F("adult-severe-daily", "adults, severe infections", [
     S(CFZ_US, "primary", {"maxDaily":6,"unit":"g","route":"IV"}, "Severe: 1-1.5 g every 6 h (6 g/day at the top)"),
     S(CFZ_UK, "second", {"maxDaily":6,"unit":"g","route":"IV"}, "4.2 severe: up to 6 g/day"),
     S(ntg(53), "second", {"maxDaily":6,"unit":"g","route":"IV"}, "1-2g q8h (6 g/day at the top)")]),
  F("renal-crcl-11-34", "adults, CrCl 11-34 mL/min", [
     S(CFZ_US, "primary", {"intervalHours":12}, "Renal: half the usual dose every 12 h"),
     S(CFZ_UK, "second", {"intervalHours":12}, "4.2 renal: half dose every 12 h")]),
  F("renal-crcl-10-or-less", "adults, CrCl 10 mL/min or less", [
     S(CFZ_US, "primary", {"amountLow":18,"amountHigh":24,"unit":"hours"}, "Renal: half dose every 18-24 h"),
     S(CFZ_UK, "second", {"amountLow":18,"amountHigh":24,"unit":"hours"}, "4.2 renal: half dose every 18-24 h")]),
  F("peds-daily", "children over 1 month", [
     S(CFZ_US, "primary", {"amountLow":25,"amountHigh":50,"unit":"mg","per":"kg","max":100}, "Pediatric mg/kg/day, up to 100 severe"),
     S(CFZ_UK, "second", {"amountLow":25,"amountHigh":50,"unit":"mg","per":"kg","max":100}, "4.2 children mg/kg/day, up to 100")]),
 ],
 page=dict(
  adult=["Moderate to severe infections: 500 mg-1 g every 6-8 hours.","Mild Gram-positive infections: 250-500 mg every 8 hours.","Uncomplicated urinary infection: 1 g every 12 hours.","Severe infections such as endocarditis or septicaemia: 1-1.5 g every 6 hours (US). NTG: 1-2 g every 8 hours."],
  paediatric=["25-50 mg/kg/day in 3-4 doses; up to 100 mg/kg/day for severe infections (US and UK agree).","Not recommended in premature babies or under 1 month."],
  max="Usually up to 6 g/day. The US label notes up to 12 g/day has been used rarely.",
  renal=["CrCl 55 or more: usual dose.","CrCl 35-54: usual dose, at least 8 hours apart (UK; US row not extracted).","CrCl 11-34: half the usual dose every 12 hours.","CrCl 10 or less: half the usual dose every 18-24 hours.","Children (UK): CrCl 20-40 give 25% of the daily dose split 12-hourly; CrCl 5-20 give 10% once daily."],
  hepatic="No hepatic dose guidance in either label.",
  contraindications=["Known allergy to cephalosporins. UK adds: severe reaction to any other beta-lactam.","Lidocaine-containing solutions are for IM use only, never IV."],
  warnings=["Hypersensitivity","Pseudomembranous colitis","Seizures in renal impairment (newer US label)","Low prothrombin activity (newer US label)"],
  boxed=None),
 flags=["NTG page 89 prints 'Cefazolin (1-2mg 8h)': mg looks like a print error for g. Not used as a source.","US CrCl 35-54 row not extracted; page uses the UK row.","Paediatric renal rows are UK-only."]))

DRUGS.append(dict(id="cephalexin", name="Cephalexin (cefalexin)", cls="First-generation cephalosporin", routes=["oral"],
 labels=[CLX_US, CLX_UK],
 facts=[
  F("adult-usual", "adults", [
     S(CLX_US, "primary", {"amount":250,"unit":"mg","per":"dose","route":"oral","intervalHours":6}, "Usual 250 mg every 6 h"),
     S(CLX_UK, "second", {"amount":250,"unit":"mg","per":"dose","route":"oral","intervalHours":6}, "4.2 usual 250 mg every 6 h")]),
  F("adult-max-daily", "adults", [
     S(CLX_US, "primary", {"maxDaily":4,"unit":"g"}, "Up to 4 g daily"),
     S(CLX_UK, "second", {"maxDaily":4,"unit":"g"}, "4.2 1-4 g daily")]),
  F("peds-daily", "children over 1 year", [
     S(CLX_US, "primary", {"amountLow":25,"amountHigh":50,"unit":"mg","per":"kg"}, "Pediatric mg/kg/day"),
     S(ntg(53), "second", {"amountLow":25,"amountHigh":50,"unit":"mg","per":"kg"}, "25-50 mg/kg/day")]),
  F("renal-crcl-15-29", "adults, CrCl 15-29 mL/min", [
     S(CLX_US, "primary", {"amount":250,"unit":"mg","per":"dose"}, "Renal table: 250 mg every 8-12 h")], note="UK SmPC has no renal table. Single source."),
 ],
 page=dict(
  adult=["Usual: 250 mg every 6 hours, or 500 mg every 12 hours for some infections.","More severe infections: up to 4 g a day in 2-4 doses.","NTG skin infections: 500 mg every 6 hours."],
  paediatric=["Over 1 year: 25-50 mg/kg/day in divided doses (US and NTG agree).","Ear infection: 75-100 mg/kg/day (US). Severe infections: 50-100 mg/kg/day (US).","UK gives fixed doses by age instead: 125 mg every 8 hours under 5 years, 250 mg every 8 hours from 5 years."],
  max="4 g a day (US and UK agree).",
  renal=["CrCl 30-59: usual dose, but no more than 1 g a day.","CrCl 15-29: 250 mg every 8 or 12 hours.","CrCl 5-14, not on dialysis: 250 mg every 24 hours.","CrCl 1-4, not on dialysis: 250 mg every 48 or 60 hours.","Haemodialysis: the US label has too little data; the UK caps it at 500 mg a day."],
  hepatic="No hepatic dose guidance in either label.",
  contraindications=["Known allergy to cephalexin or other cephalosporins."],
  warnings=["Hypersensitivity","C. difficile diarrhoea","Positive direct Coombs test","Seizures, especially in kidney disease","Prolonged prothrombin time","Resistance"],
  boxed=None),
 flags=["Renal table is US-only; UK gives only 'reduce if markedly impaired'.","Dialysis: US says insufficient data; UK says max 500 mg/day."]))

DRUGS.append(dict(id="cefuroxime", name="Cefuroxime", cls="Second-generation cephalosporin", routes=["IV","IM","oral (axetil)"],
 labels=[CXM_US, CXM_UK, CXM_US_ORAL],
 facts=[
  F("adult-iv-range", "adults", [
     S(CXM_US, "primary", {"amountLow":0.75,"amountHigh":1.5,"unit":"g","per":"dose","intervalHours":8}, "Usual 750 mg-1.5 g every 8 h"),
     S(CXM_UK, "second", {"amountLow":0.75,"amountHigh":1.5,"unit":"g","per":"dose","intervalHours":8}, "4.2 750 mg-1.5 g every 8 h"),
     S(ntg(53), "second", {"amount":1.5,"unit":"g","per":"dose","intervalHours":8}, "1.5g q8h")], note="NTG gives the top of the range only."),
  F("adult-severe", "adults, life-threatening infection", [
     S(CXM_US, "primary", {"amount":1.5,"unit":"g","per":"dose","intervalHours":6}, "1.5 g every 6 h"),
     S(CXM_UK, "second", {"amount":0.75,"unit":"g","per":"dose","intervalHours":6}, "4.2 750 mg every 6 h IV (or 1.5 g every 8 h)")], note="Table partly scrambled on eMC; recheck."),
  F("renal-crcl-10-20", "adults, CrCl 10-20 mL/min", [
     S(CXM_US, "primary", {"amount":750,"unit":"mg","per":"dose","intervalHours":12}, "Renal table"),
     S(CXM_UK, "second", {"amount":750,"unit":"mg","per":"dose","intervalHours":12}, "4.2 renal: 750 mg twice daily")]),
  F("renal-crcl-under-10", "adults, CrCl under 10 mL/min", [
     S(CXM_US, "primary", {"amount":750,"unit":"mg","per":"dose","intervalHours":24}, "Renal table"),
     S(CXM_UK, "second", {"amount":750,"unit":"mg","per":"dose","intervalHours":24}, "4.2 renal: 750 mg once daily")]),
  F("peds-iv-daily", "children over 3 months", [
     S(CXM_US, "primary", {"amountLow":50,"amountHigh":100,"unit":"mg","per":"kg"}, "Pediatric mg/kg/day"),
     S(CXM_UK, "second", {"amountLow":30,"amountHigh":100,"unit":"mg","per":"kg"}, "4.2 children <40 kg mg/kg/day")], note="Low end differs; high end agrees."),
  F("adult-oral", "adults and 13 years or older", [
     S(CXM_US_ORAL, "primary", {"amount":500,"unit":"mg","per":"dose","route":"oral","intervalHours":12}, "AECB / Lyme 500 mg every 12 h"),
     S(ntg(81), "second", {"amount":500,"unit":"mg","per":"dose","route":"oral","intervalHours":12}, "Tab Cefuroxime 500 mg BD")]),
 ],
 page=dict(
  adult=["IV/IM: 750 mg-1.5 g every 8 hours. 750 mg for uncomplicated infections, 1.5 g for severe ones.","Life-threatening infections: 1.5 g every 6 hours (US). UK: 750 mg every 6 hours or 1.5 g every 8 hours.","Surgical prophylaxis: 1.5 g IV just before surgery.","Oral (axetil): 250-500 mg every 12 hours depending on infection; uncomplicated gonorrhoea 1 g once; early Lyme disease 500 mg every 12 hours for 20 days (US)."],
  paediatric=["Over 3 months: 50-100 mg/kg/day IV split every 6-8 hours (US). UK: 30-100 mg/kg/day, 60 mg/kg/day for most.","Bone and joint: 150 mg/kg/day (US). Meningitis: 200-240 mg/kg/day (US).","Newborns to 3 weeks: 30-100 mg/kg/day in 2-3 doses (UK)."],
  max="Meningitis: no more than 3 g every 8 hours (US). UK: no more than 750 mg per IM site; doses over 1.5 g go IV.",
  renal=["CrCl over 20: usual dose.","CrCl 10-20: 750 mg every 12 hours.","CrCl under 10: 750 mg every 24 hours.","Haemodialysis: an extra dose at the end of each session."],
  hepatic="No hepatic dose guidance in the US label. UK: liver disease is not expected to change levels.",
  contraindications=["Known allergy to cephalosporins. UK adds: severe reaction to any other beta-lactam."],
  warnings=["Hypersensitivity","C. difficile diarrhoea"],
  boxed=None),
 flags=["Severe adult dose differs: 1.5 g every 6 h (US) vs 750 mg every 6 h or 1.5 g every 8 h (UK). UK table partly scrambled on eMC.","Paediatric low end: 50 (US) vs 30 (UK) mg/kg/day.","NTG page 58 gives 1.5 g every 12 h for one row; other rows give every 8 h."]))

DRUGS.append(dict(id="ceftriaxone", name="Ceftriaxone", cls="Third-generation cephalosporin", routes=["IV","IM"],
 labels=[CRO_US, CRO_UK],
 facts=[
  F("adult-daily", "adults", [
     S(CRO_US, "primary", {"amountLow":1,"amountHigh":2,"unit":"g","per":"dose","intervalHours":24}, "1-2 g once daily"),
     S(CRO_UK, "second", {"amountLow":1,"amountHigh":2,"unit":"g","per":"dose","intervalHours":24}, "4.2 1-2 g once daily"),
     S(ntg(34), "second", {"amount":2,"unit":"g","per":"dose","intervalHours":24}, "2g IV OD")]),
  F("adult-max-daily", "adults", [
     S(CRO_US, "primary", {"maxDaily":4,"unit":"g"}, "Not more than 4 g/day"),
     S(CRO_UK, "second", {"maxDaily":4,"unit":"g"}, "4.2 2-4 g once daily"),
     S(ntg(18), "second", {"maxDaily":4,"unit":"g"}, "2g IV q12h")]),
  F("gonorrhoea-im", "adults, uncomplicated gonorrhoea", [
     S(CRO_US, "primary", {"amount":250,"unit":"mg","per":"dose","route":"IM"}, "250 mg IM single dose"),
     S(ntg(42), "second", {"amount":500,"unit":"mg","per":"dose","route":"IM"}, "500mg IM Stat")]),
  F("peds-meningitis", "children, meningitis", [
     S(CRO_US, "primary", {"amount":100,"unit":"mg","per":"kg","maxDaily":4}, "100 mg/kg/day, not over 4 g"),
     S(CRO_UK, "second", {"amount":100,"unit":"mg","per":"kg","maxDaily":4}, "4.2 80-100 mg/kg once daily, max 4 g (top of range)"),
     S(ntg(24), "second", {"amount":100,"unit":"mg","per":"kg"}, "CNS table 50 mg/kg 12 hrly")]),
  F("peds-other", "children, other serious infections", [
     S(CRO_US, "primary", {"amountLow":50,"amountHigh":75,"unit":"mg","per":"kg"}, "50-75 mg/kg/day"),
     S(CRO_UK, "second", {"amountLow":50,"amountHigh":80,"unit":"mg","per":"kg"}, "4.2 50-80 mg/kg once daily")]),
 ],
 page=dict(
  adult=["1-2 g once a day, or the same total split twice a day. Up to 4 g a day.","Meningitis and other CNS infections: NTG uses 2 g IV every 12 hours.","Uncomplicated gonorrhoea: 250 mg IM once (US label); NTG uses 500 mg IM once.","Surgical prophylaxis: 1 g IV once before surgery (US)."],
  paediatric=["Serious infections other than meningitis: 50-75 mg/kg/day (US); 50-80 mg/kg once daily (UK).","Meningitis: 100 mg/kg/day, no more than 4 g (US and UK agree; NTG 50 mg/kg every 12 hours).","Newborns 0-14 days (UK): 20-50 mg/kg once daily, never over 50 mg/kg/day."],
  max="4 g a day.",
  renal=["No change for kidney or liver disease alone.","With both significant kidney and liver disease: no more than 2 g a day (US). UK: no more than 2 g a day when CrCl is under 10."],
  hepatic="No change in mild to moderate liver disease if kidneys are normal.",
  contraindications=["Allergy to ceftriaxone or other cephalosporins (UK adds other beta-lactams).","Premature newborns up to 41 weeks postmenstrual age.","Newborns with jaundice (high bilirubin).","Newborns up to 28 days who need IV calcium, including calcium-containing drips.","Lidocaine-containing solutions: IM only, never IV."],
  warnings=["Hypersensitivity","Precipitates with calcium products","Neurological reactions","C. difficile diarrhoea","Haemolytic anaemia"],
  boxed=None),
 flags=["Gonorrhoea dose: 250 mg (US label) vs 500 mg (NTG).","Combined renal and hepatic cap: wording differs (US: both impaired; UK: CrCl under 10).","US label is the Xellia generic of 2022; US quotes were browser-checked against print on 15 Dec."]))

DRUGS.append(dict(id="ceftazidime", name="Ceftazidime", cls="Third-generation cephalosporin (antipseudomonal)", routes=["IV","IM"],
 labels=[CAZ_US, CAZ_UK],
 facts=[
  F("adult-severe", "adults, severe infections", [
     S(CAZ_US, "primary", {"amount":2,"unit":"g","per":"dose","route":"IV","intervalHours":8}, "Very severe / meningitis 2 g every 8 h"),
     S(CAZ_UK, "second", {"amount":2,"unit":"g","per":"dose","route":"IV","intervalHours":8}, "4.2 febrile neutropenia 2 g every 8 h"),
     S(ntg(21), "second", {"amount":2,"unit":"g","per":"dose","route":"IV","intervalHours":8}, "2g IV q8h")]),
  F("adult-max-daily", "adults", [
     S(CAZ_US, "primary", {"maxDaily":6,"unit":"g"}, "Maximum 6 g/day"),
     S(CAZ_UK, "second", {"maxDaily":9,"unit":"g"}, "4.2 cystic fibrosis up to 9 g/day")]),
  F("renal-crcl-31-50", "adults, CrCl 31-50", [
     S(CAZ_US, "primary", {"amount":1,"unit":"g","per":"dose","intervalHours":12}, "Renal table"),
     S(CAZ_UK, "second", {"amount":1,"unit":"g","per":"dose","intervalHours":12}, "4.2 renal table")]),
  F("renal-crcl-16-30", "adults, CrCl 16-30", [
     S(CAZ_US, "primary", {"amount":1,"unit":"g","per":"dose","intervalHours":24}, "Renal table"),
     S(CAZ_UK, "second", {"amount":1,"unit":"g","per":"dose","intervalHours":24}, "4.2 renal table")]),
  F("renal-crcl-6-15", "adults, CrCl 6-15", [
     S(CAZ_US, "primary", {"amount":0.5,"unit":"g","per":"dose","intervalHours":24}, "Renal table"),
     S(CAZ_UK, "second", {"amount":0.5,"unit":"g","per":"dose","intervalHours":24}, "4.2 renal table")]),
  F("renal-crcl-under-5", "adults, CrCl under 5", [
     S(CAZ_US, "primary", {"amount":0.5,"unit":"g","per":"dose","intervalHours":48}, "Renal table"),
     S(CAZ_UK, "second", {"amount":0.5,"unit":"g","per":"dose","intervalHours":48}, "4.2 renal table")]),
  F("peds-max-daily", "children", [
     S(CAZ_US, "primary", {"maxDaily":6,"unit":"g"}, "Up to 6 g/day"),
     S(CAZ_UK, "second", {"maxDaily":6,"unit":"g"}, "4.2 max 6 g/day")]),
  F("neonate", "neonates", [
     S(CAZ_US, "primary", {"amount":30,"unit":"mg","per":"kg","intervalHours":12}, "Neonates 0-4 weeks 30 mg/kg every 12 h"),
     S(CAZ_UK, "second", {"amountLow":12.5,"amountHigh":30,"unit":"mg","per":"kg","intervalHours":12}, "4.2 25-60 mg/kg/day in 2 doses")], note="UK range per dose derived by halving the daily range; US value is the UK top end."),
 ],
 page=dict(
  adult=["Usual: 1 g every 8-12 hours (US). UK: 1-2 g every 8 hours.","Severe infections, meningitis, febrile neutropenia: 2 g IV every 8 hours (US, UK and NTG agree).","Uncomplicated urinary infection: 250 mg every 12 hours; complicated: 500 mg every 8-12 hours (US).","Bone and joint: 2 g every 12 hours (US)."],
  paediatric=["1 month to 12 years: 30-50 mg/kg every 8 hours, up to 6 g a day (US). UK: 100-150 mg/kg/day in 3 doses, up to 6 g a day.","Newborns up to 4 weeks: 30 mg/kg every 12 hours (US). UK: 25-60 mg/kg/day in 2 doses."],
  max="US: 6 g a day. UK: up to 9 g a day in cystic fibrosis; over 80 years usually no more than 3 g a day.",
  renal=["CrCl 31-50: 1 g every 12 hours.","CrCl 16-30: 1 g every 24 hours.","CrCl 6-15: 500 mg every 24 hours.","CrCl under 5: 500 mg every 48 hours."],
  hepatic="No dose change in liver disease (US). UK: no change in mild to moderate disease; no data in severe.",
  contraindications=["Allergy to ceftazidime or other cephalosporins. UK adds: severe reaction to another beta-lactam."],
  warnings=["Hypersensitivity","C. difficile diarrhoea"],
  boxed=None),
 flags=["Adult maximum: 6 g/day (US) vs 9 g/day in cystic fibrosis (UK).","US label text dates from 2017. A newer US label (Tazicef, Hospira) exists and should replace it.","Renal table identical in US and UK."]))
