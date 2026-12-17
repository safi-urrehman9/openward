import type { Citation } from "../../core/types.js";
import { SCORE_CITATIONS } from "./citations-scores.js";
import { SECOND_CITATIONS } from "./second-source-citations.js";

/**
 * The citation registry. Every SourcedConstant and every test vector points at an id here.
 * "accessed" is the date a maintainer last opened the source.
 */
export const CITATIONS: Record<string, Citation> = {
  "lim-2003-curb65": {
    id: "lim-2003-curb65", kind: "original-paper",
    title: "Defining community acquired pneumonia severity on presentation to hospital: an international derivation and validation study",
    publisher: "Thorax 58(5):377-382", edition: "2003", doi: "10.1136/thorax.58.5.377", pmid: "12728155",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC1746657", accessed: "2026-12-13",
  },
  "activase-label-2022": {
    id: "activase-label-2022", kind: "drug-label",
    title: "Activase (alteplase) prescribing information, section 2.1 Acute Ischemic Stroke",
    publisher: "Genentech", edition: "Revised 09/2022",
    url: "https://www.gene.com/download/pdf/activase_prescribing.pdf", accessed: "2026-12-13",
  },
  "tnkase-label-2025": {
    id: "tnkase-label-2025", kind: "drug-label",
    title: "TNKase (tenecteplase) prescribing information, section 2.1 Acute Ischemic Stroke, Table 1 weight-based dosing",
    publisher: "Genentech", edition: "Revised 02/2025",
    url: "https://www.gene.com/download/pdf/tnkase_prescribing.pdf", accessed: "2026-12-13",
  },
  "cockcroft-gault-1976": {
    id: "cockcroft-gault-1976", kind: "original-paper",
    title: "Prediction of creatinine clearance from serum creatinine",
    publisher: "Nephron 16(1):31-41", edition: "1976", doi: "10.1159/000180580", pmid: "1244564",
    url: "https://pubmed.ncbi.nlm.nih.gov/1244564/", accessed: "2026-12-13",
  },
  "ckd-epi-2021": {
    id: "ckd-epi-2021", kind: "original-paper",
    title: "New Creatinine- and Cystatin C-Based Equations to Estimate GFR without Race (Inker et al.); equation as published by the National Kidney Foundation",
    publisher: "N Engl J Med 385:1737-1749 / National Kidney Foundation", edition: "2021",
    doi: "10.1056/NEJMoa2102953", pmid: "34554658",
    url: "https://www.kidney.org/professionals/ckd-epi-creatinine-equation-2021", accessed: "2026-12-13",
  },
  "kdigo-2024-ckd": {
    id: "kdigo-2024-ckd", kind: "guideline",
    title: "KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD (GFR categories G1-G5)",
    publisher: "Kidney International 105(4S):S117-S314", edition: "2024", doi: "10.1016/j.kint.2023.10.018",
    url: "https://kdigo.org/guidelines/ckd-evaluation-and-management/", accessed: "2026-12-13",
  },
  "bazett-1920": {
    id: "bazett-1920", kind: "original-paper",
    title: "An analysis of the time-relations of electrocardiograms", publisher: "Heart 7:353-370", edition: "1920",
    url: "https://doi.org/10.1111/j.1542-474X.1997.tb00325.x", accessed: "2026-12-13",
  },
  "fridericia-1920": {
    id: "fridericia-1920", kind: "original-paper",
    title: "Die Systolendauer im Elektrokardiogramm bei normalen Menschen und bei Herzkranken",
    publisher: "Acta Med Scand 53:469-486", edition: "1920",
    url: "https://doi.org/10.1111/j.0954-6820.1920.tb18266.x", accessed: "2026-12-13",
  },
  "sagie-1992-framingham": {
    id: "sagie-1992-framingham", kind: "original-paper",
    title: "An improved method for adjusting the QT interval for heart rate (the Framingham Heart Study)",
    publisher: "Am J Cardiol 70(7):797-801", edition: "1992", doi: "10.1016/0002-9149(92)90562-d", pmid: "1519533",
    url: "https://pubmed.ncbi.nlm.nih.gov/1519533/", accessed: "2026-12-13",
  },
  "ucsf-acid-base": {
    id: "ucsf-acid-base", kind: "institutional-protocol",
    title: "Algorithm for Acid-Base Disorders (expected compensation, anion gap)",
    publisher: "UCSF Hospital Handbook", edition: "current web edition",
    url: "https://hospitalhandbook.ucsf.edu/node/1251", accessed: "2026-12-13",
  },
  "merck-henderson-hasselbalch": {
    id: "merck-henderson-hasselbalch", kind: "reference-calculator",
    title: "Henderson-Hasselbach Equation: pH = 6.1 + log(HCO3 / (0.03 × PaCO2)), citing Bleich HL, J Clin Invest 1969;48:1689-96 (PMID 4898409)",
    publisher: "Merck Manual Professional Edition, medical calculators", edition: "current web edition", pmid: "4898409",
    url: "https://www.merckmanuals.com/medical-calculators/HendersonHasselbach.htm", accessed: "2026-12-13",
  },
  "rastegar-2007-delta": {
    id: "rastegar-2007-delta", kind: "review",
    title: "Use of the ΔAG/ΔHCO3- ratio in the diagnosis of mixed acid-base disorders",
    publisher: "J Am Soc Nephrol 18(9):2429-2431", edition: "2007", doi: "10.1681/ASN.2006121408", pmid: "17656477",
    url: "https://pubmed.ncbi.nlm.nih.gov/17656477/", accessed: "2026-12-13",
  },
  "aes-2016-cse": {
    id: "aes-2016-cse", kind: "guideline",
    title: "Evidence-Based Guideline: Treatment of Convulsive Status Epilepticus in Children and Adults (Glauser et al.), Figure 1 algorithm",
    publisher: "Epilepsy Currents 16(1):48-61 (American Epilepsy Society)", edition: "2016",
    doi: "10.5698/1535-7597-16.1.48", pmid: "26900382",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4749120", accessed: "2026-12-13",
  },
  "msf-phenytoin-inj": {
    id: "msf-phenytoin-inj", kind: "formulary",
    title: "Essential Drugs: Phenytoin (PHT) injectable",
    publisher: "Médecins Sans Frontières Medical Guidelines", edition: "current web edition",
    url: "https://medicalguidelines.msf.org/viewport/EssDr/english/phenytoin-injectable-32409524.html", accessed: "2026-12-13",
  },
  "goi-stg-snakebite-2017": {
    id: "goi-stg-snakebite-2017", kind: "guideline",
    title: "Standard Treatment Guidelines: Management of Snake Bite",
    publisher: "Ministry of Health & Family Welfare, Government of India", edition: "August 2017",
    url: "https://ncdc.mohfw.gov.in/uploads/pdf/Standard-Treatment-Guidelines-for-Management-of-Snake-Bite.pdf", accessed: "2026-12-13",
  },
  "si-units-urea": {
    id: "si-units-urea", kind: "review",
    title: "Unit conversion from molar mass: urea 60.06 g/mol (mg/dL ÷ 6.006 = mmol/L); urea nitrogen 28.01 g/mol (BUN mg/dL × 0.357 = mmol/L); creatinine 113.12 g/mol (µmol/L ÷ 88.4 = mg/dL); glucose 180.16 g/mol (mmol/L × 18.016 = mg/dL); calcium 40.078 g/mol (mmol/L × 4.008 = mg/dL)",
    publisher: "Derived from IUPAC standard atomic weights", edition: "2021",
    url: "https://iupac.qmul.ac.uk/AtWt/", accessed: "2026-12-13",
  },
  ...SCORE_CITATIONS,
  ...SECOND_CITATIONS,
};

export function getCitation(id: string): Citation {
  const c = CITATIONS[id];
  if (!c) throw new Error(`Unknown citation id: ${id}`);
  return c;
}
