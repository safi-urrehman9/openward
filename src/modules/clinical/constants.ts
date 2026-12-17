import type { SourcedConstant } from "../../core/types.js";
import { constantsOf } from "../../core/registry.js";
import { IVT_KB } from "./ivt-kb.js";
import { ICP_KB } from "./icp-kb.js";
import { ECG_KB } from "./ecg-kb.js";
import { FLUIDS_KB } from "./fluids-kb.js";

/**
 * The knowledge base: every clinical number the calculators use, with its source and locator.
 * Bump DATA_VERSION on any change; the changelog lives in CHANGELOG.md.
 * Tests assert every citation id here exists, so a typo fails CI.
 */
export const DATA_VERSION = "2026.12.17-1";

const c = (value: number, unit: string, citation: string, locator: string, note?: string): SourcedConstant =>
  ({ value, unit, citation, locator, ...(note ? { note } : {}) });

export const K = {
  // --- CURB-65 (Lim 2003) ---
  curb65: {
    ureaThresholdMmol: c(7, "mmol/L", "lim-2003-curb65", "Methods: urea >7 mmol/l"),
    respRateThreshold: c(30, "/min", "lim-2003-curb65", "Methods: respiratory rate ≥30/min"),
    sbpThreshold: c(90, "mmHg", "lim-2003-curb65", "Methods: systolic <90 mmHg"),
    dbpThreshold: c(60, "mmHg", "lim-2003-curb65", "Methods: diastolic ≤60 mmHg"),
    ageThreshold: c(65, "years", "lim-2003-curb65", "Methods: age ≥65"),
    /** 30-day mortality (%) by score, as printed in the abstract. Score 2 (3%) is below score 1 (3.2%); unverified against full text. */
    mortalityPct: [0.7, 3.2, 3.0, 17, 41.5, 57] as const,
  },
  units: {
    ureaMgdlPerMmol: c(6.006, "mg/dL per mmol/L", "si-units-urea", "urea molar mass 60.06 g/mol"),
    bunMmolPerMgdl: c(0.357, "mmol/L per mg/dL", "si-units-urea", "urea nitrogen 28.01 g/mol"),
    creatUmolPerMgdl: c(88.4, "µmol/L per mg/dL", "si-units-urea", "creatinine molar mass 113.12 g/mol"),
    calciumMgdlPerMmol: c(4.008, "mg/dL per mmol/L", "si-units-urea", "calcium molar mass 40.078 g/mol"),
    glucoseMgdlPerMmol: c(18.016, "mg/dL per mmol/L", "si-units-urea", "glucose molar mass 180.16 g/mol"),
  },
  // --- Alteplase, acute ischaemic stroke (US label) ---
  alteplase: {
    mgPerKg: c(0.9, "mg/kg", "activase-label-2022", "Section 2.1"),
    maxTotalMg: c(90, "mg", "activase-label-2022", "Section 2.1: not to exceed 90 mg total dose"),
    bolusFraction: c(0.1, "fraction", "activase-label-2022", "Section 2.1: 10% as IV bolus over 1 minute"),
    bolusMinutes: c(1, "min", "activase-label-2022", "Section 2.1"),
    infusionMinutes: c(60, "min", "activase-label-2022", "Section 2.1: remainder over 60 minutes"),
  },
  // --- Tenecteplase, acute ischaemic stroke (US label, Revised 02/2025) ---
  // v0.1 used a Minnesota DoH card with 4 kg bands (82 kg -> 21 mg). The label uses five 10 kg bands
  // (82 kg -> 22.5 mg). The label is the primary source, so it is the only table used now.
  tenecteplase: {
    mgPerKg: c(0.25, "mg/kg", "tnkase-label-2025", "Section 2.1: 0.25 mg/kg"),
    maxMg: c(25, "mg", "tnkase-label-2025", "Section 2.1: maximum recommended dose is 25 mg (5 mL)"),
    concentrationMgPerMl: c(5, "mg/mL", "tnkase-label-2025", "Table 1: 25 mg = 5 mL"),
    bolusSeconds: c(5, "s", "tnkase-label-2025", "Section 2.1: single IV bolus over 5 seconds"),
    /** Table 1, row by row: weight from (inclusive) to (exclusive) -> dose. */
    bands: [
      { fromKg: 0, toKg: 60, mg: c(15, "mg", "tnkase-label-2025", "Table 1: less than 60 kg -> 15 mg (3 mL)") },
      { fromKg: 60, toKg: 70, mg: c(17.5, "mg", "tnkase-label-2025", "Table 1: 60 to less than 70 kg -> 17.5 mg (3.5 mL)") },
      { fromKg: 70, toKg: 80, mg: c(20, "mg", "tnkase-label-2025", "Table 1: 70 to less than 80 kg -> 20 mg (4 mL)") },
      { fromKg: 80, toKg: 90, mg: c(22.5, "mg", "tnkase-label-2025", "Table 1: 80 to less than 90 kg -> 22.5 mg (4.5 mL)") },
      { fromKg: 90, toKg: Infinity, mg: c(25, "mg", "tnkase-label-2025", "Table 1: 90 kg or more -> 25 mg (5 mL)") },
    ],
  },
  // --- Renal ---
  cockcroftGault: {
    femaleFactor: c(0.85, "×", "cockcroft-gault-1976", "Abstract: 15% less in females"),
    constant: c(72, "", "cockcroft-gault-1976", "Equation denominator 72 × Scr (mg/dL)"),
  },
  ckdEpi2021: {
    multiplier: c(142, "", "ckd-epi-2021", "Equation"),
    kappaFemale: c(0.7, "mg/dL", "ckd-epi-2021", "κ female"),
    kappaMale: c(0.9, "mg/dL", "ckd-epi-2021", "κ male"),
    alphaFemale: c(-0.241, "", "ckd-epi-2021", "α female"),
    alphaMale: c(-0.302, "", "ckd-epi-2021", "α male"),
    maxExponent: c(-1.2, "", "ckd-epi-2021", "max(Scr/κ,1)^-1.200"),
    ageBase: c(0.9938, "", "ckd-epi-2021", "0.9938^Age"),
    femaleFactor: c(1.012, "×", "ckd-epi-2021", "× 1.012 if female"),
    /** KDIGO GFR category lower bounds, mL/min/1.73m². */
    categories: [["G1", 90], ["G2", 60], ["G3a", 45], ["G3b", 30], ["G4", 15], ["G5", 0]] as const,
  },
  // --- QTc ---
  qtc: {
    framinghamCoef: c(0.154, "s", "sagie-1992-framingham", "QTc = QT + 0.154 (1 − RR)"),
  },
  // --- Acid-base ---
  acidBase: {
    hhPka: c(6.1, "", "merck-henderson-hasselbalch", "pH = 6.1 + log(HCO3 / (0.03 × PaCO2))"),
    hhCo2Solubility: c(0.03, "mmol/L per mmHg", "merck-henderson-hasselbalch", "pH = 6.1 + log(HCO3 / (0.03 × PaCO2)), PaCO2 in mmHg"),
    winterSlope: c(1.5, "", "ucsf-acid-base", "Expected pCO2 = 1.5 × HCO3 + 8 ± 2"),
    winterIntercept: c(8, "mmHg", "ucsf-acid-base", "Winter's formula"),
    winterTolerance: c(2, "mmHg", "ucsf-acid-base", "Winter's formula: 1.5 × HCO3 + 8 ± 2"),
    metAlkSlope: c(0.7, "", "ucsf-acid-base", "Expected pCO2 = 0.7 (HCO3 − 24) + 40 ± 2"),
    respAcidAcute: c(0.1, "mmol/L per mmHg", "ucsf-acid-base", "Acute: HCO3 +0.1 per mmHg pCO2"),
    respAcidChronic: c(0.35, "mmol/L per mmHg", "ucsf-acid-base", "Chronic: HCO3 +0.35 per mmHg pCO2"),
    respAlkAcute: c(0.22, "mmol/L per mmHg", "ucsf-acid-base", "Acute: HCO3 −0.22 per mmHg pCO2"),
    respAlkChronic: c(0.4, "mmol/L per mmHg", "ucsf-acid-base", "Chronic: HCO3 −0.4 per mmHg pCO2"),
    acidemiaPh: c(7.38, "", "ucsf-acid-base", "Acidemia: pH < 7.38"),
    alkalemiaPh: c(7.42, "", "ucsf-acid-base", "Alkalemia: pH > 7.42"),
    respAcidPco2: c(42, "mmHg", "ucsf-acid-base", "Step 1: respiratory acidosis pCO2 > 42"),
    respAlkPco2: c(38, "mmHg", "ucsf-acid-base", "Step 1: respiratory alkalosis pCO2 < 38"),
    metAcidHco3: c(22, "mmol/L", "ucsf-acid-base", "Step 1: metabolic acidosis HCO3 < 22"),
    metAlkHco3: c(26, "mmol/L", "ucsf-acid-base", "Step 1: metabolic alkalosis HCO3 > 26"),
    normalHco3: c(24, "mmol/L", "ucsf-acid-base", "Reference HCO3 24"),
    normalPco2: c(40, "mmHg", "ucsf-acid-base", "Reference pCO2 40"),
    normalAnionGap: c(12, "mmol/L", "ucsf-acid-base", "Normal AG 8-12 at albumin 4 g/dL; upper limit used"),
    albuminAgFactor: c(2.5, "mmol/L per g/dL", "ucsf-acid-base", "AG scales ~2.5 × albumin"),
    deltaRatioLow: c(1, "", "rastegar-2007-delta", "<1: concurrent normal-AG acidosis"),
    deltaRatioHigh: c(2, "", "rastegar-2007-delta", ">2: concurrent metabolic alkalosis"),
    // MSD's cut-offs, shown beside UCSF's when a value falls between the two (second-source check).
    msdAcidemiaPh: c(7.35, "", "msd-acid-base-page", "Acidemia is serum pH < 7.35"),
    msdAlkalemiaPh: c(7.45, "", "msd-acid-base-page", "Alkalemia is serum pH > 7.45"),
    msdMetAcidHco3: c(24, "mmol/L", "msd-acid-base-page", "Metabolic acidosis: serum HCO3 < 24 mEq/L"),
    msdMetAlkHco3: c(28, "mmol/L", "msd-acid-base-page", "Metabolic alkalosis: serum HCO3 > 28 mEq/L"),
    msdRespAcidPco2: c(40, "mmHg", "msd-acid-base-page", "Respiratory acidosis: Pco2 > 40 mm Hg"),
  },
  // --- Status epilepticus (AES 2016, Figure 1) ---
  statusEpilepticus: {
    midazolamImAdultMg: c(10, "mg", "aes-2016-cse", "Fig 1: IM midazolam 10 mg for >40 kg"),
    midazolamImChildMg: c(5, "mg", "aes-2016-cse", "Fig 1: 5 mg for 13-40 kg"),
    midazolamImChildMinKg: c(13, "kg", "aes-2016-cse", "Fig 1: 13-40 kg band"),
    midazolamImAdultMinKg: c(40, "kg", "aes-2016-cse", "Fig 1: >40 kg"),
    lorazepamMgPerKg: c(0.1, "mg/kg", "aes-2016-cse", "Fig 1: 0.1 mg/kg/dose"),
    lorazepamMaxMg: c(4, "mg", "aes-2016-cse", "Fig 1: max 4 mg/dose, may repeat once"),
    diazepamMgPerKgLow: c(0.15, "mg/kg", "aes-2016-cse", "Fig 1: 0.15-0.2 mg/kg/dose"),
    diazepamMgPerKgHigh: c(0.2, "mg/kg", "aes-2016-cse", "Fig 1: 0.15-0.2 mg/kg/dose"),
    diazepamMaxMg: c(10, "mg", "aes-2016-cse", "Fig 1: max 10 mg/dose, may repeat once"),
    phenobarbitalMgPerKg: c(15, "mg/kg", "aes-2016-cse", "Fig 1: IV phenobarbital 15 mg/kg/dose, single dose (first-line if no benzodiazepine; second-line if no other option)",
      "Fig 1 states no maximum dose for phenobarbital."),
    fosphenytoinMgPePerKg: c(20, "mg PE/kg", "aes-2016-cse", "Fig 1: 20 mg PE/kg"),
    fosphenytoinMaxMgPe: c(1500, "mg PE", "aes-2016-cse", "Fig 1: max 1500 mg PE/dose"),
    valproateMgPerKg: c(40, "mg/kg", "aes-2016-cse", "Fig 1: 40 mg/kg"),
    valproateMaxMg: c(3000, "mg", "aes-2016-cse", "Fig 1: max 3000 mg/dose"),
    levetiracetamMgPerKg: c(60, "mg/kg", "aes-2016-cse", "Fig 1: 60 mg/kg"),
    levetiracetamMaxMg: c(4500, "mg", "aes-2016-cse", "Fig 1: max 4500 mg/dose"),
    phenytoinMgPerKg: c(20, "mg/kg", "msf-phenytoin-inj", "Loading dose: 20 mg/kg (max 2 g)",
      "AES 2016 lists phenytoin as an acceptable alternative to fosphenytoin without a dose; MSF gives the dose and cap."),
    phenytoinMaxMg: c(2000, "mg", "msf-phenytoin-inj", "max 2 g"),
    phenytoinMaxRateMgMin: c(50, "mg/min", "msf-phenytoin-inj", "Adults and children >25 kg: max 50 mg/min"),
    phenytoinMaxRateElderlyMgMin: c(25, "mg/min", "msf-phenytoin-inj", "≥65 years or cardiac disorders: max 25 mg/min"),
    phenytoinChildRateMgKgMin: c(1, "mg/kg/min", "msf-phenytoin-inj", "Children ≤25 kg: max 1 mg/kg/min"),
    phenytoinChildRateMaxKg: c(25, "kg", "msf-phenytoin-inj", "≤25 kg band"),
  },
  // --- Snake bite (GoI STG 2017) ---
  snakebite: {
    neuroInitialVials: c(10, "vials", "goi-stg-snakebite-2017", "Neurotoxic: 10 vials stat over 30 min"),
    neuroRepeatVials: c(10, "vials", "goi-stg-snakebite-2017", "Repeat 10 vials after 1 h if no improvement"),
    neuroMaxVials: c(20, "vials", "goi-stg-snakebite-2017", "Maximum 20 vials for neurotoxic envenoming"),
    vascHighInitialVials: c(10, "vials", "goi-stg-snakebite-2017", "High-dose bolus: 10 vials over 30 min"),
    vascHighRepeatVials: c(6, "vials", "goi-stg-snakebite-2017", "then 6 vials 6-hourly"),
    vascLowRussellInitialVials: c(10, "vials", "goi-stg-snakebite-2017", "Low-dose infusion: Russell's viper 10 vials"),
    vascLowSawScaledInitialVials: c(6, "vials", "goi-stg-snakebite-2017", "Low-dose infusion: saw-scaled viper 6 vials"),
    vascLowRepeatVials: c(2, "vials", "goi-stg-snakebite-2017", "then 2 vials 6-hourly as infusion"),
    vascReconsiderVials: c(30, "vials", "goi-stg-snakebite-2017", "Reconsider ASV after 30 vials"),
    wbctEarlyIntervalHours: c(1, "h", "goi-stg-snakebite-2017", "Assessment: 20WBCT every hour for first 3 hours"),
    wbctEarlyHours: c(3, "h", "goi-stg-snakebite-2017", "Assessment: every hour for first 3 hours"),
    repeatIntervalHours: c(6, "h", "goi-stg-snakebite-2017", "Assessment: then every 6 hours for remaining 24 hours"),
    vascLowMaxDays: c(3, "days", "goi-stg-snakebite-2017", "Low-dose infusion: till clotting time normalizes or for 3 days whichever is earlier"),
    calciumGluconateAdultMl: c(10, "mL", "goi-stg-snakebite-2017", "Confirmed krait bite: Inj. calcium gluconate 10 ml IV"),
    calciumGluconateChildMlPerKgLow: c(1, "mL/kg", "goi-stg-snakebite-2017", "In children 1-2 ml/kg (1:1 dilution) slowly over 5-10 min every 6 hourly"),
    calciumGluconateChildMlPerKgHigh: c(2, "mL/kg", "goi-stg-snakebite-2017", "In children 1-2 ml/kg (1:1 dilution)"),
    calciumGluconateIntervalHours: c(6, "h", "goi-stg-snakebite-2017", "every 6 hourly"),
    dilutionMlPerKgLow: c(5, "mL/kg", "goi-stg-snakebite-2017", "Dilute in 5-10 mL/kg normal saline"),
    dilutionMlPerKgHigh: c(10, "mL/kg", "goi-stg-snakebite-2017", "Dilute in 5-10 mL/kg normal saline"),
    atropineAdultMg: c(0.6, "mg", "goi-stg-snakebite-2017", "AN trial: atropine 0.6 mg IV"),
    neostigmineAdultMg: c(1.5, "mg", "goi-stg-snakebite-2017", "AN trial: neostigmine 1.5 mg IV"),
    neostigmineAdultFollowMg: c(0.5, "mg", "goi-stg-snakebite-2017", "then 0.5 mg with atropine every 30 min × 5"),
    atropineChildMgPerKg: c(0.05, "mg/kg", "goi-stg-snakebite-2017", "Children: atropine 0.05 mg/kg"),
    neostigmineChildMgPerKg: c(0.04, "mg/kg", "goi-stg-snakebite-2017", "Children: neostigmine 0.04 mg/kg"),
    neostigmineChildFollowMgPerKg: c(0.01, "mg/kg", "goi-stg-snakebite-2017", "then 0.01 mg/kg every 30 min × 5"),
    adrenalineAdultMg: c(0.5, "mg", "goi-stg-snakebite-2017", "Anaphylaxis: 0.5 mg IM (1:1000)"),
    adrenalineChildMgPerKg: c(0.01, "mg/kg", "goi-stg-snakebite-2017", "Children: 0.01 mg/kg IM"),
  },
  // --- MELD-Na, OPTN policy 9.1.D as in force from January 2016 (policy notice 21 Dec 2017) ---
  meldNa: {
    coefCreatinine: c(0.957, "", "optn-2017-meldna", "Policy 9.1.D MELD formula"),
    coefBilirubin: c(0.378, "", "optn-2017-meldna", "Policy 9.1.D MELD formula (printed '0. 378')"),
    coefInr: c(1.12, "", "optn-2017-meldna", "Policy 9.1.D MELD formula (printed 1.120)"),
    constant: c(0.643, "", "optn-2017-meldna", "Policy 9.1.D MELD formula"),
    labFloor: c(1, "", "optn-2017-meldna", "Laboratory values less than 1.0 will be set to 1.0"),
    creatinineCap: c(4, "mg/dL", "optn-2017-meldna", "candidates will receive a creatinine value of 4.0 mg/dL"),
    sodiumThreshold: c(11, "", "optn-2017-meldna", "initial MELD score greater than 11"),
    coefSodium: c(1.32, "", "optn-2017-meldna", "MELD = MELD(i) + 1.32*(137-Na) – [0.033*MELD(i)*(137-Na)]"),
    coefInteraction: c(0.033, "", "optn-2017-meldna", "MELD = MELD(i) + 1.32*(137-Na) – [0.033*MELD(i)*(137-Na)]"),
    sodiumHigh: c(137, "mmol/L", "optn-2017-meldna", "values greater than 137 mmol/L will be set to 137"),
    sodiumLow: c(125, "mmol/L", "optn-2017-meldna", "Sodium values less than 125 mmol/L will be set to 125"),
    max: c(40, "", "optn-2017-meldna", "The maximum MELD score is 40."),
  },
  // --- MELD 3.0, OPTN policy effective 13 July 2023 ---
  meld3: {
    female: c(1.33, "", "optn-2022-meld3", "1.33 (if female)"),
    bilirubin: c(4.56, "", "optn-2022-meld3", "[4.56 x loge(bilirubin)]"),
    sodium: c(0.82, "", "optn-2022-meld3", "[0.82 x (137-sodium)]"),
    sodiumBilirubin: c(0.24, "", "optn-2022-meld3", "[0.24 x (137-sodium) x loge(bilirubin)]"),
    inr: c(9.09, "", "optn-2022-meld3", "[9.09 x loge(INR)]"),
    creatinine: c(11.14, "", "optn-2022-meld3", "[11.14 x loge(creatinine)]"),
    albumin: c(1.85, "", "optn-2022-meld3", "[1.85 x (3.5-albumin)]"),
    albuminCreatinine: c(1.83, "", "optn-2022-meld3", "[1.83 x (3.5 – albumin) x loge(creatinine)]"),
    constantAdult: c(6, "", "optn-2022-meld3", "+ 6 (age 18 and over)"),
    constantAdolescent: c(7.33, "", "optn-2022-meld3", "+ 7.33 (age 12 to 17, no sex term)"),
    sodiumRef: c(137, "mmol/L", "optn-2022-meld3", "(137-sodium); values greater than 137 set to 137"),
    sodiumLow: c(125, "mmol/L", "optn-2022-meld3", "less than 125 mmol/L will be set to 125"),
    albuminHigh: c(3.5, "g/dL", "optn-2022-meld3", "greater than 3.5 g/dL will be set to 3.5"),
    albuminLow: c(1.5, "g/dL", "optn-2022-meld3", "less than 1.5 g/dL will be set to 1.5"),
    labFloor: c(1, "", "optn-2022-meld3", "bilirubin, INR, creatinine less than 1.0 set to 1.0"),
    creatinineCap: c(3, "mg/dL", "optn-2022-meld3", "creatinine set to 3.0 if above 3.0 or on dialysis"),
    min: c(6, "", "optn-2022-meld3", "The minimum MELD score is 6."),
    max: c(40, "", "optn-2022-meld3", "The maximum MELD score is 40."),
  },
  // --- Corrected sodium in hyperglycaemia ---
  correctedNa: {
    katzFactor: c(1.6, "mmol/L per 100 mg/dL", "hillier-1999-na", "commonly used correction factor of a 1.6 meq/L decrease"),
    hillierFactor: c(2.4, "mmol/L per 100 mg/dL", "hillier-1999-na", "a correction factor of a 2.4 meq/L decrease ... is a better overall estimate"),
    glucoseBase: c(100, "mg/dL", "hillier-1999-na", "per 100 mg/dL increase in plasma glucose concentration"),
    highGlucose: c(400, "mg/dL", "hillier-1999-na", "if the glucose concentration was >400 mg/dL, a correction factor of 4.0 was better"),
  },
  // --- Albumin-adjusted calcium ---
  correctedCa: {
    reference: c(4, "g/dL", "payne-1973-ca", "Adjusted calcium = calcium - albumin + 4.0"),
    lowAlbumin: c(3, "g/dL", "smith-2018-ca", "albumin concentrations <3.0g/dL"),
  },
  // --- Calculated osmolality and osmolal gap ---
  osmolality: {
    sodiumFactor: c(2, "×", "smithline-1976-gaps", "2 × Na"),
    gapThreshold: c(10, "mOsm/kg", "lynd-2008-osmgap", "an osmole gap threshold of 10"),
  },
  // --- Alveolar gas equation ---
  alveolarGas: {
    waterVapour: c(47, "mmHg", "msd-alveolar-gas", "PH2O ... usually 47 mm Hg"),
    respiratoryQuotient: c(0.8, "", "msd-alveolar-gas", "R ... assumed to be 0.8"),
    seaLevel: c(760, "mmHg", "msd-alveolar-gas", "Patm ... 760 mm Hg at sea level"),
    normalGradient: c(20, "mmHg", "msd-alveolar-gas", "(A-a)DO2 is typically < 20 but increases with age"),
  },
  berlin: {
    mild: c(300, "mmHg", "ards-berlin-2012", "mild (200 mm Hg < PaO2/FIO2 ≤ 300 mm Hg)"),
    moderate: c(200, "mmHg", "ards-berlin-2012", "moderate (100 mm Hg < PaO2/FIO2 ≤ 200 mm Hg)"),
    severe: c(100, "mmHg", "ards-berlin-2012", "severe (PaO2/FIO2 ≤ 100 mm Hg)"),
  },
  // --- BMI ---
  bmi: {
    whoUnder: c(18.5, "kg/m²", "who-europe-bmi", "Below 18.5 | Underweight"),
    whoPre: c(25, "kg/m²", "who-europe-bmi", "25.0–29.9 | Pre-obesity"),
    whoI: c(30, "kg/m²", "who-europe-bmi", "30.0–34.9 | Obesity class I"),
    whoII: c(35, "kg/m²", "who-europe-bmi", "35.0–39.9 | Obesity class II"),
    whoIII: c(40, "kg/m²", "who-europe-bmi", "Above 40 | Obesity class III"),
    indiaUnder: c(18, "kg/m²", "misra-2009-indian-obesity", "Normal BMI 18.0-22.9"),
    indiaOver: c(23, "kg/m²", "misra-2009-indian-obesity", "Overweight 23.0-24.9"),
    indiaObese: c(25, "kg/m²", "misra-2009-indian-obesity", "Obesity ≥25"),
    waistMen: c(90, "cm", "misra-2009-indian-obesity", "Abdominal obesity: waist ≥90 cm men"),
    waistWomen: c(80, "cm", "misra-2009-indian-obesity", "Abdominal obesity: waist ≥80 cm women"),
  },
  // --- Body surface area ---
  bsa: {
    mostellerDivisor: c(3600, "", "mosteller-1987-bsa", "BSA (m²) = √(height cm × weight kg / 3600)"),
    duboisConstant: c(0.007184, "", "dubois-1916-bsa", "BSA = 0.007184 × W^0.425 × H^0.725"),
    duboisWeightExp: c(0.425, "", "dubois-1916-bsa", "W^0.425"),
    duboisHeightExp: c(0.725, "", "dubois-1916-bsa", "H^0.725"),
  },
  // --- Mean QRS axis in the frontal plane ---
  qrsAxis: {
    leftLimit: c(-30, "°", "surawicz-2009-ecg", "Normal axis −30° to +90° in adults"),
    rightLimit: c(90, "°", "surawicz-2009-ecg", "Normal axis −30° to +90° in adults"),
    marked: c(45, "°", "surawicz-2009-ecg", "Moderate left axis deviation −30° to −45°; marked −45° to −90°"),
    moderateRight: c(120, "°", "surawicz-2009-ecg", "Moderate right axis deviation +90° to +120°; marked +120° to +180°"),
  },
  // --- Fluids and electrolytes (Parity 2) ---
  fluids: FLUIDS_KB,
  ivt: IVT_KB,
  icp: ICP_KB,
  ecg: ECG_KB,
} as const;

/** Flatten every SourcedConstant for audits and tests. */
export function allConstants(): Array<{ path: string; constant: SourcedConstant }> {
  return constantsOf(K);
}
