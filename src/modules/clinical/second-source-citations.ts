/**
 * Second sources used by the cross-check (second-source.ts). Kept apart from the checks so the app's
 * citation list can load at start-up without the 10 KB table of checks.
 */
import type { Citation } from "../../core/types.js";

const ON = "2026-12-15";

export const SECOND_CITATIONS: Record<string, Citation> = {
  "kapur-2019-esett": {
    id: "kapur-2019-esett", kind: "original-paper",
    title: "Randomized Trial of Three Anticonvulsant Medications for Status Epilepticus (ESETT)",
    publisher: "N Engl J Med 381(22):2103-2113", edition: "2019", doi: "10.1056/NEJMoa1905795", pmid: "31774955",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7098487", accessed: ON,
  },
  "silbergleit-2011-rampart": {
    id: "silbergleit-2011-rampart", kind: "original-paper",
    title: "RAMPART: a double-blind randomized clinical trial of IM midazolam versus IV lorazepam in the prehospital treatment of status epilepticus (methods)",
    publisher: "Epilepsia 52 Suppl 8:45-47", edition: "2011", doi: "10.1111/j.1528-1167.2011.03235.x", pmid: "21967361",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3211107", accessed: ON,
  },
  "treiman-1998-vacs": {
    id: "treiman-1998-vacs", kind: "original-paper",
    title: "A comparison of four treatments for generalized convulsive status epilepticus (VA Cooperative Study)",
    publisher: "N Engl J Med 339(12):792-798", edition: "1998", doi: "10.1056/NEJM199809173391202", pmid: "9738086",
    url: "https://pubmed.ncbi.nlm.nih.gov/9738086/", accessed: ON,
  },
  "phenytoin-inj-label-hikma-2025": {
    id: "phenytoin-inj-label-hikma-2025", kind: "drug-label",
    title: "Phenytoin sodium injection prescribing information, sections 2.1-2.2 and pediatric dosing",
    publisher: "Hikma Pharmaceuticals USA (DailyMed)", edition: "Revised 1/2025",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a52cf1bd-dc1f-47be-aba8-29066d9a50fb", accessed: ON,
  },
  "dilantin-inj-label-2017": {
    id: "dilantin-inj-label-2017", kind: "drug-label",
    title: "Dilantin (phenytoin sodium) injection prescribing information, sections 2.1-2.3 and 2.8",
    publisher: "Pfizer", edition: "Revised 10/2017",
    url: "https://labeling.pfizer.com/ShowLabeling.aspx?id=769", accessed: ON,
  },
  "campbell-2018-extend-ia-tnk": {
    id: "campbell-2018-extend-ia-tnk", kind: "original-paper",
    title: "Tenecteplase versus Alteplase before Thrombectomy for Ischemic Stroke (EXTEND-IA TNK)",
    publisher: "N Engl J Med 378(17):1573-1582", edition: "2018", doi: "10.1056/NEJMoa1716405", pmid: "29694815",
    url: "https://pubmed.ncbi.nlm.nih.gov/29694815/", accessed: ON,
  },
  "actilyse-smpc-uk-2026": {
    id: "actilyse-smpc-uk-2026", kind: "drug-label",
    title: "Actilyse (alteplase) Summary of Product Characteristics, section 4.2, acute ischaemic stroke",
    publisher: "Boehringer Ingelheim (UK electronic medicines compendium)", edition: "Revised 04/2026",
    url: "https://www.medicines.org.uk/emc/medicine/308", accessed: ON,
  },
  "dghs-stg-snakebite-2016": {
    id: "dghs-stg-snakebite-2016", kind: "guideline",
    title: "Standard Treatment Guidelines: Snakebite (earlier edition)",
    publisher: "Directorate General of Health Services, MoHFW, Government of India, with NHSRC", edition: "June 2016",
    url: "https://clinicalestablishments.mohfw.gov.in/sites/default/files/standard-treatment-guidelines/3941.pdf", accessed: ON,
  },
  "cardona-2020-wao-anaphylaxis": {
    id: "cardona-2020-wao-anaphylaxis", kind: "guideline",
    title: "World Allergy Organization anaphylaxis guidance 2020, Table 6 intramuscular epinephrine doses",
    publisher: "World Allergy Organ J 13(10):100472", edition: "2020", doi: "10.1016/j.waojou.2020.100472", pmid: "33204386",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7607509", accessed: ON,
  },
  "kcl-label-baxter-2026": {
    id: "kcl-label-baxter-2026", kind: "drug-label",
    title: "Potassium Chloride Injection (Viaflex Plus) prescribing information, Dosage and Administration",
    publisher: "Baxter Healthcare (DailyMed)", edition: "Rev. 01/2026",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=092ddee4-572d-4771-8d95-880cea01097e", accessed: ON,
  },
  "mannitol-label-bbraun-2023": {
    id: "mannitol-label-bbraun-2023", kind: "drug-label",
    title: "Mannitol Injection 20% USP prescribing information, section 2.2",
    publisher: "B. Braun Medical (DailyMed)", edition: "Revised 8/2023",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d12cc802-b538-4065-a264-f474ff3b3043", accessed: ON,
  },
  "nice-cg191-pneumonia": {
    id: "nice-cg191-pneumonia", kind: "guideline",
    title: "Pneumonia in adults: diagnosis and management (CG191), Boxes 1-2: CRB65 and CURB65",
    publisher: "National Institute for Health and Care Excellence", edition: "2014, amended 2023",
    url: "https://www.nice.org.uk/guidance/CG191/chapter/recommendations", accessed: ON,
  },
  "niddk-egfr-adults-2025": {
    id: "niddk-egfr-adults-2025", kind: "reference-calculator",
    title: "eGFR Equations for Adults: 2021 CKD-EPI creatinine equation",
    publisher: "National Institute of Diabetes and Digestive and Kidney Diseases (NIH)", edition: "Last reviewed May 2025",
    url: "https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/glomerular-filtration-rate-equations/adults", accessed: ON,
  },
  "tikosyn-label-2023": {
    id: "tikosyn-label-2023", kind: "drug-label",
    title: "Tikosyn (dofetilide) prescribing information, creatinine clearance formula in Dosage and Administration",
    publisher: "Pfizer", edition: "Revised 8/2023",
    url: "https://labeling.pfizer.com/ShowLabeling.aspx?id=639", accessed: ON,
  },
  "kim-2021-meld3": {
    id: "kim-2021-meld3", kind: "original-paper",
    title: "MELD 3.0: The Model for End-Stage Liver Disease Updated for the Modern Era",
    publisher: "Gastroenterology 161(6):1887-1895", edition: "2021", doi: "10.1053/j.gastro.2021.08.050", pmid: "34481845",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8608337", accessed: ON,
  },
  "matthay-2024-global-ards": {
    id: "matthay-2024-global-ards", kind: "guideline",
    title: "A New Global Definition of Acute Respiratory Distress Syndrome, Table 1",
    publisher: "Am J Respir Crit Care Med 209(1):37-47", edition: "2024", doi: "10.1164/rccm.202303-0558WS", pmid: "37487152",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10870872", accessed: ON,
  },
  "who-obesity-factsheet-2026": {
    id: "who-obesity-factsheet-2026", kind: "guideline",
    title: "Obesity and overweight (fact sheet)",
    publisher: "World Health Organization", edition: "7 October 2026",
    url: "https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight", accessed: ON,
  },
  "who-2004-asian-bmi": {
    id: "who-2004-asian-bmi", kind: "guideline",
    title: "Appropriate body-mass index for Asian populations and its implications for policy and intervention strategies (WHO Expert Consultation)",
    publisher: "Lancet 363(9403):157-163", edition: "2004", doi: "10.1016/S0140-6736(03)15268-3", pmid: "14726171",
    url: "https://pubmed.ncbi.nlm.nih.gov/14726171/", accessed: ON,
  },
  "verbraecken-2006-bsa": {
    id: "verbraecken-2006-bsa", kind: "original-paper",
    title: "Body surface area in normal-weight, overweight, and obese adults. A comparison study",
    publisher: "Metabolism 55(4):515-524", edition: "2006", doi: "10.1016/j.metabol.2005.11.004", pmid: "16546483",
    url: "https://pubmed.ncbi.nlm.nih.gov/16546483/", accessed: ON,
  },
  "msd-acid-base-table": {
    id: "msd-acid-base-table", kind: "review",
    title: "Primary Changes and Compensations in Simple Acid-Base Disorders (table)",
    publisher: "MSD Manual Professional Edition", edition: "Copyright 2026",
    url: "https://www.msdmanuals.com/professional/multimedia/table/primary-changes-and-compensations-in-simple-acid-base-disorders", accessed: ON,
  },
  "msd-hypocalcemia-2025": {
    id: "msd-hypocalcemia-2025", kind: "review",
    title: "Hypocalcemia",
    publisher: "MSD Manual Professional Edition", edition: "Full review June 2025",
    url: "https://www.msdmanuals.com/professional/nephrology/electrolyte-disorders/hypocalcemia", accessed: ON,
  },
  "uiowa-osmolal-gap": {
    id: "uiowa-osmolal-gap", kind: "institutional-protocol",
    title: "Osmolality Gap: Calculation and Interpretation",
    publisher: "University of Iowa Health Care, Laboratory Services Handbook", edition: "formula adopted November 2009",
    url: "https://www.healthcare.uiowa.edu/path_handbook/Appendix/Chem/OSMO_GAP.html", accessed: ON,
  },
  "bbraun-lr-label-2025": {
    id: "bbraun-lr-label-2025", kind: "drug-label",
    title: "Lactated Ringer's Injection USP prescribing information, Description",
    publisher: "B. Braun Medical (DailyMed)", edition: "Revised 10/2025",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d3d29c8f-c326-4097-814a-7f4e08c67068", accessed: ON,
  },
  "baxter-hypertonic-nacl-2018": {
    id: "baxter-hypertonic-nacl-2018", kind: "drug-label",
    title: "3% and 5% Sodium Chloride Injection USP (Viaflex) label",
    publisher: "Baxter Healthcare (FDA label text, NDC 0338-0054 and 0338-0056)", edition: "Rev. May 2018",
    url: "https://ndclist.com/ndc/0338-0054/label", accessed: ON,
  },
};
