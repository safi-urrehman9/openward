/**
 * Empirical antimicrobial guide, written from India's National Treatment Guidelines for Antimicrobial Use
 * in Infectious Disease Syndromes (NCDC and ICMR, Version 2.0, November 2025).
 *
 * Every drug line's `text` is the guideline's own printed cell text, so a test can check that the drug and
 * its dose came from the source and were not typed in from memory. `options` are either/or choices; the
 * drugs inside one option are given together.
 *
 * VERIFICATION: rows marked "checked" were read cell by cell against the printed page named in `page`
 * (the page number printed at the foot of the guideline's page, not the PDF viewer's page). The
 * transcription notes are in docs/ntg-nov2025-print-check.md. `notes` are word for word; `comments` are our own
 * short summaries of printed comments that we did not copy word for word. "checked" means the text matches the print; it
 * is not a clinical review. Rows marked "extracted" were read from a text extraction only and carry the
 * `not-checked-against-print` warning.
 */

export interface DrugLine {
  /** Generic name as it appears in `text`, used for search and the drug-in-text test. */
  drug: string;
  /** The printed cell text, kept word for word. */
  text: string;
}

export interface Option {
  /** When this option applies, if the guideline says, e.g. "if penicillin allergic". */
  when?: string;
  /** Drugs given together. */
  together: DrugLine[];
}

export interface GuideRow {
  id: string;
  /** Chapter title as printed. */
  chapter: string;
  /** Section number and title, e.g. "5.1 Cystitis". */
  section: string;
  /** Condition or severity as printed (shortened only by cutting, never by rewording). */
  condition: string;
  /** Printed page number (as printed at the foot of the page) where the row's table starts. */
  page?: number;
  /** Printed text when the guideline advises no antimicrobial. */
  none?: string;
  /** Printed regimen text that names no single drug line, e.g. "same as acute osteomyelitis". */
  regimenText?: string;
  firstLine: Option[];
  alternative: Option[];
  /** Printed duration text, when it is printed apart from the drug cell. */
  duration?: string;
  /** Printed comments, word for word. */
  notes: string[];
  /** Printed comments we recorded only in our own words (not word for word). Shown as a summary, never as a quote. */
  comments?: string[];
  /** Our own notes: ambiguities in the printed table, or things a clinician should check. Never clinical advice. */
  flags: string[];
  verification: "extracted" | "checked";
}

export const GUIDE_CITATION = "ncdc-ntg-2025";
export const GUIDE_VERSION = "NTG Version 2.0, November 2025";

const d = (drug: string, text: string): DrugLine => ({ drug, text });
const one = (...together: DrugLine[]): Option => ({ together });
const when = (w: string, ...together: DrugLine[]): Option => ({ when: w, together });

const CV = "1. Cardiovascular Syndromes";
const CNS = "2. Central Nervous System Infections";
const FEB = "3. Febrile Syndromes";
const GI = "4. Gastro-intestinal (GI) Syndromes";
const UTI = "5. Urinary Tract Infections";
const GYN = "6. Gynaecological & Reproductive Organ Infections and STDs";
const ENT = "7. Ear, Nose and Throat Infections";
const ORAL = "8. Oral cavity, Head and Neck Infections";
const SSTI = "9. Skin and Soft Tissue Infections";

const GENT_1 = d("gentamicin", "Gentamicin 1mg/kg IM or IV 8 hrly for first 2 weeks");
const VANC_LOAD = d("vancomycin", "Vancomycin 25 mg/kg IV stat followed by 15mg/kg q 8-12h");
const PIPTAZ = d("piperacillin-tazobactam", "Piperacillin-tazobactam 4.5g IV q6h");
const CEFSUL_Q12 = d("cefoperazone-sulbactam", "Cefoperazone-sulbactam 3g IV q12h");
const MERO_1 = d("meropenem", "Meropenem 1g IV q8h");
const MERO_2 = d("meropenem", "Meropenem 2g IV q8h");
const IMI_500 = d("imipenem-cilastatin", "Imipenem-cilastatin 500mg IV q6h");
const METRO_750 = d("metronidazole", "Metronidazole 750mg q8h");
const GENT_5 = d("gentamicin", "Gentamicin 5 mg/kg daily IV");
const DOXY_10D = d("doxycycline", "Doxycycline 100mg BD for 10 days");
const CLINDA_NF = d("clindamycin", "Clindamycin 600 mg to 900 mg q8h");
const VANC_15_20 = d("vancomycin", "Vancomycin 15 to 20 mg/kg/dose every 8 to 12 hours.");
const AMOX_500_TDS = d("amoxicillin", "Amoxicillin 500mg TDS (25-50 mg/kg/day)");
const CLOXA_500_QID = d("cloxacillin", "Cloxacillin 500mg QID (50mg/kg/day)");
const CEPHALEXIN_QID = d("cephalexin", "Cephalexin 250-500mg QID (25–50 mg/kg/day)");
const AMOXCLAV_625_TDS = d("amoxicillin-clavulanate", "Amoxicillin-clavulanate combination: 625mg TDS");

const MSK = "10. Musculoskeletal Infections";
const EYE = "11. Ocular Infections";
const RESP = "12. Respiratory Tract Infections";
const TOX = "13. Toxin-mediated Syndromes";
const BITE = "14. Bite wound infections";
const BURN = "15. Burn wound infections";
const DENT = "16. Dental Infections";
const IMM = "17. Infections in Immuno-compromised hosts";
const HAI = "18. Healthcare Associated Infections";
const NEO = "19. Neonatal Infections";

// Shared printed text for chapters 10-19 (each string is word for word from the page given on its row).
const CEFAZOLIN_1G = d("cefazolin", "Inj Cefazolin 1g q8h");
const OSTEO_NOTES = [
  "Treatment based on culture results.",
  "Surgical debridement should be done to drain out the infected area, the extent of surgery may preferably be guided by ultrasound or MRI evaluation (if possible).",
  "Drain pus, rationalize antibiotics according to culture and susceptibility reports.",
  "Treatment starting with IV therapy to be continued until there are clinical signs of improvement (defervescence, other signs of septicemia reduced, CRP reduction, ESR reduction), then only consider change from IV to oral therapy. (total duration of antibiotics 4 – 6 weeks)",
  "In diabetic foot: before starting antibiotics, take blood sample for culture and renal function estimation.",
];
const GAS_NOTES = [
  "Immediately start treatment with antibiotics, early surgical consultation with extensive debridement, intravenous fluid resuscitation, ICU monitoring, and samples should be collected for anaerobic culture.",
  "Fasciotomy may be necessary to relieve compartment pressures.",
];
const AZITHRO_TRACHOMA = d("azithromycin", "Azithromycin 20 mg/kg/dose in a child or Azithromycin 1g single dose in adult.");
const PRED_MOXI = d("prednisolone", "Eye drop Prednisolone acetate 6 times per day along-with eye drop Moxifloxacin QID");
const HOMATROPINE = d("homatropine", "Eye drop Homatropine 2 % TDS");
const FORTIFIED_TOBRA_CEFAZ = d("tobramycin", "Topical antibiotics: Fortified Tobramycin 1.3% with fortified Cefazolin 5% eye drop 1 hrly to be reduced according to response");
const RETINITIS_NOTE = "In all cases of infective retinitis, the antimicrobial should be initiated first, followed by steroids. Initiating steroids in the presence of infective retinitis or panuveitis without antimicrobial coverage may result in severe ocular damage and could be life-threatening if systemic disease is present.";
const CAP_NOTE = "Duration of therapy is 5-7 days, but longer duration of therapy may be considered in patients with bacteremic pneumonia, S. aureus pneumonia, Legionella pneumonia, lung abscess, empyema or other complications. If clinical stability criteria are achieved [ ie absence of fever for 48 hours, hemodynamically stable, no evidence of lung abscess/synpneumonic effusion], antibiotics may be stopped by day 5.";
const CAP_MRSA_NOTE = "Add MRSA agent if Necrotizing pneumonia preceding Influenza infection MRSA agents to be considered: Vancomycin 25 mg/kg IV stat followed by 15mg/kg q8-12h Or Teicoplanin 400 mg twice daily for 3 doses and then 10mg/kg OD Or Linezolid 600 mg BD PO or IV (after TB is excluded)";
const CEFTRIAXONE_2G_OD = d("ceftriaxone", "Ceftriaxone 2g OD IV");
const AZITHRO_500_DAILY = d("azithromycin", "Azithromycin 500 mg daily");
const DOXY_Q12 = d("doxycycline", "Doxycycline 100mg q12h");
const PIPTAZ_INJ = d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g IV q6h");
const HTIG_500 = d("tetanus immunoglobulin", "500 international unit (IU) single dose of HTIG (human tetanus immune globulin)");
const BITE_NOTES = [
  "Any bite or suspected bite from mammal requires Rabies prophylaxis.",
  "Bites deeper than superficial, so thorough irrigation under local anaesthesia is needed, and the wound should be left open.",
  "Patients should be encouraged to get an updated tetanus vaccination.",
];
const METRO_400 = d("metronidazole", "Metronidazole 400mg q8h");
const FN_NOTES = [
  "Empirical antifungal therapy is not advised unless patient is unstable, use of CT chest and fungal biomarkers like serum Galactomannan and serum beta D glucan is encouraged.",
  "Unexplained persistent fever in the otherwise stable patient doesn't require a change in empirical antibiotic regimen. Continue the regimen till ANC is >500 cells/mm3.",
  "If glycopeptide has been started as a part of empirical regimen, STOP after 48 hrs, if no evidence of gram-positive infection.",
  "Antibiotic therapy in febrile neutropenia can be stopped if patients are afebrile for 3 days, provision for close observation is present and culture negative irrespective of ANC recovery.",
  "Shifting to oral antibiotics during neutropenia can be done if stable and susceptibility to the oral drug has been demonstrated.",
];
const FN_ANC_FLAG = "The printed notes say both to continue the regimen until the neutrophil count is over 500 and that antibiotics can be stopped after 3 afebrile days whatever the count.";
const CAZ_AVI_FN = "Ceftazidime-avibactam +/- aztreonam is a reserve drug to be used as targeted therapy after susceptibility reporting for CR Klebsiella. Resistance among E coli and Pseudomonas is common and it is inactive against Acinetobacter, so it is not recommended for empiric use.";
const ECHINOCANDINS: Option[] = [
  one(d("micafungin", "Micafungin 100 mg IV daily")),
  one(d("anidulafungin", "Anidulafungin loading dose 200 mg, then 100 mg daily")),
  one(d("caspofungin", "Caspofungin loading dose 70 mg, then 50 mg daily")),
];
const LAMB_3_5 = d("liposomal amphotericin B", "Liposomal Amphotericin B 3–5 mg/kg daily");
const POSA_300 = d("posaconazole", "Posaconazole 300 mg twice on day 1, followed by 300 mg OD");
const PIPTAZ_Q_6H = d("piperacillin-tazobactam", "Piperacillin-tazobactam 4.5g IV q 6h");
const TEICO_BMT = d("teicoplanin", "Teicoplanin 400 mg twice daily for 3 doses and then 8-10mg/kg OD");
const ANTIBIOGRAM_ICU = "It is recommended that all hospitals regularly generate and disseminate a local antibiogram, ideally specific to their intensive care population.";
const COLISTIN = d("colistin", "Colistin 9MU IV stat, then 4.5 MU IV q12h");
const POLYB = d("polymyxin B", "Polymyxin B 15-20 lakhs units IV stat, then 7.5-10 lakhs IV q12h");
const MERO_Q8 = d("meropenem", "Meropenem 1g q8h");
const IMI_STAT = d("imipenem", "Imipenem 1g Stat and 500mg IV q6h");
const CRO_FIRST: Option[] = [
  one(MERO_Q8, d("polymyxin B", "Polymyxin B 15-20 lakhs units IV stat, followed by 7.5-10 lakhs IV q12h")),
  one(MERO_Q8, COLISTIN),
  one(IMI_STAT, d("polymyxin B", "Polymyxin B 15-20 lakhs units IV stat, followed by 7.5-10 lakhs IV q12h")),
  one(IMI_STAT, COLISTIN),
];
const CRO_FIRST_CLABSI: Option[] = [one(MERO_Q8, POLYB), one(MERO_Q8, COLISTIN), one(IMI_STAT, POLYB), one(IMI_STAT, COLISTIN)];
const FOSFO_IV = d("fosfomycin", "Fosfomycin 4g IV q6h");
const TIGE = d("tigecycline", "Tigecycline 200mg stat and 100mg IV BD");
const CAZ_AVI_FLAG = "The printed comment says the ceftazidime-avibactam with aztreonam combination 'is intrinsically resistant to Acinetobacter baumannii'; the meaning is that Acinetobacter is resistant to it.";
const TEICO_CLABSI = d("teicoplanin", "Inj Teicoplanin (400mg IV every 12h for 3 doses followed by 400mg IV q24h)");
const HAI_ANTIBIOGRAM = "All hospital onset infections; should be managed as per hospital antibiograms; these recommendations are general and especially for places where there is no antibiogram (it is highly recommended to generate antibiograms).";
const CAUTI_DURATION = "Duration: 3-5 days (if catheter removed/changed)";
const CAUTI_NOTES = ["Catheter colonization is common and in absence of symptoms does not require treatment.", "Removal of indwelling catheter is recommended."];
const CRO_WHEN = "Cover for CRO* if patient recently exposed to BL-BLI / Carbapenems; In combination with a carbapenem (meropenem/imipenem)";
const NEO_GENT = d("gentamicin", "Gentamicin; < 37 weeks PMA*: 5 mg/kg/dose IV q48h; 37 to <40 weeks PMA: 5 mg/kg/dose IV q36h; ≥40 weeks PMA: 5 mg/kg/dose IV q24h");
const NEO_AMPI = d("ampicillin", "Ampicillin; ≤34 weeks GA* and ≤7 days PNA*: 50 mg/kg/dose IV q12h; ≤34 weeks GA and ≥8 to ≤28 days PNA: 75 mg/kg/dose IV q12h; >34 weeks GA and ≤28 days PNA: 50 mg/kg/dose IV q8h)");
const NEO_CEFOTAX = d("cefotaxime", "Cefotaxime; <1-week PNA: 50 mg/kg/dose IV q 12h; 1-4 weeks PNA: 50 mg/kg/dose IV q8h; >4 weeks PNA: 37.5 mg/kg/dose IV q6h");
const NEO_AMIKACIN = d("amikacin", "Amikacin; <30 weeks PMA and ≤7 days PNA: 15 mg/kg/dose over 30 minutes slow IV q48 h; <30 weeks PMA and >7 days PNA or 30-36 weeks PMA and ≤7 days PNA: 15 mg/kg/dose over 30 minutes slow IV q36 h; 30-36 weeks PMA and >7 days PNA or ≥37 weeks PMA: 15 mg/kg/dose over 30 minutes slow IV q24 h");
const NEO_MERO = d("meropenem", "Meropenem; <32 weeks GA and <14 days PNA: 20 mg/kg/dose IV q 12h; < 32 weeks GA and ≥ 14 days PNA: 20 mg/kg/dose IV q 8h; ≥ 32 weeks GA: 30 mg/kg/dose IV q8h");
const NEO_ABBREV = "*PO-per oral; GA- gestational age; PMA-postmenstrual age; PNA-postnatal age; IM-intramuscular; IU-international units; LD-loading dose.";
const NEO_MENINGITIS_FLAG = "The PSBI row gives ampicillin with cefotaxime for meningitis, while the meningitis row gives cefotaxime alone first and ampicillin with cefepime as the alternative.";

/** Every row below was read against the printed page given in `page` (Nov 2025 edition). */
const R = (r: Omit<GuideRow, "notes" | "flags" | "alternative" | "verification"> & Partial<Pick<GuideRow, "notes" | "flags" | "alternative" | "verification">>): GuideRow =>
  ({ alternative: [], notes: [], flags: [], verification: "checked", ...r });

export const ANTIBIOTIC_GUIDE: readonly GuideRow[] = [
  // 1. Cardiovascular
  R({
    id: "ie-native", chapter: CV, section: "1.1 Infective Endocarditis", condition: "Uncomplicated, native valve", page: 14,
    firstLine: [
      one(d("penicillin G", "Penicillin G 4 million units IV 4th hrly for 4 weeks"), GENT_1),
      one(d("ampicillin", "Ampicillin 2g IV 4 hrly for 4 weeks"), GENT_1),
    ],
    alternative: [one(d("vancomycin", "Vancomycin 15mg/kg IV 12 hrly (maximum 1g 12 h) for 4-6 weeks"), d("gentamicin", "Gentamicin 1mg/kg IM or IV 8hrly for 4 weeks"))],
    flags: ["The alternative cell prints vancomycin and gentamicin with no connecting word; we show them as given together."],
  }),
  R({
    id: "ie-prosthetic", chapter: CV, section: "1.1 Infective Endocarditis", condition: "Uncomplicated, prosthetic valve", page: 14,
    firstLine: [one(d("vancomycin", "Vancomycin 15mg/kg IV 12 hrly (maximum 1g 12 h) for 6 weeks"), GENT_1)],
    alternative: [one(d("daptomycin", "Daptomycin 10mg/kg every 24 hours"), d("gentamicin", "Gentamicin 1mg/kg IM or IV 8hrly for first 2 weeks"))],
  }),
  R({
    id: "ie-sepsis", chapter: CV, section: "1.1 Infective Endocarditis", condition: "Complicated (In Severe Sepsis)", page: 14,
    firstLine: [
      one(d("vancomycin", "Vancomycin 15mg/kg IV 12 hrly (maximum 1g 12 h) for 4-6 weeks"), d("meropenem", "Meropenem 1g IV q8h for 4-6 weeks")),
      one(d("teicoplanin", "Teicoplanin 12mg/kg IV 12 hrly x 3 doses followed by 6 - 12mg OD IV depending upon severity"), d("gentamicin", "Gentamicin 1mg/kg IM or IV 8 h for 4-6 weeks")),
    ],
    alternative: [one(d("daptomycin", "Daptomycin 10mg/kg IV OD"), MERO_1)],
    duration: "Duration: 4-6 weeks",
    flags: [
      "The first-line cell lists vancomycin + meropenem, then 'Or' teicoplanin + gentamicin; we read it as two pairs. The print does not set out the grouping.",
      "The teicoplanin maintenance dose is printed '6 - 12mg' with no '/kg'.",
    ],
  }),
  R({
    id: "myocarditis", chapter: CV, section: "1.2 Acute Myocarditis", condition: "Uncomplicated", page: 16,
    none: "No empirical antibiotics required", firstLine: [],
    notes: ["Mild myocarditis may only need rest and supportive medicine.", "If bacterial cause is ascertained through culture, start antibiotics based on AST results."],
  }),
  R({
    id: "pericarditis", chapter: CV, section: "1.3 Pericarditis", condition: "Uncomplicated", page: 16,
    none: "No empirical antibiotics required", firstLine: [],
    notes: ["Mostly viral etiology"],
  }),
  R({
    id: "pericarditis-tamponade", chapter: CV, section: "1.3 Pericarditis", condition: "Complicated (features of tamponade)", page: 16,
    none: "No empirical antibiotics required", firstLine: [],
    notes: ["Pericardiocentesis is recommended, when possible, to establish cause. If microbiology laboratory evidence indicates bacterial infection, antibiotics should be started."],
  }),
  R({
    id: "rheumatic-fever", chapter: CV, section: "1.4 Rheumatic fever", condition: "Uncomplicated", page: 17,
    firstLine: [
      one(d("penicillin G benzathine", "Penicillin G benzathine 0.6 million {weight < 27 Kgs}, 1.2 million {>27Kgs} units IM as a single dose")),
      one(d("penicillin V", "Penicillin V, 500 mg q8h for 10 days")),
      one(d("amoxicillin", "Amoxicillin 500 mg q8h for 10 days")),
    ],
    alternative: [when("Confirmed penicillin allergy", d("azithromycin", "Confirmed penicillin allergy – Azithromycin 500 mg per oral / q24h for 5 days"))],
    notes: ["An injection of 0.6-1.2 million units of Benzathine penicillin G intramuscularly every 3 weeks is the recommended regimen Or Penicillin V, 250 mg BD Or Oral erythromycin 20 mg/Kg/dose Maximum dose of 500 mg BD."],
    flags: [
      "The printed cell has no connecting word between benzathine penicillin and oral penicillin V; we show them as separate choices.",
      "The weight bands are printed as '< 27 Kgs' and '>27Kgs', so exactly 27 kg falls in neither.",
      "The note on 0.6-1.2 million units every 3 weeks is secondary prophylaxis, printed in the comments.",
    ],
  }),
  // 2. CNS
  R({
    id: "brain-abscess", chapter: CNS, section: "2.1 Brain Abscess", condition: "Uncomplicated (abscess <2.5cm & patient neurologically stable)", page: 18,
    firstLine: [
      one(d("ceftriaxone", "Ceftriaxone 2g IV q12h"), d("metronidazole", "Metronidazole 500mgIV q8h (10 mg/kg/dose)")),
      one(d("cefotaxime", "Cefotaxime 2g IV q6h"), d("metronidazole", "Metronidazole 500mgIV q8h (10 mg/kg/dose)")),
    ],
    alternative: [
      one(d("meropenem", "Inj Meropenem 2g IV q8h")),
      when("Allergy to penicillins, cephalosporins and carbapenems", d("vancomycin", "Vancomycin 1g IV q12h"), d("aztreonam", "Aztreonam IV 2g q8h")),
    ],
    duration: "Duration of treatment: 3- 12 weeks.",
  }),
  R({
    id: "brain-abscess-complicated", chapter: CNS, section: "2.1 Brain Abscess", condition: "Complicated (Patient neurologically unstable)", page: 18,
    firstLine: [one(MERO_2, VANC_LOAD)],
    notes: ["Drain pus, rationalize antibiotics according to culture and sensitivity and continue for 3 to 12 weeks."],
  }),
  R({
    id: "encephalitis", chapter: CNS, section: "2.2 Encephalitis syndrome", condition: "Complicated (encephalitis with meningeal signs and features of sepsis)", page: 19,
    firstLine: [one(
      d("acyclovir", "Acyclovir (use in all suspected sporadic viral encephalitis): 10 mg/kg IV q8h"),
      d("ceftriaxone", "Ceftriaxone 2g IV q12h (when not certain bacterial or viral and till CSF cell count, sugar, protein or culture results are available)"),
      d("doxycycline", "Doxycycline 100mg PO q12h/IV (Where scrub typhus is endemic)"),
    )],
    duration: "Duration of IV acyclovir therapy: 14-21 days",
    notes: ["Duration: 10-14 days"],
    flags: [
      "The guideline says the acyclovir dose must be adjusted in renal impairment.",
      "The table prints both 'Duration: 10-14 days' and the acyclovir duration of 14-21 days, without saying which drugs the shorter one covers.",
    ],
  }),
  R({
    id: "meningitis", chapter: CNS, section: "2.3 Meningitis syndrome", condition: "Acute Meningitis", page: 20,
    firstLine: [
      one(d("ceftriaxone", "Ceftriaxone 2g IV 12 h"), d("vancomycin", "Vancomycin 25 mg/kg IV stat followed by 15mg/kg q 8-12h (if penicillin or Ceftriaxone/ Cefotaxime resistance in pneumococcus is a concern)")),
      one(d("cefotaxime", "Cefotaxime 2g IV 4-6 h"), d("vancomycin", "Vancomycin 25 mg/kg IV stat followed by 15mg/kg q 8-12h (if penicillin or Ceftriaxone/ Cefotaxime resistance in pneumococcus is a concern)")),
    ],
    alternative: [when("In immunocompromised and patients with age more than 50 yrs", d("meropenem", "Inj Meropenem 2g IV q8hr"), d("vancomycin", "Vancomycin 25 mg/kg IV stat followed by 15mg/kg q8-12h"))],
    duration: "Duration:10-14 days.",
    notes: ["If infection with Listeria spp. is suspected, add Inj Ampicillin 2g q4h IV (immunocompromised/pregnant host) Duration of therapy in Listeria infections: 21 days."],
    flags: ["Vancomycin is added only when the printed condition applies (pneumococcal resistance is a concern)."],
  }),
  R({
    id: "csf-shunt-stable", chapter: CNS, section: "2.4 CSF shunt infections", condition: "CNS device infections in stable patients", page: 21,
    firstLine: [
      one(VANC_LOAD, d("ceftazidime", "Ceftazidime 2g IV q8h")),
      one(VANC_LOAD, d("cefepime", "Cefepime 2g IV q8h")),
    ],
    comments: ["Shunt removal and an external ventricular drain (EVD) are part of treatment; uncomplicated 7-12 days, complicated 2 weeks intraventricular plus 3 weeks IV."],
    flags: ["The cell prints vancomycin, then ceftazidime 'Or' cefepime; we read it as vancomycin with either cephalosporin.", "Intraventricular doses printed in this section are not shown: they are a specialist route."],
  }),
  R({
    id: "csf-shunt-sick", chapter: CNS, section: "2.4 CSF shunt infections", condition: "In sick patients", page: 22,
    firstLine: [one(d("vancomycin", "Vancomycin 25 mg/kg IV stat followed by 15mg/kg q8-12h"), d("meropenem", "Meropenem 2g IV 8 h"))],
    flags: ["Intraventricular doses printed in this section are not shown: they are a specialist route."],
  }),
  R({
    id: "ventriculitis", chapter: CNS, section: "2.5 Healthcare Associated Ventriculitis", condition: "Complicated (Meningitis-Post- neurosurgery or Penetrating head trauma or with basilar skull fractures)", page: 23,
    firstLine: [one(MERO_2, VANC_LOAD)],
    duration: "Duration of treatment: 14 -21 days.",
    notes: ["If local antibiograms of healthcare associated ventriculitis are suggestive of high incidence of carbapenem resistant Gram-negative bacteria; then add cover for carbapenem resistant organisms (Inj Fosfomycin 4g IV q6h or Inj Polymyxin B 15lacs IV stat and 7.5lacs IU BD)"],
  }),
  // 3. Febrile
  R({
    id: "enteric-uncomplicated", chapter: FEB, section: "3.2 Enteric fever", condition: "Uncomplicated - Can be treated at OPDs", page: 28,
    firstLine: [
      one(d("azithromycin", "Azithromycin 20 mg /kg/ day for 7 days (maximum 1g/day)")),
      one(d("cotrimoxazole", "Cotrimoxazole 960 mg BD for 2 weeks (10 mg/kg of TMP)")),
    ],
    alternative: [one(d("cefixime", "Cefixime 20mg/kg/day for 10-14 days"))],
    notes: ["Avoid using Widal test for diagnosis of Enteric fever.", "Empirical use of fluoroquinolones should be avoided."],
  }),
  R({
    id: "enteric-complicated", chapter: FEB, section: "3.2 Enteric fever", condition: "Complicated - persistent high fever or any of the complications mentioned above", page: 28,
    firstLine: [
      one(d("ceftriaxone", "Ceftriaxone 2g IV OD for 10- 14 days")),
      one(d("ceftriaxone", "Ceftriaxone 2g IV OD for 10- 14 days"), d("azithromycin", "Azithromycin 20mg/kg/ day for 7 days for Inpatients")),
    ],
    notes: ["Empiric use of carbapenems should be avoided."],
    flags: ["The printed cell joins the two drugs with 'and / Or', so ceftriaxone alone or with azithromycin both fit."],
  }),
  R({
    id: "puo", chapter: FEB, section: "3.3 Pyrexia of unknown origin (PUO)", condition: "PUO", page: 29,
    none: "No antibiotics suggested unless the patient has features of sepsis", firstLine: [],
    notes: ["Empiric antimicrobial therapy is generally not recommended for treating pyrexia of unknown origin (PUO)"],
  }),
  R({
    id: "sepsis-community", chapter: FEB, section: "3.4 Sepsis syndrome", condition: "Sepsis – Community acquired without localization", page: 29,
    firstLine: [one(PIPTAZ)],
    alternative: [one(d("cefoperazone-sulbactam", "Cefoperazone- sulbactam 3g IV q12h"))],
    notes: ["Add Doxycycline 100mg IV q12h if from endemic area for rickettsial infections."],
  }),
  R({
    id: "septic-shock-community", chapter: FEB, section: "3.4 Sepsis syndrome", condition: "Septic shock- community acquired infection without localization", page: 29,
    firstLine: [one(d("meropenem", "Inj Meropenem 1g IV q8h"), d("teicoplanin", "Inj Teicoplanin 400mg IV q12h for 3 doses followed by 6-12mg/kg IV q24h"))],
    alternative: [one(d("imipenem-cilastatin", "Inj Imipenem-cilastatin 1g stat and 500mg IV q6h"), d("vancomycin", "Inj vancomycin 25 mg/kg IV stat followed by 15mg/kg q8-12h"))],
    notes: ["If blood cultures are negative at 48 hours and if patient is improving, antibiotics can be de-escalated."],
    comments: ["Adds doxycycline 100mg q12h IV (rickettsial cover, endemic areas)."],
  }),
  R({
    id: "sepsis-hospital", chapter: FEB, section: "3.4 Sepsis syndrome", condition: "Hospital acquired sepsis (organ / device specific infection is dealt under HAI)", page: 29,
    firstLine: [one(MERO_1), one(d("imipenem-cilastatin", "Imipenem-cilastatin IV 1g stat and 500mg q6h"))],
    alternative: [
      one(MERO_1, d("polymyxin B", "Polymyxin B 15-20 lakhs units IV stat, then 7.5-10 lakhs IV q12h")),
      one(MERO_1, d("colistin", "Colistin 9MU IV stat, then 4.5 MU IV q12h")),
    ],
    notes: ["Need close renal monitoring and dose adjustment."],
    flags: ["The printed alternative reads meropenem + polymyxin B, then 'Or' colistin; we read it as meropenem with either polymyxin B or colistin."],
  }),
  // 4. GI
  R({
    id: "oesophagitis", chapter: GI, section: "4.1 Oesophagitis", condition: "Oesophagitis", page: 32,
    firstLine: [one(d("fluconazole", "Fluconazole 6-12mg/kg (200-400 mg orally or IV on day 1 then 200 to 400 mg daily) for 2 weeks."))],
    alternative: [one(d("itraconazole", "Itraconazole 200 mg per day orally for 14 days."))],
      }),
  R({
    id: "diarrhoea-no-danger", chapter: GI, section: "4.2 Acute Gastroenteritis", condition: "Acute onset diarrhoea, no danger signs", page: 33,
    none: "No antibiotic required.", firstLine: [],
      }),
  R({
    id: "diarrhoea-danger", chapter: GI, section: "4.2 Acute Gastroenteritis", condition: "Acute onset diarrhoea with danger signs", page: 33,
    firstLine: [one(d("azithromycin", "Azithromycin 500mg OD for 3 days."))],
    alternative: [one(d("cefixime", "Cefixime 400mg BD for 5 days")), one(d("ceftriaxone", "Inj Ceftriaxone 2g IV OD (if admitted) for 5 days."))],
    comments: ["For dysentery (blood in stool), add metronidazole 400mg TDS (preferably oral)."],
  }),
  R({
    id: "diarrhoea-persistent", chapter: GI, section: "4.2 Acute Gastroenteritis", condition: "Persistent or chronic diarrhoea", page: 33,
    none: "Avoid empirical antibiotics.", firstLine: [],
  }),
  R({
    id: "liver-abscess", chapter: GI, section: "4.4 Infections of Liver, Gall Bladder and Biliary Tract", condition: "Liver abscess, no predisposing abnormality", page: 34,
    firstLine: [one(d("metronidazole", "Metronidazole 750mg q8h (IV or oral)"))],
    alternative: [one(d("tinidazole", "Tinidazole 2g OD for 5 days."))],
    duration: "total 10 days.",
    notes: ["Add Diloxanide Furoate 500mg TDS for 10 days."],
  }),
  R({
    id: "liver-abscess-risk", chapter: GI, section: "4.4 Infections of Liver, Gall Bladder and Biliary Tract", condition: "Liver abscess with a predisposing abnormality or immunocompromise", page: 34,
    firstLine: [one(d("ceftriaxone", "Ceftriaxone 2g IV OD"), METRO_750)],
    alternative: [one(PIPTAZ, METRO_750), one(MERO_1, METRO_750), one(CEFSUL_Q12, METRO_750)],
    duration: "Duration of therapy: 3-4 weeks",
      }),
  R({
    id: "cholangitis", chapter: GI, section: "4.4 Infections of Liver, Gall Bladder and Biliary Tract", condition: "Cholecystitis and cholangitis without sepsis", page: 34,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin- clavulanic Acid 1g BD."))],
    alternative: [one(d("cefixime", "Cefixime 400mg BD")), one(d("ceftriaxone", "Inj Ceftriaxone 2g IV OD."))],
    duration: "Duration of therapy: 5-7 days",
  }),
  R({
    id: "cholangitis-sepsis", chapter: GI, section: "4.4 Infections of Liver, Gall Bladder and Biliary Tract", condition: "Cholecystitis and cholangitis with sepsis", page: 34,
    firstLine: [one(PIPTAZ), one(CEFSUL_Q12)],
    alternative: [one(MERO_1), one(d("imipenem-cilastatin", "Imipenem-cilastatin 0.5g IV q6h."))],
    duration: "Duration of therapy 5-7 days (if surgical drainage done and no complications like liver abscess identified)",
    notes: ["Drainage of biliary tract/reliving of any obstruction in biliary tract is of utmost importance."],
  }),
  R({
    id: "appendicitis", chapter: GI, section: "4.5 Appendicitis", condition: "Without abscess", page: 35,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanic Acid 1.2g IV q8h for 5 days."))],
    alternative: [one(d("ceftriaxone", "Inj Ceftriaxone 2g IV OD"), d("metronidazole", "Inj Metronidazole 500 mg IV q8h."))],
    notes: ["Surgery is the preferred choice of management. In case of conservative management, antibiotics to be given for 5 days."],
  }),
  R({
    id: "appendicitis-complicated", chapter: GI, section: "4.5 Appendicitis", condition: "Complicated (Appendicitis with high severity and or Abscess)", page: 35,
    firstLine: [
      one(d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g IVq6h")),
      one(d("cefoperazone-sulbactam", "Inj Cefoperazone-sulbactam 3g IV q12h for 7-10 days")),
    ],
    alternative: [one(IMI_500), one(d("meropenem", "Meropenem 1g IV q8h for 5 days"))],
    notes: ["Surgery is the primary mode of treatment."],
    flags: ["The first line ends 'for 7-10 days' and the alternative 'for 5 days', as printed."],
  }),
  R({
    id: "diverticulitis", chapter: GI, section: "4.6 Diverticulitis", condition: "Diverticulitis without features of sepsis", page: 35,
    firstLine: [
      one(d("ceftriaxone", "Ceftriaxone 2g IV q24h"), d("metronidazole", "Inj Metronidazole 500 mg IV q8h")),
      one(d("cefixime", "Tab Cefixime 400 mg BD"), d("metronidazole", "Metronidazole 400 mg TDS")),
    ],
    alternative: [one(d("piperacillin-tazobactam", "Piperacillin-tazobactam 4.5 g IV q6h")), one(CEFSUL_Q12), one(d("ertapenem", "Ertapenem 1g IV q24h"))],
    duration: "Duration of therapy: 5-7 days",
    notes: ["Ceftriaxone to be changed to oral cefixime when patient is afebrile.", "BL-BLI agents and carbapenems have very good anaerobic cover, so no need to add metronidazole."],
  }),
  R({
    id: "diverticulitis-sepsis", chapter: GI, section: "4.6 Diverticulitis", condition: "Diverticulitis with features of sepsis", page: 35,
    firstLine: [one(MERO_1), one(IMI_500)],
    duration: "Duration of therapy: 5-7 days",
  }),
  R({
    id: "sbp", chapter: GI, section: "4.7 Peritonitis", condition: "Spontaneous bacterial peritonitis", page: 36,
    firstLine: [one(d("piperacillin-tazobactam", "Piperacillin-tazobactam 4.5g IV q6h for 7-10 days."))],
    alternative: [one(CEFSUL_Q12)],
    notes: ["Optimize therapy based on culture and susceptibility results."],
  }),
  R({
    id: "secondary-peritonitis", chapter: GI, section: "4.7 Peritonitis", condition: "Secondary peritonitis", page: 36,
    firstLine: [one(PIPTAZ), one(CEFSUL_Q12), one(d("ertapenem", "Ertapenem 1g IV q24h."))],
    alternative: [one(MERO_1), one(IMI_500)],
    duration: "Duration of therapy: 5-7 days (surgical drainage done and no complications like persistent abscess/collection identified).",
    notes: ["Surgical drainage is required."],
  }),
  R({
    id: "splenic-abscess-stable", chapter: GI, section: "4.8 Splenic Abscess", condition: "Splenic Abscess, stable hemodyamics", page: 36,
    none: "Defer antibiotics till microbiological diagnosis made from blood or splenic aspirate", firstLine: [],
      }),
  R({
    id: "splenic-abscess-unstable", chapter: GI, section: "4.8 Splenic Abscess", condition: "Splenic abscess, patient in shock or unstable", page: 36,
    firstLine: [one(MERO_1, d("vancomycin", "Vancomycin 1g IV q12h"))],
    alternative: [one(MERO_1, d("teicoplanin", "Teicoplanin (alternative to Vancomycin) Loading dose of 400 mg q12h IV for three doses then 400 mg IV q24h"))],
    duration: "Duration of therapy: 3-4 weeks",
    flags: ["The alternative is printed as an alternative to vancomycin only; we show it with the first-line meropenem."],
  }),
  R({
    id: "pancreatitis", chapter: GI, section: "4.9 Pancreatitis", condition: "Without infection", page: 37,
    none: "No antibiotics", firstLine: [],
    notes: ["Surgery opinion to be taken."],
  }),
  R({
    id: "infected-necrosis", chapter: GI, section: "4.9 Pancreatitis", condition: "Infected necrosis or pseudocyst", page: 37,
    firstLine: [one(PIPTAZ)],
    alternative: [one(IMI_500), one(MERO_1)],
    duration: "(To stop after 5-7 days of source control initiation)",
    notes: ["Therapy to be adjusted as per the culture and sensitivity results from pancreatic aspirate or necrosectomy.", "Antifungal cover with fluconazole, or echinocandins like Caspofungin/ Micafungin may be added if risk factors for disseminated candidiasis are present."],
  }),
  // 5. UTI
  R({
    id: "cystitis", chapter: UTI, section: "5.1 Cystitis", condition: "Uncomplicated - Acute dysuria, frequency and urgency without fever with chills.", page: 39,
    firstLine: [one(d("nitrofurantoin", "Nitrofurantoin 100 mg q12h for 5 days"))],
    alternative: [one(d("cotrimoxazole", "Cotrimoxazole 960 mg BD for 5 days"))],
    notes: ["Collect urine for culture before antibiotics.", "Clinicians must narrow down the drug once culture reports are available."],
  }),
  R({
    id: "pyelonephritis", chapter: UTI, section: "5.2 Pyelonephritis", condition: "Acute Pyelonephritis", page: 39,
    firstLine: [one(d("piperacillin-tazobactam", "Piperacillin-tazobactam 4.5g IV q6h for 7-10 days"))],
    alternative: [
      one(d("ertapenem", "Ertapenem 1g IV/IM q24h for 7-10 days")),
      one(d("cefoperazone-sulbactam", "Inj Cefoperazone-sulbactam 3g IV BD")),
      one(d("amikacin", "Inj Amikacin 15mg/kg IV OD")),
    ],
    notes: ["Collect urine and blood specimens prior to the administration of antibiotics.", "Change the empiric regimen based on susceptibility testing."],
  }),
  // 6. Gynaecology
  R({
    id: "septic-abortion", chapter: GYN, section: "6.3 Septic abortion", condition: "Septic Abortion – Fever, Vaginal discharge, pelvic/abdominal pain, etc", page: 41,
    firstLine: [
      one(d("ampicillin", "Ampicillin 2g IV q6h"), GENT_5, d("metronidazole", "Metronidazole 500 mg IV q8h")),
      one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanic acid 1.2g q8h IV")),
    ],
    alternative: [one(d("clindamycin", "Clindamycin 600 IV q8h"), GENT_5)],
    duration: "for 7-10 days.",
    notes: ["Be vigilant and suspect sepsis early.", "Obtain blood and cervical cultures to help guide antibiotic therapy.", "Evacuation of any retained product of conception is crucial for optimal response."],
    flags: ["The clindamycin line prints '600' with no unit."],
  }),
  R({
    id: "septic-abortion-sepsis", chapter: GYN, section: "6.3 Septic abortion", condition: "Complicated with Sepsis– Associated with organ dysfunction (Peritonitis, Vaginal bleeding, and Severe pelvic/abdominal pain)", page: 41,
    firstLine: [one(d("piperacillin-tazobactam", "Piperacillin-tazobactam 4.5g IV q6 h, for 7-10 days"))],
    alternative: [one(d("meropenem", "Meropenem 1g IV q8h for 7-10 days"))],
    notes: ["Evacuation of any retained product of conception is crucial for optimal response."],
  }),
  R({
    id: "epididymo-orchitis-elderly", chapter: GYN, section: "6.5 Epididymo-orchitis", condition: "Epididymo-orchitis – of elderly men (likely caused by enteric organism only)", page: 42,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 1g BD"))],
    alternative: [one(d("ertapenem", "Ertapenem 1g IV OD for 7 -10 days")), one(PIPTAZ)],
    duration: "Duration of therapy: 10-14 days",
    notes: ["Seen in elderly or with persons with structural urinary tract abnormality"],
  }),
  R({
    id: "epididymo-orchitis-young", chapter: GYN, section: "6.5 Epididymo-orchitis", condition: "Epididymo-orchitis of young sexually active men", page: 42,
    firstLine: [one(d("ceftriaxone", "Ceftriaxone 500mg IM Stat"), DOXY_10D)],
    alternative: [one(d("cefixime", "Tab Cefixime 800mg stat"), DOXY_10D), one(d("azithromycin", "Azithromycin 1g stat"))],
    notes: ["Torsion to be ruled out."],
    flags: ["The printed alternative ends 'Or Azithromycin 1g stat'; the table does not say whether azithromycin replaces doxycycline or the whole regimen."],
  }),
  R({
    id: "prostatitis-young", chapter: GYN, section: "6.7 Prostatitis", condition: "Acute Prostatitis (seen in young, sexually active with no structural urinary tract abnormality)", page: 43,
    firstLine: [one(d("ceftriaxone", "Ceftriaxone 500 IM Stat"), DOXY_10D)],
    alternative: [one(d("cefixime", "Tab Cefixime 800mg stat"), DOXY_10D)],
    flags: ["The ceftriaxone line prints '500' with no unit."],
  }),
  R({
    id: "prostatitis-elderly", chapter: GYN, section: "6.7 Prostatitis", condition: "Acute Prostatitis (seen in elderly or with persons with structural urinary tract abnormality)", page: 43,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 1g BD")), one(d("piperacillin-tazobactam", "Piperacillin-tazobactam 4.5g IV 6 hrly"))],
    alternative: [one(d("ertapenem", "Ertapenem 1g IV OD for 7-10 days"))],
    duration: "Duration of therapy 14 days or longer if complications like abscess present.",
    notes: ["Urine and prostatic massage specimen for cultures to be collected before antibiotics."],
    comments: ["Review after 14 days and plan a stop date."],
  }),
  R({
    id: "puerperal-sepsis", chapter: GYN, section: "6.8 Puerperal sepsis", condition: "Puerperal sepsis", page: 43,
    firstLine: [one(d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g IV q6h for 7-14 days"))],
    alternative: [when("if penicillin allergic", d("clindamycin", "Clindamycin 600-900mg IV q8h"), d("gentamicin", "Gentamicin 5mg/kg IV OD"))],
    duration: "for 7-14 days",
    notes: ["It is important to consider and cover C. sordelli and C. perfringens in emergency sepsis cases."],
  }),
  R({
    id: "puerperal-septic-shock", chapter: GYN, section: "6.8 Puerperal sepsis", condition: "Puerperal sepsis in Septic Shock", page: 43,
    firstLine: [one(IMI_500), one(d("meropenem", "Meropenem 1g IV q8h for 7 -14 days"))],
    notes: ["Consider optimum and appropriate antibiotics like Vancomycin 1g BD, or Teicoplanin 400mg q12h for 3 doses followed by 400mg OD to cover MRSA with a total duration of therapy for 14 days."],
    flags: ["The print joins imipenem-cilastatin and meropenem with '/'; we show them as either/or."],
  }),
  R({
    id: "chorioamnionitis", chapter: GYN, section: "6.10 Chorio-amnionitis", condition: "Chorio-amnionitis", page: 44,
    firstLine: [
      one(d("ampicillin", "Ampicillin 2g IV q6h"), d("gentamicin", "Gentamicin 5 mg/kg daily OD IV"), d("metronidazole", "Metronidazole 500mg IV q8 h")),
      one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanic acid 1.2g q8h for 7-10 days")),
    ],
    alternative: [one(d("clindamycin", "Clindamycin 600 IV q8h"), d("gentamicin", "Gentamicin 5 mg/kg daily IV for 7-10 days"))],
    flags: ["The clindamycin line prints '600' with no unit."],
  }),
  R({
    id: "chorioamnionitis-sepsis", chapter: GYN, section: "6.10 Chorio-amnionitis", condition: "Chorio-amnionitis (Sepsis)", page: 44,
    firstLine: [one(d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g IV q6h for 7-14 days"))],
    alternative: [one(d("imipenem", "Imipenem 500mg IV q6h")), one(d("meropenem", "Meropenem 1-2g IV q8h"))],
    notes: ["+/- Amikacin 15 mg/kg IV OD for 7-10 days", "If the patient is in septic shock, consider adding Vancomycin or Teicoplanin to cover MRSA."],
    flags: ["The alternative joins imipenem and meropenem with '/', then '+/-' amikacin; we show the carbapenems as either/or and amikacin as optional."],
  }),
  // 7. ENT
  R({
    id: "rhinitis-viral", chapter: ENT, section: "7.1 Rhinitis/Common cold", condition: "Uncomplicated - Viral Rhinitis (mostly at OPDs)", page: 46,
    none: "Symptomatic therapy including paracetamol, nasal saline drops, rest, oral fluids, humidification (as indicated)", firstLine: [],
    comments: ["Antimicrobials are not indicated for viral rhinitis."],
  }),
  R({
    id: "influenza", chapter: ENT, section: "7.1 Rhinitis/Common cold", condition: "Influenza-like symptoms (lab confirmed or outbreak situation or in high-risk persons)", page: 46,
    firstLine: [one(d("oseltamivir", "Oseltamivir 75mg q12h for 5-7 days."))],
    notes: ["[Antivirals may be considered for Cat B1, B2 and C as per ABC guidelines for influenza]"],
    comments: ["Start within 48 hours of onset; empiric use in outbreaks and in high-risk people (pregnant, co-morbidities, immunocompromised)."],
  }),
  R({
    id: "urti-viral", chapter: ENT, section: "7.2 Laryngitis/Laryngopharyngitis/URTI", condition: "Uncomplicated Viral infection", page: 47,
    none: "No antibiotics needed, only symptomatic management", firstLine: [],
      }),
  R({
    id: "urti-complicated", chapter: ENT, section: "7.2 Laryngitis/Laryngopharyngitis/URTI", condition: "Complicated - persistence and non-improvement of symptoms & new onset fever, headache etc.", page: 47,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 875/125 mg q12h for 5-7 days"))],
    alternative: [one(d("azithromycin", "Azithromycin 500mg OD for 3 days"))],
  }),
  R({
    id: "pharyngitis-low", chapter: ENT, section: "7.2 Laryngitis/Laryngopharyngitis/URTI", condition: "Acute pharyngitis with low Centor score (≤2)", page: 47,
    none: "No antibiotics required", firstLine: [],
  }),
  R({
    id: "pharyngitis-high", chapter: ENT, section: "7.2 Laryngitis/Laryngopharyngitis/URTI", condition: "Acute Pharyngitis with high Centor score (≥3)", page: 47,
    firstLine: [one(d("amoxicillin", "Amoxicillin 1g TDS for 5-7 days"))],
    alternative: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 1g BD for 5-7 days"))],
    notes: ["Anaphylactic: clindamycin/ clarithromycin/ azithromycin", "Non-anaphylactic: cephalexin/ cefadroxil"],
    flags: ["The penicillin-allergy notes name drugs without doses."],
  }),
  R({
    id: "membranous-pharyngitis", chapter: ENT, section: "7.2 Laryngitis/Laryngopharyngitis/URTI", condition: "Membranous pharyngitis", page: 47,
    firstLine: [
      one(d("erythromycin", "Erythromycin 500 mg IV QID")),
      one(d("azithromycin", "Azithromycin 500mg OD")),
      one(d("penicillin G", "Penicillin G 50000 units/kg IV 12 hrly")),
    ],
    notes: ["Diphtheria antitoxin: Horse serum < 48 hours: 20,000-40,000 units, Nasopharyngeal membranes: 40,000-60,000 units >3 days and bull neck: 80,000-1,20,000 units"],
    flags: ["The antitoxin bands are printed in one run of text; we show it as a note, not as a dose to choose."],
  }),
  R({
    id: "sinusitis", chapter: ENT, section: "7.3 Sinusitis", condition: "Patient-haemodynamically stable", page: 48,
    none: "Most commonly it is viral in etiology and hence not required to treat with antibiotics, unless signs of bacterial infection are present like: new onset fever after initial improvement or facial pain or purulent discharge, in that case treat like complicated sinusitis as mentioned below", firstLine: [],
    notes: ["Symptoms for 10 days or less: no antibiotic required.", "Systemically very unwell or high risk of complications: immediate antibiotics.", "Indications for antibiotics: A. Signs/symptoms >10 days without improvement. B. fever>39[102], purulent nasal discharge, facial pain>3 days from beginning. C. double sickening {worsening of symptoms at 5 to 6 days after initial improvement}."],
    comments: ["Steam inhalation."],
  }),
  R({
    id: "sinusitis-complicated", chapter: ENT, section: "7.3 Sinusitis", condition: "Complicated sinusitis (Patient with acute onset high fever with facial pain or purulent nasal discharge with orbital/ soft tissue cellulitis or cranial complication)", page: 49,
    firstLine: [
      one(d("amoxicillin", "Amoxicillin 1000 mg q8h for 5-7 days")),
      one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 1.2g IV q8h in adults for 5 -7 days")),
      one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 1g BD PO")),
    ],
    alternative: [one(d("cefixime", "Cefixime 400mg BD for 7 days")), one(d("doxycycline", "Doxycycline 100 mg q12h for 5-10 days"))],
  }),
  R({
    id: "sinusitis-fungal", chapter: ENT, section: "7.3 Sinusitis", condition: "Suspicion of Fungal sinusitis", page: 49,
    none: "Treatment based on microbiological test reports", firstLine: [],
    comments: ["KOH mount of a scraping from the middle meatus; surgical debridement."],
  }),
  R({
    id: "otitis-media-mild", chapter: ENT, section: "7.4 Otitis media", condition: "Acute otitis media", page: 49,
    none: "Mostly viral- antibiotics not indicated", firstLine: [],
    notes: ["Treat children <2 years.", "If >2 years, afebrile and no ear pain- consider analgesics and defer antibiotics.", "Pain assessment and relief by using analgesics."],
  }),
  R({
    id: "otitis-media-severe", chapter: ENT, section: "7.4 Otitis media", condition: "Severe: Temperature 39 0C or higher OR severe otalgia OR otalgia persisting for more than 48 hours or bulging tympanic membrane", page: 49,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 90/6.4mg /kg/day BID for 5-7 days"))],
    alternative: [
      one(d("cefuroxime", "Cefuroxime axetil 250mg BD for 5-7 days")),
      one(d("piperacillin-tazobactam", "Piperacillin- tazobactam 4.5g IV 8h")),
      when("in immunocompromised or intracranial extension/ diabetes mellitus", d("cefepime", "Cefepime or Ceftazidime 2g IV OD and Metronidazole")),
    ],
    flags: [
      "The last alternative prints 'Cefepime or Ceftazidime 2g IV OD and Metronidazole' with no metronidazole dose, and once daily (OD) where other rows give these drugs every 8 hours.",
      "Piperacillin-tazobactam is printed '8h' here and q6h in most other rows.",
      "The print does not make clear whether '(in immunocompromised or intracranial extension/ diabetes mellitus)' covers piperacillin-tazobactam too.",
    ],
  }),
  R({
    id: "otitis-externa", chapter: ENT, section: "7.5 Otitis externa", condition: "Patient presents with painful ear and pain and tenderness on moving the pinna, itching of ear canal, ear discharge", page: 50,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate oral 1g BD/ IV 1.2g TDS for 5-7 days"))],
    notes: ["Local measures like ichthammol glycerine."],
  }),
  R({
    id: "otitis-externa-malignant", chapter: ENT, section: "7.5 Otitis externa", condition: "Malignant otitis externa (Spreading infection, cranial nerve involvement, Diabetes Mellitus or immunocompromised)", page: 50,
    firstLine: [one(PIPTAZ), one(d("ceftazidime", "Ceftazidime 2g IV q8h for 4-6 weeks"))],
    alternative: [one(MERO_1), one(d("imipenem-cilastatin", "Imipenem-cilastatin 500mg IV q6h for 4-6 weeks"))],
    comments: ["Debridement; send samples for culture; evaluate for osteomyelitis with CT or MRI."],
  }),
  R({
    id: "neck-abscess", chapter: ENT, section: "7.6 Head and neck abscesses (peritonsillar/parapharyngeal and retropharyngeal abscess)", condition: "Patient- hemodynamically stable and immunocompetent", page: 50,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 1.2g IV TDS for 7 days"))],
    alternative: [one(d("ceftriaxone", "Inj Ceftriaxone 2g IV OD"), d("metronidazole", "Inj Metronidazole 500mg IV TDS for 7 days"))],
    notes: ["Treatment for 2-3 weeks depending on source control and patient's clinical response."],
    comments: ["Surgical drainage and airway management; work up for tuberculosis."],
    flags: ["The drug cells say 7 days while the comment says 2-3 weeks depending on source control."],
  }),
  R({
    id: "neck-abscess-unstable", chapter: ENT, section: "7.6 Head and neck abscesses (peritonsillar/parapharyngeal and retropharyngeal abscess)", condition: "Patient hemodynamically unstable or presence of immunocompromising condition", page: 50,
    firstLine: [one(d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g IV q6h"), d("clindamycin", "Inj Clindamycin 600mg IV TDS for 7 days"))],
    alternative: [
      one(d("meropenem", "Inj Meropenem 1g IV TDS"), d("vancomycin", "Inj Vancomycin 1g q12h")),
      one(d("meropenem", "Inj Meropenem 1g IV TDS"), d("teicoplanin", "Inj Teicoplanin 400mg IV BD for 3 doses and then 400mg OD for 7 days")),
    ],
    notes: ["Treatment for 2-3 weeks depending on source control and patient's clinical response."],
    comments: ["Surgical drainage and airway management; work up for tuberculosis."],
    flags: ["The drug cells say 7 days while the comment says 2-3 weeks depending on source control.", "Vancomycin and teicoplanin are joined by '/'; we show them as either/or with meropenem."],
  }),
  // 8. Oral cavity
  R({
    id: "oral-candidiasis", chapter: ORAL, section: "8.1 Oropharyngeal Candidiasis", condition: "Mild", page: 51,
    firstLine: [one(d("clotrimazole", "Clotrimazole troches/ lozenges 10mg 4-5 per days for 7 days"))],
    alternative: [one(d("fluconazole", "Fluconazole 200mg OD for 7-14 days"))],
    notes: ["In cases of denture stomatitis, the patient should refrain from using their denture for at least two weeks.", "Clinicians should avoid prescribing fluconazole in the first trimester of pregnancy."],
  }),
  R({
    id: "oral-candidiasis-severe", chapter: ORAL, section: "8.1 Oropharyngeal Candidiasis", condition: "Moderate to severe or immunosuppressed", page: 51,
    firstLine: [one(d("fluconazole", "Fluconazole 100–150 mg (3 mg/kg for children) for 7 to 14 days"))],
    alternative: [one(d("itraconazole", "Itraconazole 200mg PO daily x7-14 days"))],
    notes: ["Clinicians should avoid prescribing fluconazole in the first trimester of pregnancy."],
    comments: ["No response after 14 days: a higher dose or another drug based on culture."],
    flags: ["The fluconazole line prints no frequency."],
  }),
  // 9. Skin and soft tissue
  R({
    id: "paronychia", chapter: SSTI, section: "9.1 Paronychia", condition: "Acute paronychia - Lasting less than six weeks, painful and purulent condition", page: 52,
    firstLine: [
      one(d("bacitracin", "Topical antibiotic ointment: Bacitracin or Mupirocin")),
      one(d("amoxicillin", "Amoxicillin 500mg TDS")),
      one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 625mg q8h for 5-10 days")),
    ],
    alternative: [one(d("cephalexin", "Cephalexin (500mg three to four times a day) for 5 to 10 days depending on whether incision and drainage is performed"))],
    notes: ["Fluctuant paronychia is usually treated with incision and drainage."],
  }),
  R({
    id: "impetigo", chapter: SSTI, section: "9.2 Impetigo", condition: "Impetigo – localised skin involvement", page: 52,
    firstLine: [one(d("mupirocin", "Topical antibiotic therapy: Mupirocin 2% & Fusidic acid 2% for 7 days"))],
    notes: ["Wash skin, remove crust and use disinfectants."],
    flags: ["The print joins mupirocin and fusidic acid with '&'."],
  }),
  R({
    id: "impetigo-extensive", chapter: SSTI, section: "9.2 Impetigo", condition: "Impetigo – extensive skin involvement, bullous disease and/or lymphadenopathy", page: 52,
    firstLine: [
      one(d("mupirocin", "Topical antibiotic therapy: Mupirocin 2% & Fusidic acid 2% for 7 days"), AMOX_500_TDS),
      one(d("mupirocin", "Topical antibiotic therapy: Mupirocin 2% & Fusidic acid 2% for 7 days"), d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 625mg q8h")),
    ],
    alternative: [one(d("cephalexin", "Cephalexin 500 mg every 6 hours for 5 days"))],
    flags: ["The print joins mupirocin and fusidic acid with '&'."],
  }),
  R({
    id: "cellulitis", chapter: SSTI, section: "9.3 Cellulitis", condition: "Cellulitis – non purulent", page: 53,
    firstLine: [
      one(d("penicillin V", "Penicillin V 250-500 q6h")),
      one(AMOX_500_TDS),
      one(CLOXA_500_QID),
      one(CEPHALEXIN_QID),
      one(d("cefadroxil", "Cefadroxil 500 mg q12h")),
    ],
    alternative: [one(d("clindamycin", "Clindamycin: 300-600mg BD/TID (20mg/kg/day)"))],
    duration: "Duration of therapy is 5 to 7 days based on clinical response.",
    notes: ["Prefer β-lactams."],
    flags: ["The penicillin V line prints '250-500' with no unit."],
  }),
  R({
    id: "cellulitis-severe", chapter: SSTI, section: "9.3 Cellulitis", condition: "Cellulitis- moderate to severe", page: 53,
    firstLine: [one(d("cefazolin", "Inj Cefazolin 1-2g q8h")), one(d("amoxicillin-clavulanate", "Inj Amoxicillin-clavulanate 1.2g TDS"))],
    alternative: [
      when("Severe infection", d("cefuroxime", "Inj Cefuroxime 1.5g q8h")),
      when("if allergic to penicillins", d("clindamycin", "Inj Clindamycin 600-900mg IV TDS")),
    ],
    duration: "7 to 10 days based on clinical response",
  }),
  R({
    id: "cellulitis-mrsa", chapter: SSTI, section: "9.3 Cellulitis", condition: "Cellulitis with MRSA risk factors: Mild", page: 53,
    firstLine: [one(d("trimethoprim-sulfamethoxazole", "Trimethoprim-sulfamethoxazole 800 mg/160 mg BD"))],
    alternative: [one(d("doxycycline", "Doxycycline 100 mg q12h"))],
    duration: "5 to 10 days based on severity",
    comments: ["Longer if minimal improvement within 48 hours."],
    flags: ["The strength is printed '800 mg/160 mg' after 'Trimethoprim-sulfamethoxazole', the reverse of the usual trimethoprim/sulfamethoxazole order (160/800)."],
  }),
  R({
    id: "cellulitis-mrsa-severe", chapter: SSTI, section: "9.3 Cellulitis", condition: "Cellulitis with MRSA risk factors: Moderate to Severe", page: 53,
    firstLine: [one(VANC_15_20)],
    alternative: [one(d("linezolid", "Inj Linezolid 600mg q12 h"))],
    duration: "5 to 10 days based on severity",
    comments: ["Longer if minimal improvement within 48 hours."],
  }),
  R({
    id: "cellulitis-complex", chapter: SSTI, section: "9.3 Cellulitis", condition: "Cellulitis in patients with comorbidities, poor response to oral antibiotics, immunocompromised, signs of deeper infection like bullae, skin sloughing or signs of systemic infection", page: 53,
    firstLine: [
      one(d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g q6h")),
      one(d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g q6h"), d("vancomycin", "Vancomycin 15 to 20 mg/kg/dose every 8 to 12 hours along with surgical debridement")),
    ],
    duration: "7 to 10 days based on severity",
    notes: ["As per culture susceptibility reports"],
    flags: ["Vancomycin is printed with '±', so it is shown both with and without. The alternative cell reads only 'As per culture susceptibility reports'."],
  }),
  R({
    id: "necrotising-fasciitis", chapter: SSTI, section: "9.4 Necrotizing fasciitis", condition: "Necrotizing Fasciitis", page: 54,
    firstLine: [one(d("piperacillin-tazobactam", "Surgical debridement and Piperacillin-tazobactam 4.5g every 6 hours"), CLINDA_NF)],
    alternative: [
      one(d("meropenem", "Meropenem 1g IV every 8 hours"), CLINDA_NF),
      when("If organism isolated is group A beta-hemolytic streptococci", d("penicillin G", "Inj crystalline penicillin 4 million units q4h"), d("clindamycin", "Inj Clindamycin 600-900 mg q8h")),
    ],
    duration: "Duration is 48 to 72 hours after clinical improvement and fever resolution or until no surgical intervention is needed",
    notes: ["Use vancomycin 15 to 20 mg/kg/dose every 8 to 12 hours instead of Clindamycin. (if MRSA is suspected)"],
    comments: ["Transfer to intensive care; surgery is the treatment; de-escalate on culture results."],
  }),
  R({
    id: "pyomyositis", chapter: SSTI, section: "9.5 Primary Pyomyositis", condition: "Primary Pyomyositis", page: 55,
    firstLine: [
      one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanic acid 1g+200 mg q8h IV)")),
      one(d("cefalexin", "Cefalexin 500 mg q8h per oral")),
      one(d("cloxacillin", "Inj Cloxacillin 2g q6h IV Or 500 mg q6h per oral")),
      one(d("cefazolin", "Inj Cefazolin 1g q8h")),
    ],
    alternative: [when("In case of primary pyomyositis with features of sepsis", d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g q6h"), d("vancomycin", "Inj Vancomycin 15-20 mg/kg/day every 8 to 12 hours."))],
    duration: "Duration: 48-72 hours after clinical improvement and adequate source control",
    notes: ["Optimize antibiotics based on pus culture and susceptibility report."],
    flags: ["Vancomycin is printed here as 'mg/kg/day every 8 to 12 hours'; other rows print 'mg/kg/dose'."],
  }),
  R({
    id: "folliculitis", chapter: SSTI, section: "9.6 Folliculitis", condition: "Folliculitis – uncomplicated superficial", page: 55,
    firstLine: [one(d("mupirocin", "Topical Mupirocin")), one(d("fusidic acid", "Topical Fusidic acid"))],
    alternative: [
      when("Oral antibiotics if multiple lesions present", d("amoxicillin", "Amoxicillin 500mg TDS (25-50mg/kg/day)")),
      when("Oral antibiotics if multiple lesions present", CLOXA_500_QID),
      when("Oral antibiotics if multiple lesions present", CEPHALEXIN_QID),
      when("Oral antibiotics if multiple lesions present", d("cefadroxil", "Cefadroxil 500 mg q12h")),
      when("Oral antibiotics if multiple lesions present", AMOXCLAV_625_TDS),
    ],
    duration: "Duration: 3 to 5 days based on clinical response",
    notes: ["Duration based on clinical response"],
    comments: ["Recurrent lesions: look for nasal Staphylococcus carriage. Simple cases resolve in 7-10 days with hygiene. A large furuncle may need drainage."],
    flags: ["The topical lines print no strength or frequency."],
  }),
  R({
    id: "furuncle", chapter: SSTI, section: "9.6 Folliculitis", condition: "Furuncle and carbuncle", page: 56,
    firstLine: [one(AMOX_500_TDS), one(CLOXA_500_QID), one(CEPHALEXIN_QID), one(AMOXCLAV_625_TDS)],
    alternative: [
      when("For severe infection in sick patients, carbuncle would require parenteral antibiotic", d("cefuroxime", "Inj Cefuroxime 1.5 g q8h")),
      when("For severe infection in sick patients, carbuncle would require parenteral antibiotic", d("amoxicillin-clavulanate", "Inj Amoxicillin-clavulanate 1.2g TDS")),
      when("Alternatively", d("clindamycin", "Inj Clindamycin 600-900mg TDS")),
    ],
    notes: ["Furuncles require oral antibiotics.", "Carbuncles require surgical drainage in addition to oral antibiotics; duration of antibiotics is 5 to 7 days based on clinical response."],
    flags: ["The two parenteral options are printed on separate lines with no connecting word; we show them as either/or."],
  }),
  R({
    id: "folliculitis-gram-negative", chapter: SSTI, section: "9.6 Folliculitis", condition: "Gram Negative folliculitis – Not responding to regular acne management", page: 56,
    firstLine: [one(d("trimethoprim-sulfamethoxazole", "Trimethoprim-Sulfamethoxazole DS (800+160) q12h for 10-14 days"))],
    alternative: [one(d("amoxicillin", "Amoxicillin 500mg TDS (25-50 mg/kg/day) for 7-10 days"))],
    flags: ["The DS strength is printed '(800+160)' after 'Trimethoprim-Sulfamethoxazole', the reverse of the usual trimethoprim/sulfamethoxazole order (160/800)."],
  }),
  R({
    id: "folliculitis-pityrosporum", chapter: SSTI, section: "9.6 Folliculitis", condition: "Pityrosporum Folliculitis", page: 56,
    firstLine: [one(d("itraconazole", "Itraconazole 100-200mg/day for 3 weeks")), one(d("fluconazole", "Fluconazole 100-200mg/day for 1-2 weeks*"))],
    notes: ["*In case of long-term treatment if patient is not improving, TDM (therapeutic drug monitoring) for itraconazole should be considered."],
  }),
  R({
    id: "folliculitis-demodex", chapter: SSTI, section: "9.6 Folliculitis", condition: "Demodex Folliculitis", page: 56,
    firstLine: [one(d("permethrin", "Topical Permethrin"), d("metronidazole", "Metronidazole 400mg q12h"))],
    duration: "Duration based on clinical response; may range from weeks to months.",
    flags: ["The permethrin line prints no strength or frequency."],
  }),
  R({
    id: "folliculitis-eosinophilic", chapter: SSTI, section: "9.6 Folliculitis", condition: "Eosinophilic folliculitis", page: 57,
    firstLine: [one(d("itraconazole", "Topical corticosteroids, antihistamines, phototherapy, and Itraconazole 100-200mg/day for 3 weeks"))],
    notes: ["In patients with eosinophilic folliculitis, HIV should be ruled out. First-line treatment for this condition is antiretroviral therapy."],
  }),
  R({
    id: "diabetic-foot-mild", chapter: SSTI, section: "9.7 Diabetic foot infections (DFI)", condition: "Mild: local infection with 0.5cm to < 2cm erythema", page: 58,
    firstLine: [one(d("cloxacillin", "Cloxacillin 500 mg q6h")), one(d("cephalexin", "Cephalexin 500 mg q6h")), one(d("cefadroxil", "Cefadroxil 500 mg q12h"))],
    alternative: [
      one(d("sulfamethoxazole", "Sulfamethoxazole/trimethoprim (Bactrim) 160/800 mg orally BD")),
      one(d("doxycycline", "Doxycycline 200mg on day 1, then 100mg OD (can be increased to 200mg daily)")),
    ],
    duration: "1 to 2 weeks based on clinical response",
    comments: ["Start antibiotics soon after samples; cover S. aureus (including MRSA if needed) and streptococci; surgery is the cornerstone."],
    flags: ["The co-trimoxazole line names sulfamethoxazole first but gives the strength as 160/800, which is the trimethoprim/sulfamethoxazole order."],
  }),
  R({
    id: "diabetic-foot-moderate", chapter: SSTI, section: "9.7 Diabetic foot infections (DFI)", condition: "Moderate: local infection with > 2cm erythema or involving deeper structures (such as abscess, osteomyelitis, septic arthritis or fasciitis)", page: 58,
    firstLine: [
      one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanic acid 625mg q8h")),
      one(d("cefuroxime", "Cefuroxime 500mg q12h")),
      when("if there is history of recent antibiotic use or Pseudomonas colonization", d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5 q6h")),
    ],
    alternative: [one(d("cefuroxime", "Inj Cefuroxime 1.5g q12h")), one(d("cefoperazone-sulbactam", "Inj Cefoperazone-sulbactam 3g q12h"))],
    duration: "1 to 2 weeks based on clinical response",
    comments: ["Start antibiotics soon after samples; cover S. aureus (including MRSA if needed) and streptococci; surgery is the cornerstone."],
    flags: ["The piperacillin-tazobactam line prints '4.5' with no unit.", "IV cefuroxime is printed q12h here and q8h in the cellulitis rows."],
  }),
  R({
    id: "diabetic-foot-severe", chapter: SSTI, section: "9.7 Diabetic foot infections (DFI)", condition: "Severe: local infection with signs of a systemic inflammatory response.", page: 58,
    firstLine: [one(CEFSUL_Q12), one(d("piperacillin-tazobactam", "Piperacillin-tazobactam 4.5g IV q8h"))],
    alternative: [one(MERO_1), one(d("imipenem-cilastatin", "Imipenem- cilastatin 500mg IV q6h"))],
    duration: "1 to 2 weeks based on clinical response. Consider continuing treatment for 3-4 weeks, if the infection is improving, but is extensive and resolving slower than expected, or if the patient has severe peripheral arterial disease.",
    notes: ["If patient is in septic shock, then: Meropenem 1g IV q8h or Imipenem-cilastatin 500 q6h should be added as first line antibiotic.", "In case of MRSA risk factors, Inj Vancomycin must be added."],
    comments: ["Start antibiotics soon after samples; cover S. aureus (including MRSA if needed) and streptococci; surgery is the cornerstone."],
    flags: ["Piperacillin-tazobactam is printed q8h here and q6h in most other rows.", "The vancomycin note gives no dose."],
  }),
  // 10. Musculoskeletal
  R({
    id: "osteomyelitis-non-hematogenous", chapter: MSK, section: "10.1 Acute Osteomyelitis", condition: "Non Hematogenous - Caused by bacteria that gain access to bone directly from an adjacent focus of infection, direct inoculation during surgery or after trauma", page: 60,
    firstLine: [one(d("cloxacillin", "Inj Cloxacillin 2g IV q6h"))],
    alternative: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanic acid 1g + 200mg q8h IV")), one(CEFAZOLIN_1G), one(d("cefuroxime", "Inj cefuroxime 1.5g q8h"))],
    notes: OSTEO_NOTES,
    flags: ["Amoxicillin-clavulanate and cefazolin are printed one per line with no 'Or' between them; we show all three alternatives as either/or."],
  }),
  R({
    id: "osteomyelitis-hematogenous", chapter: MSK, section: "10.1 Acute Osteomyelitis", condition: "Hematogenous osteomyelitis", page: 60,
    firstLine: [one(d("cloxacillin", "Inj Cloxacillin 2g q6h IV"))],
    alternative: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanic acid 1g+ 200mg q8h IV")), one(CEFAZOLIN_1G), one(d("cefuroxime", "Inj Cefuroxime 1.5g q8h"))],
    notes: OSTEO_NOTES,
    flags: ["Amoxicillin-clavulanate and cefazolin are printed one per line with no 'Or' between them; we show all three alternatives as either/or."],
  }),
  R({
    id: "osteomyelitis-complicated", chapter: MSK, section: "10.1 Acute Osteomyelitis", condition: "Complicated osteomyelitis (diabetic foot infection or any other reason for diminished blood supply to the bones)", page: 60,
    firstLine: [
      one(d("piperacillin-tazobactam", "Piperacillin-tazobactam 4.5g 6 h")),
      when("+/-", d("clindamycin", "Clindamycin 900mg IV q8h")),
      when("Or", d("vancomycin", "Inj Vancomcyin 15-20 mg/kg/day every 8-12 hrly")),
    ],
    alternative: [one(d("cefoperazone-sulbactam", "Cefoperazone-sulbactam 3 g q12h"))],
    notes: OSTEO_NOTES,
    flags: [
      "The cell prints piperacillin-tazobactam '+/-' clindamycin, then 'Or' vancomycin; the grouping is not clear. We list each line as printed.",
      "Vancomycin is printed 'mg/kg/day every 8-12 hrly' (per day or per dose is not clear) and the name is misspelt in print.",
    ],
  }),
  R({
    id: "osteomyelitis-chronic", chapter: MSK, section: "10.2 Chronic Osteomyelitis", condition: "Acute on chronic (accompanied with fever)", page: 61,
    regimenText: "Empirical therapy as per guidelines for acute osteomyelitis.", firstLine: [],
    notes: [
      "It is a continuous bacterial infection involving cortical bone.",
      "Surgical debridement of all diseased bone is often required as antibiotics penetrate poorly into infected fluid collections such as abscesses and injured or necrotic bone.",
      "Once susceptibility data becomes available, antibiotic therapy should be narrowed for targeted coverage of the susceptible organisms.",
    ],
  }),
  R({
    id: "gas-gangrene-traumatic", chapter: MSK, section: "10.3 Gas gangrene", condition: "Traumatic gas gangrene: lethal infection of soft tissue and is synonymous with myonecrosis usually arise in traumatized tissue.", page: 61,
    firstLine: [one(d("penicillin G", "Penicillin G 4million Units per day 4 hrly"), d("clindamycin", "Clindamycin 900mg 8 hr"))],
    alternative: [one(d("clindamycin", "Clindamycin 900 mg IV q8h may be used alone in case of past history of anaphylaxis to penicillin"))],
    notes: GAS_NOTES,
    comments: ["The first-line cell adds aggressive surgical debridement to the two drugs."],
    flags: ["Penicillin G is printed '4million Units per day 4 hrly': whether 4 million units is the daily total or each 4-hourly dose is not clear.", "Clindamycin 900mg is printed '8 hr' with no route."],
  }),
  R({
    id: "gas-gangrene-spontaneous", chapter: MSK, section: "10.3 Gas gangrene", condition: "Spontaneous Gas gangrene", page: 62,
    firstLine: [one(d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g q6h"), d("clindamycin", "Inj Clindamycin 900mg q8h"))],
    duration: "Duration of therapy: 10 to 21 days till wound is stabilized and clear of infection.",
    notes: GAS_NOTES,
  }),
  R({
    id: "septic-arthritis", chapter: MSK, section: "10.4 Septic arthritis", condition: "Septic Arthritis", page: 62,
    regimenText: "Antibiotic selection is same as that for acute osteomyelitis.",
    firstLine: [when("2 weeks for Gonococcal arthritis (monoarticular arthritis in those with risk of STD)", d("ceftriaxone", "Ceftriaxone 1g q24h for 2 weeks"))],
    duration: "Duration of therapy: 4-6 weeks for adults, 2 weeks for Gonococcal arthritis (monoarticular arthritis in those with risk of STD).",
    notes: [
      "Acute septic Arthritis (in hip joints) may be secondary to osteomyelitis of proximal femur; Duration of therapy may be 3-6 weeks.",
      "Acute septic arthritis of hip joint is an emergency condition that often requires early decompression of hip joint with early initiation of antibiotics to avoid Tom Smith arthritis.",
    ],
  }),
  R({
    id: "wound-clean", chapter: MSK, section: "10.5 Skin and soft tissue injuries", condition: "Clean incised wounds/stroke cuts/sharp cuts involving only skin", page: 63,
    none: "Clean the wound and depending on the depth of wound, decision to suture or not to be made. No role of antibiotics", firstLine: [],
    notes: ["Booster dose of tetanus toxoid to be administered, if the last dose was taken more than 10 years back."],
  }),
  R({
    id: "wound-contaminated", chapter: MSK, section: "10.5 Skin and soft tissue injuries", condition: "Contused lacerated wounds/Contaminated wounds (farmyard wounds roadside wounds) *Contamination from anaerobic organisms is a possibility", page: 63,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 625mg q8h for 3 to 7 days based on clinical response"))],
    alternative: [
      one(d("cefuroxime", "Oral Cefuroxime 500mg BD")),
      one(d("clindamycin", "Clindamycin 300mg q8h")),
      when("In case of features of sepsis", d("amoxicillin-clavulanate", "Inj Amoxicillin-clavulanic acid 1.2g q8h for 3 to 7 days based on clinical response")),
    ],
    notes: [
      "These wounds need to be washed thoroughly with sterile normal saline and need surgical debridement depending on the degree of contusion/contamination.",
      "In case of a contaminated/dirty wound, give a booster dose of tetanus toxoid, if last dose was taken more than 5 years back.",
      "No need for additional metronidazole.",
    ],
  }),
  R({
    id: "implant-infection", chapter: MSK, section: "10.6 Orthopaedic implant associated infections", condition: "Orthopedic implant associated infections", page: 64,
    regimenText: "Debridement Empirical treatment as per acute osteomyelitis guidelines Targeted antibiotic as per culture report", firstLine: [],
    notes: [
      "Implant-related infections are the result of bacteria adhesion or subsequent biofilm formation.",
      "Implant removal or debridement as per the clinical decision.",
      "In case there is pus discharge/implant visible do not start empirical antibiotics, preferably wait for deep culture report.",
    ],
    flags: ["The printed flowchart on implant management (debridement or one- or two-stage exchange, and durations) is not included here."],
  }),
  R({
    id: "surgical-prophylaxis", chapter: MSK, section: "10.7 Surgical Prophylaxis", condition: "Classified as Clean, Clean Contaminated, Contaminated and Dirty (Detailed in table below)", page: 65,
    regimenText: "Routine use of antibiotic prophylaxis for clean non-prosthetic uncomplicated surgery is not recommended.", firstLine: [],
    notes: [
      "Surgical prophylaxis is to ensure adequate serum and tissue levels of the drug at the time of incision, and for the duration of surgery. Antibiotics should be started within 60 min of the surgical incision. Antibiotics should be discontinued at the time of the incision's closure, except in implant-based breast reconstructions, joint arthroplasty and cardiac procedures where the optimal duration of antibiotic therapy remains unknown. Repeat the dose if the duration of surgery is more than 4 hours.",
      "Administration of prophylactic antimicrobials should be performed only when indicated. It should be administered within 1 hour before incision for all antimicrobials except Vancomycin and Fluoroquinolones, for which it should be administered within 2 hours before incision. Redosing should be considered to maintain adequate tissue levels on the basis of on agent half-life. A single dose of a prophylactic antimicrobial is adequate for most surgical procedures. If Cefazolin is not available, use Inj Cefuroxime 1.5 g IV instead.",
    ],
    flags: ["The printed procedure table (operation, organisms, drug and adult dose) is not included in this row yet; most procedures list Cefazolin 1-2 g IV."],
  }),

  // 11. Ocular
  R({
    id: "conjunctivitis-allergic", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "Allergic (reaction is secondary to allergens such as pollen)", page: 69,
    none: "Cool compresses and artificial tears help in relieving discomfort.", firstLine: [],
    comments: ["The printed row lists anti-allergic treatment (antihistamines, mast-cell stabilisers, topical NSAIDs, short steroid courses), which is outside this antimicrobial guide."],
  }),
  R({
    id: "conjunctivitis-bacterial", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "Bacterial Conjunctivitis: starts commonly with one eye then both eyes stick with mucopurulent discharge", page: 69,
    firstLine: [one(d("chloramphenicol", "Chloramphenicol eye drops 6 hrly for 5 to 7 days")), one(d("gentamicin", "Gentamicin 0.3% 6 hrly for 5 days"))],
    alternative: [
      one(d("ciprofloxacin", "Ciprofloxacin eye drops q12h for 5-7 days")),
      one(d("gatifloxacin", "Gatifloxacin 0.3% eye drops Dose: 1-2 drops every 2h during the first 2 days, then every 4-8hrs Duration: 7 days")),
    ],
    notes: ["Intensive instillation every 15 to 30 minutes until symptoms and signs are reduced, and then gradually taper", "Lid hygiene.", "Protective glasses", "Patient education regarding likelihood of transmission to others."],
    comments: ["If contact-lens-associated Pseudomonas keratoconjunctivitis is suspected, the guideline gives hourly fortified gentamicin (14 mg/ml) or tobramycin (1.3%) drops for 15 days and asks for the lens solution to be cultured. It calls steroids with antibiotics controversial and asks for a conjunctival swab for Gram stain and culture."],
  }),
  R({
    id: "ophthalmia-neonatorum", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "Ophthalmia neonatorum", page: 70,
    firstLine: [one(d("ceftriaxone", "Ceftriaxone 50 mg/kg IM single dose"))],
    alternative: [one(d("azithromycin", "Azithromycin 20 mg/kg OD x 3 days"))],
    notes: [
      "For prevention of both chlamydia and gonococcal ophthalmia: Erythromycin 0.5 % eye ointment / tetracycline 1% eye ointment to be applied in both eyes soon after birth.",
      "Conjunctival swab for Gram stain/ culture to be sent.",
      "Parents to be tested for evidence of Gonorrhoea.",
      "Ceftriaxone not to be given in neonates receiving calcium containing fluids. Avoid in infants with hyperbilirubinemia. Wherever NAAT confirmation is not possible, treat for both Chlamydia and Gonococcus.",
    ],
    flags: ["The ceftriaxone caution is printed in the comment cell of the trachoma row below; it reads as belonging to this row, so we show it here."],
  }),
  R({
    id: "trachoma", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "Trachoma", page: 70,
    firstLine: [
      one(d("tetracycline", "Tetracycline 1 % eye ointment"), AZITHRO_TRACHOMA),
      one(d("erythromycin", "Erythromycin 0.5 % eye ointment"), AZITHRO_TRACHOMA),
    ],
    alternative: [one(d("doxycycline", "Adult: Doxycycline 100 mg BD for 21 days")), one(d("tetracycline", "Tetracycline 250 mg QID for 14 days"))],
    notes: ["India has been declared trachoma free by WHO in 2024."],
    flags: ["The eye ointments are printed with no frequency or duration.", "The cell prints the two ointments joined by 'Or', then '+' azithromycin; we read azithromycin as added to either ointment."],
  }),
  R({
    id: "conjunctivitis-viral", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "Viral Conjunctivitis (commonly both eyes together with watery discharge)", page: 71,
    regimenText: "Antibiotics should not be routinely prescribed. Eyelid hygiene should be explained. Lubricating eye drops.",
    firstLine: [
      when("Antibiotics administered if there is evidence of secondary bacterial infection", d("gentamicin", "Gentamicin eye drops 0.3 % w/v QID for 1week")),
      when("May add", d("ganciclovir", "Topical Ganciclovir 0.15% gel 1 drop 5 times a day for 3 days and then 3 times daily for 1 week in severe cases")),
    ],
    alternative: [one(d("acyclovir", "Acyclovir 800 mg PO 5 times a day for 7 to 10 days")), one(d("famciclovir", "Famciclovir 500 mg PO 3 times a day"))],
    notes: ["Inform patients about ways to maintain hygiene to prevent transmission of infection to others."],
    flags: ["Famciclovir is printed with no duration."],
  }),
  R({
    id: "keratitis-bacterial", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "Bacterial Keratitis", page: 71,
    firstLine: [
      when("Size of ulcer <3 mm and not involving centre visual axis", d("moxifloxacin", "Moxifloxacin eye drops 1 hrly for first 48hrs and then reduce as per response")),
      when("Size of ulcer >3 mm or involving centre visual axis or non-resolving keratitis on single antibiotic within 48 hours", d("cefazolin", "Cefazolin eye drops 5% 1 hrly")),
      when("Size of ulcer >3 mm or involving centre visual axis or non-resolving keratitis on single antibiotic within 48 hours", d("tobramycin", "Tobramycin eye drops 1.3% 1 hrly")),
    ],
    alternative: [
      one(d("gatifloxacin", "Gatifloxacin eye drops")),
      one(d("levofloxacin", "Levofloxacin eye drops")),
      one(d("besifloxacin", "Besifloxacin eye drops")),
      one(d("ceftazidime", "Ceftazidime eye drops 5% 1 hrly")),
    ],
    duration: "Duration of therapy: Few weeks to months, depending on resolution of signs and symptoms until ulcer heals.",
    notes: [
      "Oral fluoroquinolones (Ciprofloxacin/ Moxifloxacin) maybe added in corneal ulcers over 5 mm in size or >50% deep accompanied with limbal involvement/ perforated ulcer or following keratoplasty.",
      "Corneal scrapings to be sent for microbiological testing (Gram stain/ KOH/cultures). Once the culture results are available after 48 to 72 hours, the treatment must be switched to targeted antibacterial therapy.",
    ],
    flags: ["Gatifloxacin, levofloxacin and besifloxacin drops are printed with no strength or frequency.", "Ceftazidime 5% drops are printed in the alternative cell for small ulcers but read like a fortified option for larger ones."],
  }),
  R({
    id: "keratitis-hsv-epithelial", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "Viral Keratitis (HSV is the most common cause of viral keratitis): Epithelial", page: 72,
    firstLine: [one(d("acyclovir", "Eye ointment Acyclovir 3% 5 times per day for 2 weeks"))],
    alternative: [one(d("ganciclovir", "Topical Ganciclovir 0.15% gel 1 drop 5 times a day for 3 days and then 3 times daily for 1 week"))],
    notes: ["Oral antiviral needed if associated stromal/endothelial involvement or in recurrent episodes. Diagnosis predominantly clinical."],
  }),
  R({
    id: "keratitis-hsv-stromal", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "Viral Keratitis (HSV is the most common cause of viral keratitis): Stromal", page: 72,
    firstLine: [one(
      d("acyclovir", "Tab. Acyclovir (10-20 mg/kg/day in 5 divided doses in < 18 years; 30 mg/kg/day in 5 divided doses for > 18 years) 400 mg 5 times per day for 2 weeks"),
      PRED_MOXI, HOMATROPINE,
    )],
    alternative: [one(d("valacyclovir", "Tab. Valacyclovir 1g TDS or 60 mg/kg/day in 2 to 18 years in 3 divided doses"))],
    flags: ["The adult acyclovir dose is printed both as 30 mg/kg/day and as 400 mg five times a day (2 g a day); these are not the same for most adults."],
  }),
  R({
    id: "keratitis-hsv-endothelial", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "Viral Keratitis (HSV is the most common cause of viral keratitis): Endothelial", page: 72,
    firstLine: [one(d("acyclovir", "Tab Acyclovir 400 mg 5 times per day for 2 weeks"), d("prednisolone", "Eye drop Prednisolone acetate 6 times per day along with eye drop Moxifloxacin QID"), HOMATROPINE)],
  }),
  R({
    id: "hzo", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "VZV (Varicella Zoster Ophthalmicus/Herpes zoster ophthalmicus)", page: 72,
    firstLine: [one(d("acyclovir", "Tab Acyclovir 800 mg 5 times in a day for 2 weeks"), d("ciprofloxacin", "Eye drop: Ciprofloxacin/Gentamicin QID (Antibiotics to be administered if evidence of secondary bacterial infection)"))],
    alternative: [one(d("valacyclovir", "Tab Valacyclovir 1g TDS for 2 weeks"), d("moxifloxacin", "Eye drop Moxifloxacin QID"))],
    flags: ["The eye drops are printed with no strength."],
  }),
  R({
    id: "keratitis-fungal", chapter: EYE, section: "11.1 Conjunctivitis & Keratitis", condition: "Fungal Keratitis: Aspergillus, Fusarium, Candida species", page: 72,
    firstLine: [
      when("For filamentous fungi", d("natamycin", "Natamycin 5% Eye drops half hrly for the first two days after which it is reduced to one drop every hour. Further reduction based on response to treatment.")),
      when("For Candida spp., Aspergillus spp., Scedosporium spp., Fusarium spp., and Paecilomyces spp.", d("voriconazole", "Voriconazole eye drops (1 mg/ml) q1h, then tapered over 4-6 weeks")),
      one(d("amphotericin B", "Amphotericin B 0.15% eye drops (Good activity against Aspergillus and Candida) : initially q1-2h, then tapered over 4-6 weeks. (For cases not responding to topical Natamycin, first line choice for Candida)")),
    ],
    alternative: [
      when("Systemic antifungal therapy: Large corneal ulcers reaching the limbus, severe deep keratitis or if ulcer is associated with scleritis/endophthalmitis or patients being considered for keratoplasty", d("fluconazole", "Oral fluconazole 200 mg OD")),
      when("Systemic antifungal therapy: Large corneal ulcers reaching the limbus, severe deep keratitis or if ulcer is associated with scleritis/endophthalmitis or patients being considered for keratoplasty", d("voriconazole", "Voriconazole 200 mg BD for 4 to 6 weeks")),
    ],
    duration: "Duration: 4 weeks",
    notes: [
      "Natamycin: first line treatment",
      "In resistant cases or poor response to Natamycin- Voriconazole to be used alone or in combination with Natamycin.",
      "Atropine 1% eye ointment or Homatropine eye drops 2 % BD to be added as cycloplegics",
      "Corneal scraping to be sent at presentation",
      "Debridement- Every 48 hours",
    ],
    comments: ["The guideline puts systemic antifungals in the same treatment cell as the drops; we list them under alternative so they read as add-on systemic options for the severe cases it names."],
  }),
  R({
    id: "endophthalmitis-postop", chapter: EYE, section: "11.2 Endophthalmitis", condition: "Acute postoperative endophthalmitis (within 6 weeks of surgery)", page: 74,
    firstLine: [
      one(
        d("vancomycin", "Intravitreal antibiotics: Vancomycin 1 mg/0.1 ml (0.1 ml) intravitreal with Ceftazidime 2.25 mg/0.1 mL (0.1 ml) /intravitreal Amikacin 0.4 mg/0.1 ml (0.1 ml); instead of Ceftazidime if Penicillin allergy."),
        d("vancomycin", "Systemic antibiotics: Vancomycin (15-20 mg/kg every 12 hrly) 1g IV BD and Amikacin (15 mg/kg q24h) 240 mg IV TDS"),
        FORTIFIED_TOBRA_CEFAZ,
      ),
      one(
        d("vancomycin", "Intravitreal antibiotics: Vancomycin 1 mg/0.1 ml (0.1 ml) intravitreal with Ceftazidime 2.25 mg/0.1 mL (0.1 ml) /intravitreal Amikacin 0.4 mg/0.1 ml (0.1 ml); instead of Ceftazidime if Penicillin allergy."),
        d("vancomycin", "Vancomycin 1 g IV BD and Ceftazidime 2g IV q8h"),
        FORTIFIED_TOBRA_CEFAZ,
      ),
    ],
    alternative: [
      one(d("piperacillin-tazobactam", "Intravitreal Piperacillin-tazobactam (250 µg/0.1 ml) repeated in 48 hours with Amikacin 7.5 mg/kg initial dose followed by 6 mg/kg every 12 hrly")),
      one(d("piperacillin-tazobactam", "Piperacillin- tazobactam; If creatinine clearance > 40 ml/min and is normal - 3.375 IV q6hr for 7 to 10 days")),
      one(d("meropenem", "Meropenem"), d("moxifloxacin", "Moxifloxacin eye drops 0.5% in hrly or two hrly frequency")),
    ],
    duration: "Duration: 2 weeks",
    notes: [
      "Vitreous tap/ Aqueous tap or vitreous biopsy to be sent for microbiological testing prior to administration of the first dose of intravitreal injection.",
      "Corticosteroids topical maybe added based on response to treatment.",
      "Homatropine 2%/ atropine 1% are essential part of treatment to relieve ciliary spasms and preventing synechiae formation.",
    ],
    flags: [
      "Intravitreal injection is a specialist procedure; the doses here are shown only as printed.",
      "Systemic amikacin is printed '(15 mg/kg q24h) 240 mg IV TDS': once daily by weight and 240 mg three times a day contradict each other.",
      "Systemic vancomycin is printed '(15-20 mg/kg every 12 hrly) 1g IV BD'.",
      "Meropenem is printed with no dose; piperacillin-tazobactam '3.375' has no unit.",
    ],
  }),
  R({
    id: "endophthalmitis-chronic", chapter: EYE, section: "11.2 Endophthalmitis", condition: "Chronic post-cataract surgery endophthalmitis (after 6-week of surgery)", page: 75,
    firstLine: [one(
      d("ceftazidime", "Intravitreal ceftazidime (2.25 mg/0.1 ml) And Intravitreal vancomycin (1 mg/0.1 ml)"),
      d("vancomycin", "Topical Vancomycin (50 mg/ml) and Amikacin (20 mg/ml) every 4 hrly /Ceftazidime or Cefazolin"),
    )],
    alternative: [one(
      d("piperacillin-tazobactam", "Intravitreal Piperacillin-tazobactam (250 µg/0.1 ml) repeated in 48 hours"),
      d("moxifloxacin", "Intracameral Moxifloxacin 500 mcg/0.1 ml- in select cases"),
    )],
    duration: "Duration: few weeks depending on resolution of signs and symptoms",
    notes: [
      "The decision for systemic treatment may be taken in consultation with the ophthalmologist.",
      "Vitreous humor sample to be sent for microbiological testing: Gram stain/ cultures with prolonged incubation for slow growing organisms. PCR to be done if cultures are negative.",
    ],
    flags: ["Intravitreal and intracameral injection are specialist procedures; the doses here are shown only as printed."],
  }),
  R({
    id: "endophthalmitis-endogenous", chapter: EYE, section: "11.2 Endophthalmitis", condition: "Endogenous/ Hematogenous (bacteraemia any source)", page: 75,
    firstLine: [one(
      d("vancomycin", "Intravitreal antibiotics: (Inj Vancomycin + Inj Ceftazidime) along with Systemic antibiotics"),
      d("ceftazidime", "Systemic antibiotics: Inj Ceftazidime 2 g IV q8h"),
      d("vancomycin", "Inj Vancomycin 1 g IV q12h"),
    )],
    duration: "Duration: Systemic antibiotics given for 7 to 10 days or more depending on culture reports and based on resolution of clinical signs.",
    notes: [
      "Endocarditis is the source in 40% of cases.",
      "Systemic antibiotics are mandatory in treatment of endogenous/hematogenous endophthalmitis.",
      "Appropriate cultures (Blood culture/urine culture etc) to be sent for microbiological testing before initiation of antibiotics.",
    ],
    flags: ["The intravitreal vancomycin and ceftazidime doses are not printed in this row."],
  }),
  R({
    id: "endophthalmitis-fungal", chapter: EYE, section: "11.2 Endophthalmitis", condition: "Fungal Endophthalmitis (Usually endogenous)", page: 76,
    firstLine: [
      one(d("amphotericin B", "Intravitreal antifungal therapy: Amphotericin B (5 micrograms/0.1 ml (0.1 ml)")),
      one(d("voriconazole", "Voriconazole 100 micrograms/0.1 ml (0.1 ml)")),
    ],
    alternative: [
      when("Empiric systemic antifungal therapy- Candida suspected/confirmed", d("fluconazole", "Fluconazole- Loading dose of 800 mg (12mg/kg) then 400-800 mg (6-12 mg/kg) daily")),
      when("Empiric systemic antifungal therapy- Candida suspected/confirmed", d("voriconazole", "Voriconazole – 400 mg loading dose (6 mg/kg) PO/IV q12h for 2 doses, then 200 mg (4 mg/kg) PO/IV q12h")),
    ],
    duration: "Duration: IV 10 days (range 2-90 days); PO 76 days (range 2-232 days). Systemic antifungal treatment typically lasts 4 to 6 weeks or longer, depending on the clinical response and presence of other organ involvement, with serial examinations to assess treatment response.",
    notes: [
      "Duration is dependent on resolution of eye lesions.",
      "Candida spp.: 4-6 weeks.",
      "Mucorales: if spreads to eye- needs systemic treatment. Refer to ROCM.",
      "Appropriate cultures (Blood culture/urine culture etc) to be sent for microbiological testing before initiation of antifungals.",
    ],
    flags: ["The intravitreal lines are a specialist procedure. The printed systemic antifungal is given with the intravitreal therapy, not instead of it; we list it as a second block."],
  }),
  R({
    id: "preseptal-cellulitis", chapter: EYE, section: "11.3 Periocular infections", condition: "Periorbital/preseptal cellulitis", page: 78,
    firstLine: [
      one(d("amoxicillin-clavulanate", "Oral Amoxicillin with clavulanic acid 90/6.4 mg /kg/day BID If age <2 years: 10 days If age >2 years: 5-7 days")),
      one(d("cotrimoxazole", "Oral cotrimoxazole 5 mg/kg per day for 5 to 7 days")),
    ],
    alternative: [one(d("clindamycin", "Clindamycin (10mg/kg/dose {max 600 mg/dose}) with ciprofloxacin (Oral) 500 mg BD for 5 to 7 days or until resolution of inflammation"))],
    notes: ["Systemic antibiotic therapy is administered for 5 to 7 days but may be extended if cellulitis persists."],
    flags: ["Co-trimoxazole is printed '5 mg/kg per day' with no frequency and without saying which component the dose is for."],
  }),
  R({
    id: "orbital-cellulitis", chapter: EYE, section: "11.3 Periocular infections", condition: "Uncomplicated orbital cellulitis", page: 78,
    regimenText: "Oral antibiotics to be considered: First-line: Amoxicillin-clavulanate (IV) Or IV Ceftriaxone. If > 7 years add clindamycin / metronidazole (500mg q8h for adults and 30 mg/kg per day in divided doses for children) along with Ceftriaxone. MRSA or an at-risk population: Clindamycin should be considered as initial treatment. Children over 40kg: Give adult dosage. Analgesics such as NSAIDs and Paracetamol to be used.",
    firstLine: [],
    alternative: [
      one(d("clindamycin", "Clindamycin 300mg q8h")),
      one(d("cotrimoxazole", "Trimethoprim- Sulfamethoxazole 1-2 DS tab BD")),
    ],
    notes: ["Alternative: Ciprofloxacin If no intracranial involvement switch to oral Amoxicillin with clavulanic acid or clindamycin + ciprofloxacin"],
    comments: ["Antibiotics run for at least 2 to 4 weeks in total; surgery may be needed to drain an abscess or relieve pressure around the eye."],
    flags: ["The first-line cell is headed 'Oral antibiotics to be considered' but names IV drugs, and prints amoxicillin-clavulanate and ceftriaxone with no dose."],
  }),
  R({
    id: "orbital-cellulitis-intracranial", chapter: EYE, section: "11.3 Periocular infections", condition: "Complicated (With intracranial extension)", page: 79,
    firstLine: [
      one(d("vancomycin", "Vancomycin 15 to 20 mg/kg per day IV every 8 to 12 hours"), d("ceftriaxone", "Ceftriaxone 2 g IV per 12hrs")),
      one(d("clindamycin", "Clindamycin 15mg/kg (max 600 mg) IV/oral 8 hrly x 7-10 days")),
      one(d("cotrimoxazole", "Tab Cotrimoxazole (8/40mg/ml) 4.20 mg/kg (max 320/1600mg) BD x 7-10 days")),
    ],
    duration: "Duration: at least 2 to 3 weeks or until the resolution of inflammation.",
    notes: ["Surgery is almost always indicated in patients with intracranial extension of the infection."],
    flags: [
      "Vancomycin is printed 'mg/kg per day ... every 8 to 12 hours' (per day or per dose is not clear).",
      "The clindamycin and co-trimoxazole lines sit in the same cell with no heading; they may be a step-down or paediatric option, which the print does not say.",
      "'Tab Cotrimoxazole (8/40mg/ml)' mixes a tablet with a suspension strength.",
    ],
  }),
  R({
    id: "retinitis-cmv", chapter: EYE, section: "11.4 Retinitis", condition: "CMV", page: 80,
    firstLine: [
      one(d("ganciclovir", "Induction: intravenous Ganciclovir 5 mg/kg every 12 hours for 14 to 21 days & Maintenance phase 5 mg/kg/d")),
      one(d("valganciclovir", "Valganciclovir induction therapy consists of 900 mg BD, followed by 900 mg/d for maintenance.")),
    ],
    alternative: [
      one(d("ganciclovir", "Intravitreal injection of Ganciclovir 2.5 mg/0.05 ml weekly for 2 to 3 weeks")),
      one(d("foscarnet", "Foscarnet 2.4 mg/injection administered twice weekly for 2 to 4 doses with concurrent systemic therapy")),
    ],
    notes: [RETINITIS_NOTE],
  }),
  R({
    id: "retinal-necrosis", chapter: EYE, section: "11.4 Retinitis", condition: "Acute retinal necrosis", page: 80,
    firstLine: [one(d("valganciclovir", "Difluprednate, a topical corticosteroid Periocular or Intraocular glucocorticoid injections Valganciclovir 900 mg BD for induction phase of 3 weeks followed by maintenance dose of 900 mg OD and then long term for 3 to 6 months + low dose aspirin"))],
    notes: [RETINITIS_NOTE],
    flags: ["The cell lists steroids before valganciclovir, while the shared comment says the antimicrobial must be started first."],
  }),

  // 12. Respiratory
  R({
    id: "acute-bronchitis", chapter: RESP, section: "12.1 Bronchitis", condition: "Acute bronchitis", page: 81,
    none: "No antibiotics", firstLine: [],
    regimenText: "Bronchodilators if wheezing",
    notes: ["If cough persists for more than 2 weeks, exclude TB and pertussis."],
  }),
  R({
    id: "bronchiolitis", chapter: RESP, section: "12.2 Bronchiolitis", condition: "Bronchiolitis", page: 81,
    none: "Antibiotics not recommended. Nebulisation with bronchodilators.", firstLine: [],
  }),
  R({
    id: "copd-exacerbation", chapter: RESP, section: "12.3 Infective exacerbation of asthma/COPD", condition: "Infective exacerbation*", page: 81,
    firstLine: [
      one(d("amoxicillin-clavulanate", "Tab Amoxicillin-clavulanate 1g BD")),
      one(d("cefuroxime", "Tab Cefuroxime 500 mg BD")),
      one(d("cefpodoxime", "Tab Cefpodoxime 200 mg BD")),
    ],
    alternative: [one(d("ceftriaxone", "Inj Ceftriaxone 2g IV OD"))],
    duration: "Duration of therapy: 3-5 days",
    notes: [
      "Most commonly caused by viral respiratory infections. Antibiotics should be considered only if there is increased dyspnoea, increased sputum volume and increased sputum purulence [Anthonisen criteria]",
    ],
    comments: ["The printed footnote lists the signs of an infective exacerbation as fever, purulent sputum, worsening bronchospasm and worsening oxygenation."],
  }),
  R({
    id: "bronchiectasis-opd", chapter: RESP, section: "12.4 Infective Exacerbation of Bronchiectasis", condition: "OPD", page: 82,
    firstLine: [one(d("amoxicillin-clavulanate", "Tab Amoxicillin-clavulanate 1g BD for 5-7 days"))],
    alternative: [one(d("cefuroxime", "Tab Cefuroxime 500 mg BD for 5-7 days"))],
    notes: ["Symptoms of infective exacerbation include fever and sputum purulence."],
  }),
  R({
    id: "bronchiectasis-ipd", chapter: RESP, section: "12.4 Infective Exacerbation of Bronchiectasis", condition: "IPD", page: 82,
    firstLine: [
      one(d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g IV q6h for 5-7 days")),
      one(d("cefoperazone-sulbactam", "Inj Cefoperazone – sulbactam 3g IV BD for 5-7 days")),
    ],
    alternative: [
      one(d("meropenem", "Inj Meropenem 1g TDS")),
      one(d("imipenem-cilastatin", "Inj Imipenem-cilastatin 500mg q6h for 5-7 days")),
    ],
    notes: [
      "Sputum culture is recommended for targeted therapy.",
      "Duration may be prolonged to 14 days if very slow improvement in symptoms.",
      "Avoid empiric use of fluoroquinolones. Use only as targeted therapy (after culture result) and after ruling out TB.",
    ],
    flags: ["Meropenem is printed with no duration on its own line; the 5-7 days printed after imipenem probably applies to both."],
  }),
  R({
    id: "cap-opd", chapter: RESP, section: "12.5 Community Acquired Pneumonia", condition: "Without comorbidities: OPD management", page: 83,
    firstLine: [one(d("amoxicillin", "Amoxicillin 1g q8h for 5-7 days"))],
    alternative: [
      one(d("azithromycin", "Azithromycin 500mg OD /Clarithromycin 500mg BD daily")),
      one(d("doxycycline", "Doxycycline 100mg BD")),
    ],
    duration: "Duration: 5-7 days",
    notes: [CAP_NOTE],
    flags: ["Clarithromycin is printed '500mg BD daily'."],
  }),
  R({
    id: "cap-opd-comorbid", chapter: RESP, section: "12.5 Community Acquired Pneumonia", condition: "With comorbidities – OPD management", page: 83,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 1g BD"), d("doxycycline", "Doxycycline 100mg BD/ Azithromycin 500mg daily"))],
    alternative: [one(d("cefuroxime", "Cefuroxime 500 mg BD / Cefpodoxime 200 mg BD"), d("azithromycin", "Azithromycin 500 mg daily /Doxycycline 100mg BD"))],
    duration: "Duration: 5-7 days",
    notes: [CAP_NOTE],
  }),
  R({
    id: "cap-ward", chapter: RESP, section: "12.5 Community Acquired Pneumonia", condition: "Inpatient ward", page: 83,
    firstLine: [one(CEFTRIAXONE_2G_OD, d("azithromycin", "Azithromycin 500 mg daily /Doxycycline 100mg q12h"))],
    alternative: [
      one(d("cefotaxime", "Cefotaxime 1-2 g TDS IV"), AZITHRO_500_DAILY),
      one(d("cefotaxime", "Cefotaxime 1-2 g TDS IV"), DOXY_Q12),
      one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 1.2g q8h"), AZITHRO_500_DAILY),
      one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 1.2g q8h"), DOXY_Q12),
    ],
    duration: "Duration: 5-7 days",
    notes: [CAP_NOTE],
  }),
  R({
    id: "cap-icu", chapter: RESP, section: "12.5 Community Acquired Pneumonia", condition: "Inpatient ICU", page: 83,
    firstLine: [one(CEFTRIAXONE_2G_OD, AZITHRO_500_DAILY), one(CEFTRIAXONE_2G_OD, DOXY_Q12)],
    alternative: [
      one(d("cefotaxime", "Cefotaxime 2g TDS IV"), AZITHRO_500_DAILY),
      one(d("cefotaxime", "Cefotaxime 2g TDS IV"), DOXY_Q12),
      one(PIPTAZ, AZITHRO_500_DAILY),
      one(PIPTAZ, DOXY_Q12),
    ],
    duration: "Duration: 5-7 days",
    notes: [CAP_MRSA_NOTE],
  }),
  R({
    id: "cap-icu-pseudomonas", chapter: RESP, section: "12.5 Community Acquired Pneumonia", condition: "Inpatient ICU with risk factors for Pseudomonas aeruginosa", page: 83,
    firstLine: [one(PIPTAZ, d("azithromycin", "Azithromycin 500mg daily")), one(PIPTAZ, DOXY_Q12)],
    alternative: [
      one(d("meropenem", "Imipenem / Meropenem"), d("azithromycin", "Azithromycin 500mg daily")),
      one(d("meropenem", "Imipenem / Meropenem"), DOXY_Q12),
    ],
    duration: "Duration: 7 days",
    notes: ["Risk factors for Pseudomonas infections include: Structural lung disease like bronchiectasis, healthcare exposure or antibiotics in the last 90 days, immunocompromised. Add MRSA agent if Necrotizing pneumonia preceding Influenza infection", "If Pneumonia not resolving in 2 weeks – rule out TB"],
    flags: ["Imipenem and meropenem are printed with no dose in this row."],
  }),
  R({
    id: "lung-abscess-primary", chapter: RESP, section: "12.6 Lung Abscess", condition: "Primary lung abscess* (In patients with previously healthy lungs and no underlying structural lung disease)", page: 84,
    firstLine: [one(d("clindamycin", "Inj Clindamycin 600mg IV q8h")), one(d("amoxicillin-clavulanate", "Inj Amoxicillin-clavulanate 1.2g IV q8h"))],
    alternative: [one(PIPTAZ_INJ), one(CEFSUL_Q12)],
    notes: ["Consider source control in the form of drainage. Change to targeted therapy as per culture results of pus/ sputum / BAL. Switch to oral as and when patient is stable and able to take orally. Treat for 4-6 weeks."],
  }),
  R({
    id: "lung-abscess-secondary", chapter: RESP, section: "12.6 Lung Abscess", condition: "Secondary Lung Abscess** (in patients with conditions causing obstruction of airways: eg: malignancies)", page: 84,
    firstLine: [one(PIPTAZ_INJ), one(CEFSUL_Q12)],
    alternative: [one(d("imipenem-cilastatin", "Imipenem- cilastatin 500 mg IV q6h")), one(MERO_1)],
    notes: ["Change to targeted therapy as per culture result of pus/ sputum / BAL. Treat for 4-6 weeks."],
  }),
  R({
    id: "empyema", chapter: RESP, section: "12.7 Para-pneumonic pleural effusion/empyema", condition: "Para-pneumonic effusion or empyema", page: 85,
    firstLine: [one(CEFTRIAXONE_2G_OD), one(d("amoxicillin-clavulanate", "Inj Amoxicillin-clavulanate 1.2g IV TDS"))],
    alternative: [one(PIPTAZ)],
    duration: "Duration: 4 weeks",
    notes: [
      "Add MRSA agent: Vancomycin or Teicoplanin or Linezolid (use only if TB is excluded) if suspected as per comments in pneumonia section.",
      "Pleural fluid needs to be sent for microbiological analysis and/or direct inoculation in automated blood-culture bottles for better diagnostic yield. Change to targeted therapy based on pleural fluid cultures. Antibiotics to continue for 4 weeks.",
    ],
    comments: ["A pleural drain may be needed if the effusion persists; surgery is usually by VATS, and open thoracotomy if VATS does not clear the cavity."],
  }),

  // 13. Toxin-mediated
  R({
    id: "botulism", chapter: TOX, section: "13.1 Botulism", condition: "Botulism", page: 87,
    none: "No role of antibiotics for food borne or intestinal Botulism", firstLine: [],
    notes: [
      "Botulism is a serious medical emergency that requires immediate treatment.",
      "Botulinum antitoxins to be administered as soon as possible, this can neutralize botulinum toxin and prevent further damage.",
      "It works best when given early in the illness, but it can't reverse paralysis that has already happened.",
    ],
  }),
  R({
    id: "diphtheria", chapter: TOX, section: "13.2 Diphtheria", condition: "Diphtheria", page: 87,
    firstLine: [
      one(d("penicillin G", "Crystalline penicillin IV 1.5 lakh Units/Kg/day divided 6 hrly or in adults 20 lakh units 6 hrly for 14 days. Doses as high as 40 lakh units 6hrly have been used in exceptional circumstances.")),
      one(d("erythromycin", "Erythromycin 40mg/kg/day divided 6 hrly, or in adults 500mg 6hrly orally after food for 14 days.")),
    ],
    alternative: [
      one(d("erythromycin", "Adult: Erythromycin 500 mg 4 times a day for a 2-week duration")),
      one(d("erythromycin", "For paediatric: Erythromycin 40-50mg/kg/day in 4 divided doses times a day for a 2-week duration.")),
      one(d("azithromycin", "Azithromycin 10 to 12 mg/kg OD for 7 days may be used instead of Erythromycin.")),
      when("For contacts", d("erythromycin", "Erythromycin 40mg/Kg/day divided 6hrly or 250mg 6hrly after food for 10 days")),
    ],
    notes: [
      "Crystalline penicillin (for cases) and Erythromycin (for contacts/less severe cases etc.) halts the bacterial growth, but cannot alter the toxic systemic impacts of the toxin.",
      "Diphtheria antitoxin used in a single intravenous empirical dosage is the mainstay of treatment. Diphtheria antitoxin is given as IV infusion after test dose as per vial instructions.",
      "In suspected cases of diphtheria, antitoxin should be administered urgently based on clinical judgment without waiting for laboratory confirmation.",
      "After recovery patient should be given full course of DT vaccination.",
    ],
    comments: ["The printed antitoxin dose depends on the site and duration of disease: 20,000-40,000 units for pharyngeal or laryngeal disease under 2 days, 40,000-60,000 units for nasopharyngeal disease, and 80,000-120,000 units for extensive disease, over 3 days, bull neck, respiratory distress or haemodynamic instability."],
    flags: ["The paediatric erythromycin line is garbled in print ('in 4 divided doses times a day').", "Contacts are given 10 days and cases 14 days.", "Antitoxin is given after a test dose as per the vial; this guide does not compute it."],
  }),
  R({
    id: "tetanus", chapter: TOX, section: "13.3 Tetanus", condition: "Tetanus", page: 88,
    firstLine: [
      one(HTIG_500, d("metronidazole", "Metronidazole 500 mg IV q6h for 7 to 10 days.")),
      one(HTIG_500, d("penicillin G", "Penicillin G 2-4 million units q4h for 7 to 10 days")),
    ],
    alternative: [one(d("doxycycline", "Doxycycline 100mg q12h for 7-10 days"))],
    notes: ["Treatment includes tetanus immunoglobulin, antibiotic therapy, neuromuscular blockade, and supportive care for respiratory complications, autonomic instability, and muscle spasms. Antispasmodics such as benzodiazepines, baclofen, vecuronium, pancuronium and propofol have been used based on the clinical scenario. MgSO₄ should be used in case of autonomic instability. Clinical condition should be assessed by Ablett score."],
    flags: ["Metronidazole is printed q6h here and q8h in other chapters.", "The alternative cell does not say whether HTIG is still given with doxycycline; HTIG is part of treatment in all cases per the comment."],
  }),
  R({
    id: "toxic-shock", chapter: TOX, section: "13.4 Toxic shock syndrome", condition: "Toxic shock syndrome (TSS) is a rare, life-threatening condition with high grade fever, hypotension, rash, organ failure", page: 89,
    firstLine: [one(d("penicillin G", "Penicillin Crystalline (24 million unit /day)"), d("clindamycin", "Clindamycin 900mg 8h"))],
    alternative: [
      one(d("cefazolin", "Cefazolin (1-2mg 8h)"), d("clindamycin", "Clindamycin 600-900 mg IV q8h")),
      one(d("vancomycin", "Vancomycin 15mg/kg IV q8h"), d("clindamycin", "Clindamycin 600-900 mg IV q8h")),
    ],
    duration: "Duration: 7-10 days",
    notes: [
      "TSS can be cause by Staphylococcus aureus, streptococcus (Group A) or rarely by Clostridium Sordellii.",
      "It may not be possible to pinpoint the etiological agents based on clinical syndromes, but presence of a deep-seated foci (like blunt trauma) or clear signs of skin soft tissue infection are more in favour of TSS caused by Group A Streptococcus.",
      "Presence of a minor superficial skin infection or history of use of vaginal tampons can give clue to TSS caused by Staphylococcus aureus.",
      "Blood cultures, culture and gram stain from an infected site are needed to attain microbiological diagnosis",
    ],
    flags: [
      "Cefazolin is printed '(1-2mg 8h)': the unit is milligrams in print, which cannot be right for an adult dose (the label dose is in grams). Do not use as printed.",
      "The print pairs cefazolin '+' clindamycin 'Or' vancomycin; we read clindamycin as given with either.",
    ],
  }),

  // 14. Bites
  R({
    id: "bite-mammal", chapter: BITE, section: "14.1 Animal (Dog/cat/monkey/Human)", condition: "Cat, dog, bat, racoon, horse, pig, rat", page: 90,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanic acid 625mg q8h for 3 to 5 days"))],
    alternative: [one(d("cefuroxime", "Cefuroxime 500mg q12h")), one(d("doxycycline", "Doxycycline 100mg q12h for 3 to 5 days"))],
    notes: BITE_NOTES,
  }),
  R({
    id: "bite-large", chapter: BITE, section: "14.1 Animal (Dog/cat/monkey/Human)", condition: "Camel, Bear, Alligator", page: 90,
    firstLine: [one(d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g q8h for 5 to 7 days"))],
    notes: BITE_NOTES,
    flags: ["Piperacillin-tazobactam is printed q8h here and q6h in most other chapters."],
  }),
  R({
    id: "bite-monkey", chapter: BITE, section: "14.1 Animal (Dog/cat/monkey/Human)", condition: "Monkey", page: 90,
    firstLine: [one(d("valacyclovir", "Valacyclovir/Acyclovir for 7 days"))],
    notes: ["Herpes virus simiae has to be covered", ...BITE_NOTES],
    flags: ["No dose is printed for valacyclovir or acyclovir."],
  }),
  R({
    id: "bite-human", chapter: BITE, section: "14.1 Animal (Dog/cat/monkey/Human)", condition: "Human Bite", page: 90,
    firstLine: [one(d("amoxicillin-clavulanate", "Early [Not yet infected]: Amoxicillin-Clavulanic acid 625mg q8h for 3 to 5 days"))],
    alternative: [
      when("Late [Signs of infection present]", d("ampicillin-sulbactam", "Inj Ampicillin-Sulbactam 1.5g q6h")),
      when("Late [Signs of infection present]", d("piperacillin-tazobactam", "Inj Piperacillin-tazobactam 4.5g q8h for 3 to 5 days")),
    ],
    notes: BITE_NOTES,
    flags: ["Piperacillin-tazobactam is printed q8h here and q6h in most other chapters."],
  }),
  R({
    id: "insect-bite-infected", chapter: BITE, section: "14.2 Insect Bites", condition: "Insect bite with possible subsequent secondary infection", page: 91,
    firstLine: [one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanate 625mg q8h for 3-5 days (based on clinical response)"))],
    alternative: [one(d("azithromycin", "Azithromycin 500mg OD for 3-5 days"))],
    notes: [
      "Antibiotics are rarely needed for insect bites, but they can be prescribed if the bite becomes infected.",
      "Prevention against insect bites needs the use of effective insect repellents which can significantly reduce the likelihood of bites from mosquitoes and ticks etc. Removal of ticks within 24 hours of their attachment may also decrease the risk of tick-borne diseases",
    ],
  }),

  // 15. Burns
  R({
    id: "burn-first-degree", chapter: BURN, section: "15.1 Minor Burn Wounds", condition: "First-degree burns", page: 92,
    none: "Pour cool, running tap water over the burn. Don't apply ice or ice pack. Apply aloe vera gel or thin layer of petroleum jelly. Protect area from the sun.", firstLine: [],
  }),
  R({
    id: "burn-second-third-degree", chapter: BURN, section: "15.2 Major burn wounds", condition: "Second-degree burns; Third-degree burns: It can be life-threatening", page: 92,
    firstLine: [
      when("For wound care", d("silver sulfadiazine", "Silver sulfadiazine 1% water-soluble cream, is a combination of sulfadiazine and silver with antimicrobial efficacy lasting up to 24 hours.")),
      one(d("silver nitrate", "Silver nitrate (0.5% aqueous) is applied with occlusive dressings but does not penetrate eschar and it depletes electrolytes, and stains the local environment, broad spectrum, may cause methemoglobinemia")),
      one(d("mafenide", "Mafenide acetate, available both as an 8.5% water-soluble cream and a 5% aqueous solution, is among the most commonly employed topical agents. The cream is applied twice a day and has the advantage that it does not require a dressing to adhere to wounds. Mafenide has excellent tissue penetration, including eschar.")),
    ],
    alternative: [one(d("mupirocin", "Mupirocin is a topical treatment of choice for MRSA infections, Gram-positive microbes, and intranasal carriage, inhibits wound healing by a half-life of 2 days, should not be used for longer than 10 days to prevent development of resistance"))],
    notes: [
      "Systemic antimicrobial therapy is only indicated for patients with proven burn wound infection or sepsis (culture proven).",
      "Burn treatment varies depending on the cause and severity. All burns should be kept clean and proper bandages/dressing should be applied, depending on the severity of the wounds.",
      "Treating the patient's pain is key: inadequate control can interfere with wound care.",
      "Systemic antibiotics can be initiated in proven septicaemia or can be given empirically as per hospital antibiograms for suspected sepsis awaiting culture results.",
      "Fever is not a useful sign of an infection, as it may persists due to burn per se.",
    ],
    comments: ["The printed text treats second- and third-degree burns in one shared table cell, so they are one row here. The app's burns fluid and Lund-Browder calculators cover fluid and burn area."],
    flags: ["One printed sentence is incomplete: 'Systemic antibiotics are generally in early post burn period.'"],
  }),

  // 16. Dental
  R({
    id: "gingivitis", chapter: DENT, section: "16.1 Odontogenic tooth infections", condition: "Gingivitis", page: 95,
    none: "Not required", firstLine: [],
    notes: ["Since it is a localized and superficial infection, it requires oral hygiene maintenance and scaling of teeth (only in few cases)."],
  }),
  R({
    id: "periodontitis", chapter: DENT, section: "16.1 Odontogenic tooth infections", condition: "Periodontitis", page: 95,
    firstLine: [one(METRO_400)],
    alternative: [when("In very few cases", d("amoxicillin", "Amoxicillin 1g q8h may be advised."))],
    notes: [
      "If the local treatment and 5 days course of Metronidazole 400mg q8h is not effective surgical treatment is required.",
      "Local treatment (scaling of teeth, pocket treatment) and removal of causative agent.",
      "In case patient is diabetic, adequate glycemic control will help in improving.",
    ],
  }),
  R({
    id: "odontogenic-complicated", chapter: DENT, section: "16.1 Odontogenic tooth infections", condition: "Complicated (severe infections, immunocompromised/ neutropenic etc) eg Ludwig's Angina, Odontogenic Sinusitis, Cavernous Sinus Thrombosis, Brain Abscess etc.", page: 95,
    firstLine: [one(METRO_400, d("amoxicillin", "Amoxicillin 1g q8h may be advised."))],
    alternative: [one(d("amoxicillin-clavulanate", "Amoxicillin- clavulanic acid 1g q12h"))],
    notes: ["Removal of cause of the complication will help. (improving immune status and neutrophil counts)"],
    flags: ["Oral doses are printed for severe infections such as Ludwig's angina, cavernous sinus thrombosis and brain abscess; other chapters treat these with IV drugs (see 2. CNS for brain abscess)."],
  }),

  // 17. Immunocompromised
  R({
    id: "fn-stable", chapter: IMM, section: "17.1 Febrile neutropenia syndrome", condition: "Hemodynamically stable", page: 97,
    firstLine: [one(PIPTAZ), one(CEFSUL_Q12)],
    alternative: [one(MERO_1), one(d("imipenem", "Imipenem 500mg IV q6h"))],
    notes: [
      "If blood cultures are negative, patient is haemodynamically stable but still febrile, blood culture should be repeated & alternate cause of fever should be looked for (fungal/viral).",
      "Continue broad-spectrum antibiotics until the patient is afebrile for at least 3 days.",
      ...FN_NOTES,
    ],
    flags: [FN_ANC_FLAG],
  }),
  R({
    id: "fn-unstable", chapter: IMM, section: "17.1 Febrile neutropenia syndrome", condition: "Hemodynamically unstable", page: 97,
    firstLine: [one(MERO_1, d("vancomycin", "Vancomycin 25 mg/kg loading and 15 mg/kg q8h/12h"), d("polymyxin B", "Inj Polymyxin B (15-20 lakhs units IV stat, followed by 7.5-10 lakhs IV q12h"))],
    alternative: [one(d("imipenem", "Imipenem 500mg IV q6h"))],
    notes: [
      "Consider adding Caspofungin if fungal infection is a consideration (persistent fever with negative cultures)",
      CAZ_AVI_FN,
      ...FN_NOTES,
    ],
    comments: [
      "The guideline adds a glycopeptide for haemodynamic instability or severe sepsis, MRSA or resistant pneumococcal colonisation, suspected catheter infection, skin or soft-tissue infection, or gram-positive bacteria in blood before identification.",
      "It adds colistin or polymyxin B for haemodynamic instability, carbapenem-resistant gram-negative colonisation or previous infection, or gram-negative bacteria in blood with persistent fever and instability.",
    ],
    flags: [FN_ANC_FLAG, "Caspofungin is printed with no dose here.", "The alternative cell prints imipenem alone; whether vancomycin and polymyxin B are still added is not printed."],
  }),
  R({
    id: "sot-postop-fever", chapter: IMM, section: "17.2 Infections in Solid Organ Transplant recipients", condition: "Immediate post-operative fever (first 48 hours) without hemodynamic instability", page: 98,
    none: "Close observation without any change of antimicrobials", firstLine: [],
    duration: "Duration: 48 hours",
    notes: ["Rule out non-infectious causes, hematoma, DVT, transfusion fever, etc."],
  }),
  R({
    id: "sot-ssi", chapter: IMM, section: "17.2 Infections in Solid Organ Transplant recipients", condition: "Surgical site infection", page: 98,
    regimenText: "Treatment based on hospital antibiogram and type of surgery and modify as per culture results", firstLine: [],
  }),
  R({
    id: "asplenia-fever", chapter: IMM, section: "17.3 Infections in Asplenia", condition: "Acute onset undifferentiated fever", page: 99,
    firstLine: [one(d("ceftriaxone", "Ceftriaxone 2g IV q 12h"))],
    alternative: [one(d("cefotaxime", "Cefotaxime 2g IV q8h")), one(d("amoxicillin-clavulanate", "Amoxicillin-clavulanic acid 1.2g IV q8h"))],
    duration: "Duration: 7 days",
    notes: [
      "Consider following the approach in acute undifferentiated fever section",
      "Refer to section on community onset sepsis",
      "Patient education, vaccination and antibiotic chemoprophylaxis are recommended for all individuals with asplenia to prevent infections.",
    ],
    comments: ["For community-acquired sepsis in asplenia the guideline points to its community-onset sepsis section (3. Febrile Syndromes)."],
  }),
  R({
    id: "candidiasis-invasive", chapter: IMM, section: "17.4 Invasive Fungal Infections", condition: "Invasive Candidiasis", page: 99,
    firstLine: ECHINOCANDINS,
    alternative: [one(LAMB_3_5)],
    duration: "Duration of therapy: 14 days of antifungal therapy is recommended after the first negative blood culture post antifungal therapy.",
    notes: [
      "Echinocandins (caspofungin, anidulafungin, or micafungin) are recommended as first-line agents",
      "Repeat culture to be done to look for clearance of candidemia, by 3rd day of antifungal treatment.",
      "Central venous catheters (CVCs) should be removed as early as possible when the source is presumed to be the CVC.",
      "Transition from echinocandin to fluconazole is recommended after 5–7 days amongst patients who have isolates that are susceptible to fluconazole, who are clinically stable, and in whom repeat cultures while on antifungal therapy are negative.",
    ],
  }),
  R({
    id: "aspergillosis-invasive", chapter: IMM, section: "17.4 Invasive Fungal Infections", condition: "Invasive aspergillosis", page: 100,
    firstLine: [
      one(d("voriconazole", "Voriconazole (6mg/kg X 2 doses Followed by 4 mg/kg q12h)")),
      one(d("isavuconazole", "Isavuconazole 200mg TDS for 6 doses and 200mg OD")),
    ],
    alternative: [one(POSA_300), one(d("liposomal amphotericin B", "Liposomal Amphotericin B 3 to 5 mg/kg/day OD"))],
    notes: [
      "Duration is 6-12 weeks but prolonged treatment may be required depending on the site of infection and resolution of symptoms.",
      "Therapeutic Dose Monitoring (TDM) of voriconazole/posaconazole is recommended.",
    ],
    flags: ["The voriconazole loading doses are printed with no interval ('X 2 doses')."],
  }),
  R({
    id: "mucormycosis", chapter: IMM, section: "17.4 Invasive Fungal Infections", condition: "Mucormycosis", page: 100,
    firstLine: [one(d("liposomal amphotericin B", "Liposomal Amphotericin B: 5 to 10 mg/kg/day OD (concomitant administration with other nephrotoxic drugs should be avoided)"))],
    alternative: [one(d("isavuconazole", "Isavuconazole 200mg TDS for 2 days and 200mg OD")), one(POSA_300)],
    notes: [
      "Surgical debridement at the earliest to the extent possible Amphotericin deoxycholate (1-1.5mg/kg/day) is an alternative option to liposomal amphotericin B, though less preferred due to increased adverse events. Nephrotoxicity may be reduced by prehydration with Normal Saline and by administering Amphotericin B deoxycholate at rate 0.08mg/kg/hour.",
      "Duration of therapy for mucormycosis is difficult to define, but in general 2 weeks, after complete surgical debridement is advised. If complete surgical debridement is not done or not possible then therapy should be continued till radiological resolution.",
    ],
    flags: ["Amphotericin B deoxycholate up to 1.5 mg/kg/day is at the top of the label's daily limit; check against the label before use."],
  }),
  R({
    id: "bmt-antifungal-prophylaxis", chapter: IMM, section: "17.5 Infections in Bone Marrow Transplant (pre-engraftment)", condition: "Antifungal prophylaxis", page: 101,
    firstLine: [
      when("Allogenic HSCT", d("posaconazole", "Posaconazole 300mg BD for 1 day and then 300mg OD (for Allogenic HSCT)")),
      when("Autologous HSCT", d("fluconazole", "Fluconazole 200mg OD (for Autologous HSCT)")),
    ],
    notes: [
      "This may be administered IV/oral. Blood levels may be monitored if TDM monitoring facilities are present. If posaconazole is contraindicated then alternative agents include liposomal Amphotericin or an echinocandin.",
      "Duration: typically given till engraftment; but may be prolonged if used as secondary prophylaxis or concomitant GVHD",
    ],
  }),
  R({
    id: "bmt-antiviral-prophylaxis", chapter: IMM, section: "17.5 Infections in Bone Marrow Transplant (pre-engraftment)", condition: "Antiviral prophylaxis", page: 101,
    firstLine: [one(d("acyclovir", "Acyclovir 400mg BD"))],
    notes: ["Continued in the post-transplant period for 6 months for autologous and 1 year for allogeneic BMT."],
  }),
  R({
    id: "bmt-cmv", chapter: IMM, section: "17.5 Infections in Bone Marrow Transplant (pre-engraftment)", condition: "CMV management", page: 101,
    regimenText: "Letermovir prophylaxis is the preferred approach for allogenic HSCT hosts.", firstLine: [],
    notes: [
      "If prophylaxis not feasible, follow pre-emptive strategy.",
      "Consider pre-emptive therapy if 2 consecutive viral loads (CMV viral load 1000-10,000 copies/ml) are showing an upward trend suggesting possibility of progression to CMV disease.",
      "Start pre-emptive anti-CMV therapy if CMV viral load is high (>1000 copies/ml).",
      "Start definitive therapy of CMV disease (any viral load) with Ganciclovir or Valganciclovir.",
      "Note: CMV disease may occur without detectable CMV viremia.",
      "Treatment response assessment once every 2 weeks: clinically as well as based on CMV PCR.",
      "Autologous transplant: no CMV surveillance is needed.",
    ],
    comments: ["Viral load monitoring starts at day 14 (haploidentical or matched unrelated donor, then every 7-14 days) or day 28 (matched sibling), and every 2 weeks during GVHD treatment."],
    flags: ["Letermovir is printed with no dose.", "The two pre-emptive thresholds overlap: an upward trend at 1,000-10,000 copies/ml, and any load above 1,000 copies/ml."],
  }),
  R({
    id: "bmt-pcp-prophylaxis", chapter: IMM, section: "17.5 Infections in Bone Marrow Transplant (post-engraftment)", condition: "Antibiotic + PCP prophylaxis", page: 102,
    firstLine: [
      one(d("cotrimoxazole", "Stable and engrafted patient: Cotrimoxazole double strength (960 mg) one tab three times a week or one tab three times a week"), d("penicillin", "*Penicillin 400 mg orally q12h for 1 year")),
      one(d("cotrimoxazole", "Stable and engrafted patient: Cotrimoxazole double strength (960 mg) one tab three times a week or one tab three times a week"), d("amoxicillin", "Amoxicillin 500 mg 12 hrly* for 1 year")),
    ],
    notes: [
      "*Penicillin prophylaxis in those patients who have not taken Pneumococcus, Haemophilus and Meningococcal vaccination.",
      "Penicillin prophylaxis in those with splenectomy or those with sickle cell anemia to be continued till 14 years.",
      "Prophylaxis for bacterial infections is not advised in Indian settings as there are high resistance rates to fluoroquinolones among Enteric GNBs (like E. coli and Klebsiella spp.) as per ICMR and NCDC data on AMR surveillance.",
    ],
    flags: ["The co-trimoxazole schedule is printed twice the same way ('three times a week or one tab three times a week'); the second option was probably meant to differ."],
  }),
  R({
    id: "bmt-antifungal-post", chapter: IMM, section: "17.5 Infections in Bone Marrow Transplant (post-engraftment)", condition: "Antifungal prophylaxis", page: 102,
    firstLine: [one(d("posaconazole", "Posaconazole IV or oral: Loading dose of 300 mg BD on the first day, then 300 mg OD thereafter."))],
    notes: [
      "Needed in case of secondary prophylaxis or if concomitant GVHD (Grade 3-4).",
      "Choice of posaconazole/ liposomal amphotericin B or echinocandins based on oral medication tolerability, requirement of mold active prophylaxis, intolerance to azoles (liver function derangement, hallucination, drug interaction), and presence of GVHD.",
      "Blood levels of posaconazole can be monitored if TDM facilities are present.",
      "Till Day +90 (3 months post HSCT) but may prolong if presence of acute GVHD.",
    ],
  }),
  R({
    id: "bmt-cap", chapter: IMM, section: "17.6 Treatment of infections in BMT", condition: "Community acquired pneumonia (CAP)", page: 103,
    firstLine: [one(PIPTAZ_Q_6H, d("azithromycin", "Azithromycin 500 mg daily and / or Doxycycline 100mg q12h"))],
    alternative: [
      one(d("imipenem", "Imipenem 1g stat and 500mg q6hrly"), AZITHRO_500_DAILY),
      one(d("imipenem", "Imipenem 1g stat and 500mg q6hrly"), DOXY_Q12),
      one(d("meropenem", "Meropenem 1g q8h"), AZITHRO_500_DAILY),
      one(d("meropenem", "Meropenem 1g q8h"), DOXY_Q12),
    ],
    duration: "Duration:7 days",
    notes: ["If possible, send respiratory samples for PCR etiological diagnosis. Add MRSA agent if Necrotizing pneumonia preceding Influenza infection Vancomycin 25 mg/kg IV stat followed by 15mg/kg q 8-12h Or Teicoplanin 400 mg twice daily for 3 doses and then 8-10mg/kg OD Or Linezolid 600 mg twice daily PO or IV (after TB is excluded) Work up for opportunistic infections."],
    flags: ["Teicoplanin maintenance is printed 8-10 mg/kg here and 10 mg/kg in 12.5 Community Acquired Pneumonia."],
  }),
  R({
    id: "bmt-ssti", chapter: IMM, section: "17.6 Treatment of infections in BMT", condition: "Skin and soft tissue infection", page: 103,
    firstLine: [one(PIPTAZ_Q_6H, TEICO_BMT), one(PIPTAZ_Q_6H, VANC_LOAD)],
    alternative: [
      when("Necrotizing fasciitis", d("meropenem", "Meropenem 1g q8h"), TEICO_BMT, d("clindamycin", "+/- Clindamycin 600-900mg q8h")),
      when("Necrotizing fasciitis", d("meropenem", "Meropenem 1g q8h"), VANC_LOAD, d("clindamycin", "+/- Clindamycin 600-900mg q8h")),
    ],
    duration: "Duration: 5-7 days",
    notes: ["For MRSA coverage consider use of Teicoplanin/Vancomycin. Consider the use of clindamycin where anti-toxin activity is desired (e.g. necrotizing fasciitis)."],
  }),
  R({
    id: "bmt-hsv", chapter: IMM, section: "17.6 Treatment of infections in BMT", condition: "Herpes simplex", page: 104,
    firstLine: [one(d("acyclovir", "Acyclovir 400mg TDS"))],
    alternative: [one(d("famciclovir", "Tab Famciclovir 500mg BD for 7 days"))],
    notes: ["Dose and Duration of therapy depends on organ involvement."],
  }),
  R({
    id: "bmt-vzv", chapter: IMM, section: "17.6 Treatment of infections in BMT", condition: "Varicella or disseminated zoster or localized zoster", page: 104,
    firstLine: [one(d("acyclovir", "Acyclovir 800mg five times a day"))],
    alternative: [one(d("valacyclovir", "Tab Valacyclovir 1g TDS"))],
    duration: "Duration: 7 days",
    notes: ["Intravenous therapy is recommended in all severe and complicated cases."],
  }),
  R({
    id: "bmt-cmv-disease", chapter: IMM, section: "17.6 Treatment of infections in BMT", condition: "CMV reactivation or disease (colitis, pneumonitis, hepatitis, retinitis, encephalitis)", page: 104,
    firstLine: [one(d("ganciclovir", "Ganciclovir 5mg/kg BD or Valgancyclovir 900mg BD"))],
    alternative: [when("In case of treatment failure", d("foscarnet", "Foscarnet (if available) in case of treatment failure"))],
    notes: ["Treat till resolution of clinical symptoms and signs or resolution of viremia (2 negative viral load reports at 14 days interval). In case of treatment failure with Ganciclovir, foscarnet is the drug of choice."],
    flags: ["Foscarnet is printed with no dose."],
  }),
  R({
    id: "pcp", chapter: IMM, section: "17.6 Treatment of infections in BMT", condition: "Pneumocystis jirovecii pneumonia", page: 104,
    firstLine: [one(d("cotrimoxazole", "Co-trimoxazole 15-20 mg/kg of TMP component in divided doses"))],
    alternative: [one(d("clindamycin", "Clindamycin 600mg IV q8h"), d("primaquine", "Primaquine 15mg BD"))],
    duration: "Duration of therapy: 21 days.",
    notes: ["Corticosteroids to be considered as an adjunctive therapy in hypoxic patients along with antimicrobial therapy against PCP."],
    flags: ["Co-trimoxazole is printed with no frequency ('in divided doses') and without saying per day.", "Primaquine is printed 15 mg twice a day; other references give it once a day."],
  }),

  // 18. Healthcare associated
  R({
    id: "icu-fever", chapter: HAI, section: "18.1 Fever in ICU", condition: "Fever in ICU can be due to infective or non-infective causes. Empiric therapy for HAI would depend upon the infectious syndrome, organism prevalent in the unit, local resistance pattern", page: 106,
    regimenText: "For empirical antibiotic recommendations – refer to respective sections / tables as per suspected site of infections", firstLine: [],
    notes: [
      "Common infectious causes include ventilator-associated pneumonia, catheter-related bloodstream infections, catheter associated urinary tract infections, surgical site infections, and hospital onset bacteremia from any other source.",
      "Draw two sets (each set having 1 aerobic and 1 anaerobic bottle) of blood cultures, from two different sites before starting treatment with antimicrobials.",
      "De-escalation should be done once the culture reports are available.",
    ],
  }),
  R({
    id: "candidiasis-hai", chapter: HAI, section: "18.2 Invasive Candidiasis", condition: "Invasive candidiasis", page: 106,
    firstLine: [
      ...ECHINOCANDINS,
      when("can choose fluconazole if patient is stable and azole resistant candida (like C. glabrata, C. auris and C. krusei) are not commonly seen in particular health care facility", d("fluconazole", "Fluconazole PO/IV 800mg (12 mg/kg) loading dose, then 400 mg (6 mg/kg) daily (can choose fluconazole if patient is stable and azole resistant candida (like C. glabrata, C. auris and C. krusei) are not commonly seen in particular health care facility")),
    ],
    alternative: [one(LAMB_3_5)],
    notes: [
      "Echinocandins (caspofungin, anidulafungin, or micafungin) are recommended as first-line agents, regardless of the underlying disease.",
      "Transition from echinocandins to fluconazole is recommended after 5–7 days among patients who have isolates that are susceptible to fluconazole, who are clinically stable, and in whom repeat cultures on antifungal therapy are negative.",
    ],
  }),
  R({
    id: "vap", chapter: HAI, section: "18.3 Hospital-acquired pneumonia or Ventilator associated pneumonia", condition: "VAP", page: 107,
    firstLine: [one(PIPTAZ), one(CEFSUL_Q12)],
    alternative: [one(MERO_1), one(d("imipenem", "Imipenem 500 mg IV q6h"))],
    duration: "Duration of therapy is 7 days",
    notes: ["All hospital onset infections; should be managed as per hospital antibiograms; these recommendations are general especially for places where there is no antibiogram (it is highly recommended to generate antibiograms). Change the empiric regimen based on susceptibility testing.", ANTIBIOGRAM_ICU],
  }),
  R({
    id: "vap-carbapenem", chapter: HAI, section: "18.3 Hospital-acquired pneumonia or Ventilator associated pneumonia", condition: "VAP in patients with recent exposure to BL-BLI / Carbapenems", page: 107,
    firstLine: CRO_FIRST,
    alternative: [
      when("as add-on therapy to those mentioned in 1st column (based on local antibiogram)", FOSFO_IV),
      when("as add-on therapy to those mentioned in 1st column (based on local antibiogram)", TIGE),
      when("as add-on therapy to those mentioned in 1st column (based on local antibiogram)", d("minocycline", "Minocycline 200mg IV BD")),
    ],
    duration: "Duration of therapy is 7 days",
    notes: ["Combination of Ceftazidime-avibactam 2.5 g iv q8h + Aztreonam 2 g IV q8h is discouraged for empiric use as there is resistance reported to this in E.coli and Pseudomonas spp.; it is intrinsically resistant to Acinetobacter baumannii. Targeted therapy should be used as sensitivity testing results of specimens from lower respiratory tract are available.", ANTIBIOGRAM_ICU],
    flags: [CAZ_AVI_FLAG, "Minocycline 200 mg IV twice a day is printed with no loading or step-down; the label gives 200 mg first, then 100 mg every 12 hours."],
  }),
  R({
    id: "clabsi-stable", chapter: HAI, section: "18.4 Central Line-Associated Bloodstream Infection (CLABSI)", condition: "CLABSI without previous antibiotic exposure and stable", page: 108,
    firstLine: [
      one(d("piperacillin-tazobactam", "Piperacillin- tazobactam 4.5g iv q6h"), d("vancomycin", "Inj Vancomycin (15 mg/kg IV q8–12h)")),
      one(d("piperacillin-tazobactam", "Piperacillin- tazobactam 4.5g iv q6h"), TEICO_CLABSI),
      one(d("cefoperazone-sulbactam", "Cefoperazone-sulbactam 3g iv bd"), d("vancomycin", "Inj Vancomycin (15 mg/kg IV q8–12h)")),
      one(d("cefoperazone-sulbactam", "Cefoperazone-sulbactam 3g iv bd"), TEICO_CLABSI),
    ],
    alternative: [
      one(d("meropenem", "Meropenem 1g iv q8h"), d("vancomycin", "Inj Vancomycin 1g iv bd")),
      one(d("meropenem", "Meropenem 1g iv q8h"), TEICO_CLABSI),
      one(d("imipenem-cilastatin", "Imipenem -cilastatin 500 mg IV q6h"), d("vancomycin", "Inj Vancomycin 1g iv bd")),
      one(d("imipenem-cilastatin", "Imipenem -cilastatin 500 mg IV q6h"), TEICO_CLABSI),
    ],
    duration: "Duration of therapy is 7-10 days (depending on pathogen).",
    notes: [
      "All hospital onset infections; should be managed as per hospital antibiograms; these recommendations are general and especially for places where there is no antibiogram (it is highly recommended to generate antibiograms). Blood culture should be obtained prior to initiation of antibiotic therapy.",
      "Catheter removal is advised.",
    ],
    comments: ["Paired blood cultures (catheter and peripheral vein, labelled by site) are sent before antibiotics; if no peripheral sample is possible, two samples through different lumens."],
    flags: ["Vancomycin is printed 15 mg/kg with the first-line drugs and a fixed 1 g twice a day with the alternatives."],
  }),
  R({
    id: "clabsi-carbapenem", chapter: HAI, section: "18.4 Central Line-Associated Bloodstream Infection (CLABSI)", condition: "CLABSI with recent exposure to carbapenems or BL-BLIs exposure and / or unstable", page: 109,
    firstLine: CRO_FIRST_CLABSI,
    alternative: [when("as add-on therapy to those mentioned in 1st column (based on local antibiogram)", d("fosfomycin", "Fosfomycin 4g IV q6h as add-on therapy to those mentioned in 1st column (based on local antibiogram)"))],
    duration: "Duration of therapy is 7-10 days (depending on pathogen).",
    notes: [
      "Add candida cover (echinocandins) if local antibiograms suggest incidence of candida in CLABSI",
      "Target therapy based on susceptibility testing results.",
      "Combination of Ceftazidime-avibactam 2.5g IV q8h + Aztreonam 2g IV q8h is discouraged to be used empirically as there is resistance reported to this in E.coli and Pseudomonas spp.; it is intrinsically resistant to Acinetobacter baumannii.",
    ],
    comments: ["The guideline adds empirical cover for carbapenem-resistant organisms for haemodynamic instability, colonisation or previous infection with carbapenem-resistant gram-negative bacteria, or gram-negative bacteria in blood with persistent fever and instability."],
    flags: [CAZ_AVI_FLAG],
  }),
  R({
    id: "cdi", chapter: HAI, section: "18.5 Antibiotic Associated Diarrhoea", condition: "Antibiotic Associated Diarrhoea", page: 110,
    firstLine: [one(d("vancomycin", "Oral vancomycin 125mg QID"))],
    alternative: [when("if toxic megacolon or ileus or hypotension is present", d("metronidazole", "Add IV Metronidazole 500 mg TDS if toxic megacolon or ileus or hypotension is present"))],
    notes: [
      "Discontinuation of antibiotics is encouraged in patients with Antibiotic Associated Diarrhea.",
      "Send stool sample for Clostridium difficile – Glutamate Dehydrogenase (GDH) and Toxin Detection by ELISA or RDT (or PCR if available).",
    ],
    flags: ["No duration is printed for oral vancomycin.", "IV metronidazole is printed as added to oral vancomycin, not instead of it."],
  }),
  R({
    id: "cauti-mild", chapter: HAI, section: "18.6 Catheter associated urinary tract infection (CAUTI)", condition: "CAUTI- not severely ill", page: 111,
    firstLine: [one(d("fosfomycin", "Fosfomycin 3g stat PO Await culture, remove catheter if possible"))],
    alternative: [one(d("amikacin", "Amikacin 15 mg/kg single dose"))],
    duration: CAUTI_DURATION,
    notes: [HAI_ANTIBIOGRAM, "Target antibiotics as per culture reports", ...CAUTI_NOTES],
  }),
  R({
    id: "cauti-severe", chapter: HAI, section: "18.6 Catheter associated urinary tract infection (CAUTI)", condition: "CAUTI – Severely ill", page: 111,
    firstLine: [one(d("piperacillin-tazobactam", "Piperacillin-tazobactam 4.5g IV QID")), one(d("meropenem", "Meropenem 1g IV TDS"))],
    alternative: [
      when("Cover for CRO* if patient recent exposed to BL-BLI / Carbapenems; In combination with a carbapenem (meropenem/imipenem)", d("colistin", "*Colistin 9MU IV stat, then 4.5 MU IV q12h")),
      when("Cover for CRO* if patient recent exposed to BL-BLI / Carbapenems; In combination with a carbapenem (meropenem/imipenem)", d("fosfomycin", "*Fosfomycin 4g IV q6h")),
    ],
    duration: CAUTI_DURATION,
    notes: CAUTI_NOTES,
  }),
  R({
    id: "tertiary-peritonitis", chapter: HAI, section: "18.7 Intra-abdominal infection", condition: "Tertiary Peritonitis", page: 112,
    firstLine: [one(d("imipenem-cilastatin", "Imipenem-cilastatin IV 500 mg QID")), one(d("meropenem", "Meropenem 1g IV TDS"))],
    alternative: [
      when(CRO_WHEN, POLYB),
      when(CRO_WHEN, COLISTIN),
      when(CRO_WHEN, FOSFO_IV),
      when(CRO_WHEN, TIGE),
    ],
    duration: "Duration: 5-7 days (if source reduction is being done)",
    notes: [HAI_ANTIBIOGRAM, "Add Candida cover (Fluconazole or Echinocandin) if risk factors for candida present"],
  }),

  // 19. Neonatal
  R({
    id: "neonatal-psbi", chapter: NEO, section: "19.1 Neonatal infections", condition: "Possible serious bacterial infection, PSBI (community acquired)", page: 113,
    firstLine: [
      one(d("amoxicillin", "Amoxicillin; 20-40 mg/kg/dose PO* q8h"), NEO_GENT),
      one(NEO_AMPI, NEO_GENT),
    ],
    alternative: [when("In case of meningitis", NEO_AMPI, NEO_CEFOTAX)],
    duration: "If culture-negative: 5-7 days; If culture positive: 7-14 days",
    notes: [
      "Consider PSBI if any one of the following signs is present:",
      "Signs are nonspecific.",
      NEO_ABBREV,
    ],
    comments: ["In meningitis the printed duration is 21 days.", "The printed signs are: not able to feed since birth or stopped feeding well, no movement or movement only on stimulation, convulsions, fast breathing (60 or more a minute) under 7 days of age, severe chest in-drawing, fever of 38.0 °C or more, or temperature below 35.5 °C."],
    flags: ["The printed first-line cell joins amoxicillin 'Or' ampicillin with 'AND' gentamicin; we read gentamicin as given with either.", NEO_MENINGITIS_FLAG],
  }),
  R({
    id: "neonatal-psbi-hai", chapter: NEO, section: "19.1 Neonatal infections", condition: "Possible serious bacterial infection (possible hospital acquired/community with high AMR, e.g., >10% prevalence of ESBL), without meningitis", page: 113,
    firstLine: [
      one(NEO_AMIKACIN, d("piperacillin-tazobactam", "(Piperacillin-tazobactam; ≤ 30 weeks PMA: 100 mg/kg/dose IV infusion over one hour q8h; >30 and ≤ 35 weeks PMA: 80 mg/kg/dose IV infusion over one-hour q6h; >35 and ≤ 49 weeks PMA: 80 mg/kg/dose IV infusion over one hour q4h")),
      one(NEO_AMIKACIN, d("ciprofloxacin", "Ciprofloxacin (may be avoided in neonates because of concerns of arthropathy) 10 mg/kg/dose IV q12 h)")),
    ],
    alternative: [
      one(NEO_MERO),
      when("In case of high rates of MRSA, ADD Teicoplanin", d("teicoplanin", "Teicoplanin; 10 mg/kg/dose IV q 12 h for 3 doses, then 10mg/kg/day IV/IM q 24 h")),
    ],
    duration: "If culture-negative: 5-7 days; If culture positive: 7-14 days; If treating for possible MRSA, prefer 14 days",
    notes: [
      "Do not mix amikacin with Piperacillin-tazobactam due to Y – site incompatibilities.",
      "Since in vitro response to teicoplanin is much better and being less nephrotoxic, it may replace vancomycin which requires mandatory TDM's",
      NEO_ABBREV,
    ],
    flags: ["Piperacillin-tazobactam every 4 hours for infants over 35 weeks PMA is unusual; check against a second neonatal source before use."],
  }),
  R({
    id: "neonatal-meningitis", chapter: NEO, section: "19.1 Neonatal infections", condition: "Meningitis", page: 114,
    firstLine: [one(d("cefotaxime", "Cefotaxime (dose as mentioned above)"))],
    alternative: [
      one(d("ampicillin", "Ampicillin (dose as mentioned above)"), d("cefepime", "Cefepime; < 36 weeks GA and <30 days PNA: 30-50 mg/kg/dose IV q 12 h; ≥ 36 weeks GA and < 30 days PNA: 50 mg/kg/dose IV q12h")),
      when("If ESBL prevalence is > 10%", d("meropenem", "Meropenem (dose as mentioned above)")),
    ],
    duration: "21 days",
    notes: ["May avoid aminoglycosides for meningitis due to poor CSF penetration", NEO_ABBREV],
    comments: ["'Dose as mentioned above' points to the cefotaxime, ampicillin and meropenem dose bands in the two PSBI rows (neonatal-psbi and neonatal-psbi-hai)."],
    flags: [NEO_MENINGITIS_FLAG],
  }),
  R({
    id: "neonatal-conjunctivitis-bacterial", chapter: NEO, section: "19.1 Neonatal infections", condition: "Conjunctivitis: Bacterial", page: 115,
    firstLine: [one(d("tobramycin", "Tobramycin or gentamicin; Ophthalmic drops— q6-8h"))],
    duration: "7 days",
  }),
  R({
    id: "neonatal-conjunctivitis-viral", chapter: NEO, section: "19.1 Neonatal infections", condition: "Conjunctivitis: Viral", page: 115,
    regimenText: "Mild to moderate: No antiviral agent. Only supportive care.",
    firstLine: [
      when("Severe; HSV conjunctivitis", d("acyclovir", "Acyclovir; 20 mg/kg/dose IV q8h"), d("trifluridine", "Trifluridine; 1% topical eyedrops q 2-3h")),
      when("Severe; HSV conjunctivitis", d("acyclovir", "Acyclovir; 20 mg/kg/dose IV q8h"), d("ganciclovir", "Ganciclovir gel; 0.15% topical q2-3h")),
    ],
    duration: "14 days; 21 days if disseminated or CNS HSV disease",
    notes: ["Adenovirus conjunctivitis: No specific antiviral agent", "CMV conjunctivitis (extremely rare):", "treat underlying systemic disease with IV ganciclovir"],
  }),
  R({
    id: "neonatal-superficial", chapter: NEO, section: "19.1 Neonatal infections", condition: "Superficial infections (omphalitis, superficial abscesses)", page: 116,
    firstLine: [
      when("Mild", d("cloxacillin", "Cloxacillin; 25-50 mg/kg/dose PO* q6h")),
      when("Severe", d("cloxacillin", "Cloxacillin; ≤7 days of PNA and <2 kg: 25 mg/kg/dose IV q12h; ≤7 days of PNA and <2 kg: 25 mg/kg/dose IV q8h; 7-28 days PNA and < 2 kg: 25 mg/kg/dose IV q8h; 7-28 days PNA and > 2 kg: 25 mg/kg/dose IV q6h"), d("gentamicin", "Gentamicin (Dose as mentioned above)")),
    ],
    alternative: [one(d("clindamycin", "Clindamycin; <4 weeks PNA: 15-20 mg/kg/day IV 6-8 hrly; No dosing recommendation for preterm neonates"), d("gentamicin", "Gentamicin (Dose as mentioned above)"))],
    notes: [NEO_ABBREV],
    comments: ["The printed duration is 5-7 days for mild infection and 7-10 days for severe infection."],
    flags: [
      "Two printed cloxacillin bands both read '≤7 days of PNA and <2 kg', one every 12 hours and one every 8 hours; the second was probably meant for babies over 2 kg. Do not use until checked.",
      "'Dose as mentioned above' for gentamicin points to the PSBI row (neonatal-psbi).",
    ],
  }),
  R({
    id: "neonatal-tetanus", chapter: NEO, section: "19.1 Neonatal infections", condition: "Tetanus Neonatorum", page: 116,
    firstLine: [one(
      d("tetanus immunoglobulin", "Tetanus Immunoglobulin; 6,000 IU* IM* once"),
      d("metronidazole", "Metronidazole; < 34 weeks PMA: 15 mg/kg LD* followed by 7.5 mg/kg/dose q12h; 34 to 40 weeks PMA: 15 mg/kg LD followed by 7.5 mg/kg/dose q8h; > 40 weeks PMA: 15 mg/kg LD followed by 7.5 mg/kg/dose q6h"),
    )],
    alternative: [one(d("penicillin G", "Alternative to metronidazole is penicillin G (less preferred as it may worsen spasms); 50,000 IU/kg/dose IV q 6-8h"))],
    notes: ["India was declared free of maternal and neonatal tetanus on 15th May, 2015.", NEO_ABBREV],
    flags: ["Tetanus immunoglobulin 6,000 IU for a newborn is twelve times the 500 IU adult dose printed in 13.3 Tetanus; check against a second source before use."],
  }),
  R({
    id: "neonatal-candidiasis", chapter: NEO, section: "19.1 Neonatal infections", condition: "Oro-cutaneous candidiasis", page: 116,
    firstLine: [
      when("Localised; Cutaneous; Term and late preterm infants", d("clotrimazole", "Clotrimazole; 1% ointment locally q 8-12h")),
      when("Localised; Oral; Term and late preterm infants", d("nystatin", "2% nystatin suspension after every feed")),
      when("Localised; Oral; Term and late preterm infants", d("clotrimazole", "1% clotrimazole suspension after every feed")),
      when("Preterm infants (especially extremely preterm)", d("fluconazole", "Fluconazole; 12 mg/kg/dose q24 h")),
      when("Preterm infants (especially extremely preterm)", d("amphotericin B", "Amphotericin B; 1 mg/kg/dose q24h")),
    ],
    alternative: [
      when("Widespread (burn like) or cutaneous candidiasis [term or preterm]", d("fluconazole", "Fluconazole (dose mentioned in the left-hand side column)")),
      when("Widespread (burn like) or cutaneous candidiasis [term or preterm]", d("amphotericin B", "Amphotericin B (dose mentioned in the left-hand side column)")),
    ],
    notes: [NEO_ABBREV],
    comments: ["The printed duration is 7-10 days and 48 hours after lesions clear for localised disease, and 14-21 days in preterm infants."],
    flags: ["Nystatin is printed as a '2%' suspension; nystatin oral suspension is usually labelled in units (100,000 units/ml)."],
  }),
  R({
    id: "neonatal-hsv", chapter: NEO, section: "19.1 Neonatal infections", condition: "Disseminated or CNS HSV infection", page: 117,
    firstLine: [one(d("acyclovir", "Acyclovir; 20 mg/kg/dose IV q 8 h"), d("acyclovir", "Post treatment for CNS disease, suppressive regimen; Acyclovir 300 mg/m²/dose PO q8h"))],
    duration: "for the IV regimen: 21 days; for the oral suppressive therapy post-treatment: 6 months",
    notes: [
      "HSV CNS infection: focal neurological deficits, profound encephalopathy and CSF picture which is not typical of bacterial meningitis",
      "Disseminated HSV infection: severe sepsis-like syndrome with severe liver dysfunction (markedly raised aminotransferases)",
    ],
  }),
  R({
    id: "neonatal-antifungal-prophylaxis", chapter: NEO, section: "19.1 Neonatal infections", condition: "Antifungal prophylaxis in VLBW babies", page: 118,
    firstLine: [
      one(d("fluconazole", "Fluconazole 3 or 6 mg/kg 2 times per week iv or orally in ALL neonates <1000 g in NICUs with high frequency of IC")),
      one(d("fluconazole", "Fluconazole 3 or 6 mg/kg 2 times per week iv or orally in NICUs with a lower incidence of IC (i.e. <2%) for neonates: (a)with birth weight <1000 g,(b)who have risk factors (i.e. central venous catheters, third-generation cephalosporins and carbapenems) for the development of IC (B-II)")),
    ],
    notes: ["*Decision for prophylaxis is on an individual basis"],
  }),
];

/** Rows that match every word of the query, across drug names, condition, section and chapter. */
export function searchGuide(query: string): GuideRow[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...ANTIBIOTIC_GUIDE];
  return ANTIBIOTIC_GUIDE.filter((r) => {
    const hay = [r.id, r.chapter, r.section, r.condition, ...[...r.firstLine, ...r.alternative].flatMap((o) => o.together.map((x) => x.drug))].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export const NOT_CHECKED_WARNING =
  "Read from a text extraction of the guideline, not yet checked line by line against the printed table. Check the printed guideline before use.";

export const CHECKED_NOTE =
  "Every row was read against the printed guideline (November 2025 edition). That checks the transcription only: it is not a clinical review. Follow the printed guideline and your local antibiogram.";

export function renderRow(r: GuideRow): string {
  const opt = (o: Option) => `${o.when ? `${o.when}: ` : ""}${o.together.map((x) => x.text).join(" + ")}`;
  const lines = [`${r.section}, ${r.condition}`];
  if (r.none) lines.push(`- No antimicrobial: ${r.none}`);
  if (r.regimenText) lines.push(`- Regimen as printed: ${r.regimenText}`);
  if (r.firstLine.length) lines.push(`- First line (choose one):`, ...r.firstLine.map((o) => `  - ${opt(o)}`));
  if (r.alternative.length) lines.push(`- Alternative (choose one):`, ...r.alternative.map((o) => `  - ${opt(o)}`));
  if (r.duration) lines.push(/^duration/i.test(r.duration) ? `- ${r.duration}` : `- Duration: ${r.duration}`);
  for (const n of r.notes) lines.push(`- Guideline note: ${n}`);
  for (const c of r.comments ?? []) lines.push(`- Guideline comment (our summary): ${c}`);
  for (const f of r.flags) lines.push(`- Check: ${f}`);
  if (r.page) lines.push(`- Printed page ${r.page} of the guideline.`);
  if (r.verification !== "checked") lines.push(`- ${NOT_CHECKED_WARNING}`);
  return lines.join("\n");
}
