/**
 * Source pins: every clinical number, typed in again by hand from the primary source's own text,
 * independently of src/core/constants.ts. A test fails if the knowledge base and its pin disagree,
 * if a constant has no pin, or if a pin's quote does not contain the number it pins.
 *
 * Why: a check against a tool's own citation cannot catch a wrong citation (v0.1 cited a state
 * chart for tenecteplase and passed its own tests). Pins name the primary source and quote it.
 *
 * `check`:
 *  - "read": the quote was read in the source on `on` (the quote must contain the pinned number).
 *  - "derived": the value is arithmetic on a quoted figure (e.g. 10% → 0.1); `quote` gives the figure.
 *  - "secondary": read in a reproduction of the source, not the source itself (e.g. a figure that is
 *    only an image). Listed in docs/review-workflow.md as needing a clinician to read the original.
 *  - "unread": the primary text was not available; value is from the citation's abstract or a
 *    textbook statement. Also listed for clinician review.
 */
export type PinCheck = "read" | "derived" | "secondary" | "unread";
export interface Pin { path: string; value: number; citation: string; quote: string; check: PinCheck; on: string }

const D = "2026-12-13";
const P = (citation: string, check: PinCheck) => (path: string, value: number, quote: string): Pin => ({ path, value, citation, quote, check, on: D });

const lim = P("lim-2003-curb65", "read");
const p1 = P("kligfield-2007-ecg-i", "read");
const p1u = P("kligfield-2007-ecg-i", "unread");
const p4 = P("rautaharju-2009-ecg-iv", "read");
const brady = P("kusumoto-2018-bradycardia", "read");
const svt = P("page-2015-svt", "read");
const va = P("al-khatib-2017-va", "read");
const sur = P("surawicz-2009-ecg", "read");
const units = P("si-units-urea", "derived");
const tpa = P("activase-label-2022", "read");
const tpaD = P("activase-label-2022", "derived");
const tnk = P("tnkase-label-2025", "read");
const cg = P("cockcroft-gault-1976", "unread");
const cgD = P("cockcroft-gault-1976", "unread");
const ckd = P("ckd-epi-2021", "read");
const fram = P("sagie-1992-framingham", "unread");
const hh = P("merck-henderson-hasselbalch", "read");
const ucsf = P("ucsf-acid-base", "read");
const rast = P("rastegar-2007-delta", "unread");
const aes = P("aes-2016-cse", "secondary");
const msf = P("msf-phenytoin-inj", "read");
const stg = P("goi-stg-snakebite-2017", "read");
const optnNa = P("optn-2017-meldna", "read");
const optn3 = P("optn-2022-meld3", "read");
const hil = P("hillier-1999-na", "read");
const sg = P("smithline-1976-gaps", "unread");
const msd = P("msd-alveolar-gas", "read");
const ber = P("ards-berlin-2012", "read");
const whoE = P("who-europe-bmi", "read");
const mis = P("misra-2009-indian-obesity", "secondary");

const ng29 = P("nice-ng29-iv-fluids-children", "read");
const cg174 = P("nice-cg174-iv-fluids-adults", "read");
const msfB = P("msf-cg-burns", "read");
const aba = P("cartotto-2023-aba-burn-resus", "read");
const mna = P("msd-hyponatremia-calc", "read");
const mnaD = P("msd-hyponatremia-calc", "derived");
const spas = P("spasovski-2014-hyponatraemia", "read");
const mhn = P("msd-hyponatremia-page", "read");
const msdab = P("msd-acid-base-page", "read");
const mwd = P("msd-water-deficit-calc", "read");
const mhr = P("msd-hypernatremia-page", "read");
const kcl = P("pfizer-kcl-concentrate", "read");
const aha26 = P("aha-2026-ais-top-things", "read");
const mnt = P("mannitol-20-label", "read");
const mntD = P("mannitol-20-label", "derived");
const ncs = P("cook-2020-ncs-cerebral-edema", "read");

export const PINS: Pin[] = [
  // Lim WS et al. Thorax 2003 (abstract, PMID 12728155)
  lim("curb65.ureaThresholdMmol", 7, "Urea >7 mmol/l"),
  lim("curb65.respRateThreshold", 30, "Respiratory rate ⩾30/min"),
  lim("curb65.sbpThreshold", 90, "low systolic(<90 mm Hg) or diastolic (⩽60 mm Hg) Blood pressure"),
  lim("curb65.dbpThreshold", 60, "low systolic(<90 mm Hg) or diastolic (⩽60 mm Hg) Blood pressure"),
  lim("curb65.ageThreshold", 65, "age ⩾65 years"),

  // Molar masses (IUPAC atomic weights)
  units("units.ureaMgdlPerMmol", 6.006, "urea CH4N2O 60.06 g/mol: 1 mmol/L = 6.006 mg/dL"),
  units("units.bunMmolPerMgdl", 0.357, "urea nitrogen 2 × 14.007 = 28.01 g/mol: 1 mg/dL = 0.357 mmol/L"),
  units("units.creatUmolPerMgdl", 88.4, "creatinine 113.12 g/mol: 1 mg/dL = 88.4 µmol/L"),
  units("units.calciumMgdlPerMmol", 4.008, "calcium 40.078 g/mol: 1 mmol/L = 4.008 mg/dL"),
  units("units.glucoseMgdlPerMmol", 18.016, "glucose C6H12O6 180.16 g/mol: 1 mmol/L = 18.016 mg/dL"),

  // Activase PI, Revised 09/2022, section 2.1
  tpa("alteplase.mgPerKg", 0.9, "The recommended dose is 0.9 mg/kg (not to exceed 90 mg total dose)"),
  tpa("alteplase.maxTotalMg", 90, "The recommended dose is 0.9 mg/kg (not to exceed 90 mg total dose)"),
  tpaD("alteplase.bolusFraction", 0.1, "with 10% of the total dose administered as an initial intravenous bolus"),
  tpa("alteplase.bolusMinutes", 1, "initial intravenous bolus over 1 minute"),
  tpa("alteplase.infusionMinutes", 60, "the remainder infused over 60 minutes"),

  // TNKase PI, Revised 02/2025, section 2.1 and Table 1
  tnk("tenecteplase.mgPerKg", 0.25, "0.25 mg/kg"),
  tnk("tenecteplase.maxMg", 25, "The maximum recommended dose is 25 mg (5 mL)"),
  tnk("tenecteplase.concentrationMgPerMl", 5, "Table 1: 90 or more | 25 | 5 (25 mg in 5 mL = 5 mg/mL)"),
  tnk("tenecteplase.bolusSeconds", 5, "administered as a single bolus over 5 seconds"),
  tnk("tenecteplase.bands[0].mg", 15, "Table 1: Less than 60 | 15 | 3"),
  tnk("tenecteplase.bands[1].mg", 17.5, "Table 1: 60 to less than 70 | 17.5 | 3.5"),
  tnk("tenecteplase.bands[2].mg", 20, "Table 1: 70 to less than 80 | 20 | 4"),
  tnk("tenecteplase.bands[3].mg", 22.5, "Table 1: 80 to less than 90 | 22.5 | 4.5"),
  tnk("tenecteplase.bands[4].mg", 25, "Table 1: 90 or more | 25 | 5"),

  // Cockcroft & Gault 1976
  cgD("cockcroftGault.femaleFactor", 0.85, "values in females 15% less than in males"),
  cg("cockcroftGault.constant", 72, "Ccr = (140 − age) × weight / (72 × Scr)"),

  // CKD-EPI 2021 as published by the NKF
  ckd("ckdEpi2021.multiplier", 142, "eGFRcr = 142 x min(Scr/κ, 1)α x max(Scr/κ, 1)-1.200 x 0.9938Age x 1.012 [if female]"),
  ckd("ckdEpi2021.kappaFemale", 0.7, "κ = 0.7 (females) or 0.9 (males)"),
  ckd("ckdEpi2021.kappaMale", 0.9, "κ = 0.7 (females) or 0.9 (males)"),
  ckd("ckdEpi2021.alphaFemale", -0.241, "α = -0.241 (female) or -0.302 (male)"),
  ckd("ckdEpi2021.alphaMale", -0.302, "α = -0.241 (female) or -0.302 (male)"),
  ckd("ckdEpi2021.maxExponent", -1.2, "max(Scr/κ, 1)-1.2"),
  ckd("ckdEpi2021.ageBase", 0.9938, "0.9938Age"),
  ckd("ckdEpi2021.femaleFactor", 1.012, "1.012 [if female]"),

  // Sagie 1992 (abstract): QTc = QT + 0.154 (1 − RR)
  fram("qtc.framinghamCoef", 0.154, "QTc = QT + 0.154 (1 − RR)"),

  // Henderson-Hasselbalch as given by the Merck Manual calculator
  hh("acidBase.hhPka", 6.1, "pH = 6.1 + log(HCO3 / (0.03 × PaCO2))"),
  hh("acidBase.hhCo2Solubility", 0.03, "pH = 6.1 + log(HCO3 / (0.03 × PaCO2))"),

  // UCSF Hospital Handbook, Algorithm for Acid-Base Disorders
  ucsf("acidBase.winterSlope", 1.5, "Expected pCO2 = [(1.5 x serum HCO3) + 8] ± 2"),
  ucsf("acidBase.winterIntercept", 8, "Expected pCO2 = [(1.5 x serum HCO3) + 8] ± 2"),
  ucsf("acidBase.winterTolerance", 2, "Expected pCO2 = [(1.5 x serum HCO3) + 8] ± 2"),
  ucsf("acidBase.metAlkSlope", 0.7, "Expected pCO2 = 0.7([HCO3] - 24) + 40 ± 2"),
  ucsf("acidBase.respAcidAcute", 0.1, "Acute: HCO3 increases 0.1 mmol/L for each mmHg increase in pCO2"),
  ucsf("acidBase.respAcidChronic", 0.35, "Chronic: HCO3 increases 0.35 mmol/L for each mmHg increase in pCO2"),
  ucsf("acidBase.respAlkAcute", 0.22, "Acute: HCO3 falls 0.22 mmol/L for each mmHg decrease in pCO2"),
  ucsf("acidBase.respAlkChronic", 0.4, "Chronic: HCO3 falls 0.4 mmol/L for each mmHg decrease in pCO2"),
  ucsf("acidBase.acidemiaPh", 7.38, "Acidemia: pH < 7.38"),
  ucsf("acidBase.alkalemiaPh", 7.42, "Alkalemia: pH > 7.42"),
  ucsf("acidBase.respAcidPco2", 42, "Respiratory acidosis: pCO2 > 42"),
  ucsf("acidBase.respAlkPco2", 38, "Respiratory alkalosis: pCO2 < 38"),
  ucsf("acidBase.metAcidHco3", 22, "Metabolic acidosis: HCO3 < 22"),
  ucsf("acidBase.metAlkHco3", 26, "Metabolic alkalosis: HCO3 > 26"),
  ucsf("acidBase.normalHco3", 24, "Normal: pH 7.40, pCO2 40, HCO3 24, AG 12"),
  ucsf("acidBase.normalPco2", 40, "Normal: pH 7.40, pCO2 40, HCO3 24, AG 12"),
  ucsf("acidBase.normalAnionGap", 12, "Normal AG 8-12 mEq/L at albumin 4g/dl; Corrected HCO3 = HCO3 + (AG - 12)"),
  ucsf("acidBase.albuminAgFactor", 2.5, "Expected AG: 2.5 x albumin (g/dl) +/- 2"),

  // Rastegar 2007 (delta ratio); full text not read
  rast("acidBase.deltaRatioLow", 1, "ΔAG/ΔHCO3 < 1: concurrent normal anion gap acidosis"),
  rast("acidBase.deltaRatioHigh", 2, "ΔAG/ΔHCO3 > 2: concurrent metabolic alkalosis"),
  msdab("acidBase.msdAcidemiaPh", 7.35, "Acidemia is serum pH < 7.35."),
  msdab("acidBase.msdAlkalemiaPh", 7.45, "Alkalemia is serum pH > 7.45."),
  msdab("acidBase.msdMetAcidHco3", 24, "serum HCO3− < 24 mEq/L (< 24 mmol/L)"),
  msdab("acidBase.msdMetAlkHco3", 28, "serum HCO3− > 28 mEq/L (> 28 mmol/L)"),
  msdab("acidBase.msdRespAcidPco2", 40, "Pco2 > 40 mm Hg (hypercapnia)"),

  // AES 2016 Figure 1, read in the Stony Brook reproduction of the figure (the PMC figure is an image)
  aes("statusEpilepticus.midazolamImAdultMg", 10, "Intramuscular midazolam (10 mg for > 40 kg, 5 mg for 13-40 kg, single dose, Level A)"),
  aes("statusEpilepticus.midazolamImChildMg", 5, "Intramuscular midazolam (10 mg for > 40 kg, 5 mg for 13-40 kg, single dose, Level A)"),
  aes("statusEpilepticus.midazolamImChildMinKg", 13, "5 mg for 13-40 kg"),
  aes("statusEpilepticus.midazolamImAdultMinKg", 40, "10 mg for > 40 kg"),
  aes("statusEpilepticus.lorazepamMgPerKg", 0.1, "Intravenous lorazepam (0.1 mg/kg/dose, max: 4 mg/dose, may repeat dose once, Level A)"),
  aes("statusEpilepticus.lorazepamMaxMg", 4, "Intravenous lorazepam (0.1 mg/kg/dose, max: 4 mg/dose, may repeat dose once, Level A)"),
  aes("statusEpilepticus.diazepamMgPerKgLow", 0.15, "Intravenous diazepam (0.15-0.2 mg/kg/dose, max: 10 mg/dose, may repeat dose once, Level A)"),
  aes("statusEpilepticus.diazepamMgPerKgHigh", 0.2, "Intravenous diazepam (0.15-0.2 mg/kg/dose, max: 10 mg/dose, may repeat dose once, Level A)"),
  aes("statusEpilepticus.diazepamMaxMg", 10, "Intravenous diazepam (0.15-0.2 mg/kg/dose, max: 10 mg/dose, may repeat dose once, Level A)"),
  aes("statusEpilepticus.phenobarbitalMgPerKg", 15, "Intravenous phenobarbital (15 mg/kg/dose, single dose, Level A) [no maximum stated]"),
  aes("statusEpilepticus.fosphenytoinMgPePerKg", 20, "Intravenous fosphenytoin (20 mg PE/kg, max: 1500 mg PE/dose, single dose, Level U)"),
  aes("statusEpilepticus.fosphenytoinMaxMgPe", 1500, "Intravenous fosphenytoin (20 mg PE/kg, max: 1500 mg PE/dose, single dose, Level U)"),
  aes("statusEpilepticus.valproateMgPerKg", 40, "Intravenous valproic acid (40 mg/kg, max: 3000 mg/dose, single dose, Level B)"),
  aes("statusEpilepticus.valproateMaxMg", 3000, "Intravenous valproic acid (40 mg/kg, max: 3000 mg/dose, single dose, Level B)"),
  aes("statusEpilepticus.levetiracetamMgPerKg", 60, "Intravenous levetiracetam (60 mg/kg, max: 4500 mg/dose, single dose, Level U)"),
  aes("statusEpilepticus.levetiracetamMaxMg", 4500, "Intravenous levetiracetam (60 mg/kg, max: 4500 mg/dose, single dose, Level U)"),

  // MSF Essential Drugs, phenytoin injectable
  msf("statusEpilepticus.phenytoinMgPerKg", 20, "Child and adult: 20 mg/kg (max. 2 g) single dose"),
  P("msf-phenytoin-inj", "derived")("statusEpilepticus.phenytoinMaxMg", 2000, "20 mg/kg (max. 2 g) single dose"),
  msf("statusEpilepticus.phenytoinMaxRateMgMin", 50, "Adults and children over 25 kg: max. 50 mg/minute"),
  msf("statusEpilepticus.phenytoinMaxRateElderlyMgMin", 25, "Elderly (65 and over) and adults with cardiac disorders: max. 25 mg/minute"),
  msf("statusEpilepticus.phenytoinChildRateMgKgMin", 1, "Children from 1 month and up to 25 kg: max. 1 mg/kg/minute"),
  msf("statusEpilepticus.phenytoinChildRateMaxKg", 25, "Children from 1 month and up to 25 kg"),

  // Government of India STG, Management of Snake Bite, August 2017
  stg("snakebite.neuroInitialVials", 10, "ASV 10 vials stat as infusion over 30 minutes"),
  stg("snakebite.neuroRepeatVials", 10, "2nd dose of 10 vials after 1 hour if no improvement within 1st hour"),
  stg("snakebite.neuroMaxVials", 20, "Maximum dose is 20 vials of ASV for neurotoxically envenomed patients"),
  stg("snakebite.vascHighInitialVials", 10, "10 vials of polyvalent ASV stat over 30 minutes as infusion"),
  stg("snakebite.vascHighRepeatVials", 6, "6 vials 6 hourly as bolus therapy till clotting time normalizes"),
  stg("snakebite.vascLowRussellInitialVials", 10, "10 vials for Russel's viper or 6 vials for Saw scaled viper as stat as infusion over 30 minutes"),
  stg("snakebite.vascLowSawScaledInitialVials", 6, "10 vials for Russel's viper or 6 vials for Saw scaled viper as stat as infusion over 30 minutes"),
  stg("snakebite.vascLowRepeatVials", 2, "2 vials every 6 hours as infusion in 100 ml of normal saline"),
  stg("snakebite.vascReconsiderVials", 30, "If 30 vials of ASV have been administered reconsider whether continued administration of ASV is serving any purpose"),
  stg("snakebite.wbctEarlyIntervalHours", 1, "every hour for first 3 hours and every 6 hours for remaining 24 hours (20WBCT, 1 h)"),
  stg("snakebite.wbctEarlyHours", 3, "every hour for first 3 hours"),
  stg("snakebite.repeatIntervalHours", 6, "every 6 hours for remaining 24 hours"),
  stg("snakebite.vascLowMaxDays", 3, "till clotting time normalizes or for 3 days whichever is earlier"),
  stg("snakebite.calciumGluconateAdultMl", 10, "Give Inj. Calcium gluconate 10ml IV"),
  stg("snakebite.calciumGluconateChildMlPerKgLow", 1, "in children 1-2 ml/kg (1:1 dilution) slowly over 5-10 min every 6 hourly"),
  stg("snakebite.calciumGluconateChildMlPerKgHigh", 2, "in children 1-2 ml/kg (1:1 dilution) slowly over 5-10 min every 6 hourly"),
  stg("snakebite.calciumGluconateIntervalHours", 6, "every 6 hourly"),
  stg("snakebite.dilutionMlPerKgLow", 5, "liquid or reconstituted ASV is diluted in 5-10 ml/kg body weight of normal saline"),
  stg("snakebite.dilutionMlPerKgHigh", 10, "liquid or reconstituted ASV is diluted in 5-10 ml/kg body weight of normal saline"),
  stg("snakebite.atropineAdultMg", 0.6, "Atropine 0.6 mg followed by neostigmine (1.5mg) to be given IV stat"),
  stg("snakebite.neostigmineAdultMg", 1.5, "Atropine 0.6 mg followed by neostigmine (1.5mg) to be given IV stat"),
  stg("snakebite.neostigmineAdultFollowMg", 0.5, "repeat dose of neostigmine 0.5 mg with atropine every 30 minutes for 5 doses"),
  stg("snakebite.atropineChildMgPerKg", 0.05, "In children, Inj. Atropine 0.05 mg/kg followed by Inj. Neostigmine 0.04 mg/kg Intravenous"),
  stg("snakebite.neostigmineChildMgPerKg", 0.04, "In children, Inj. Atropine 0.05 mg/kg followed by Inj. Neostigmine 0.04 mg/kg Intravenous"),
  stg("snakebite.neostigmineChildFollowMgPerKg", 0.01, "repeat dose 0.01 mg/kg every 30 minutes for five doses"),
  stg("snakebite.adrenalineAdultMg", 0.5, "Epinephrine (adrenaline) (1 in 1,000 solution, 0.5 mg (i e 0.5 ml) in adults intramuscular"),
  stg("snakebite.adrenalineChildMgPerKg", 0.01, "In children 0.01 mg/kg body weight"),
  // OPTN policy notice 21 Dec 2017, Policy 9.1.D (hrsa.unos.org copy), read 2026-12-13.
  // The PDF prints "0. 378" with a stray space; retyped here as 0.378.
  optnNa("meldNa.coefCreatinine", 0.957, "0.957 x Loge(creatinine mg/dL) + 0.378 x Loge(bilirubin mg/dL) + 1.120 x Loge (INR) + 0.643"),
  optnNa("meldNa.coefBilirubin", 0.378, "0.957 x Loge(creatinine mg/dL) + 0.378 x Loge(bilirubin mg/dL) + 1.120 x Loge (INR) + 0.643"),
  optnNa("meldNa.coefInr", 1.12, "0.957 x Loge(creatinine mg/dL) + 0.378 x Loge(bilirubin mg/dL) + 1.120 x Loge (INR) + 0.643"),
  optnNa("meldNa.constant", 0.643, "0.957 x Loge(creatinine mg/dL) + 0.378 x Loge(bilirubin mg/dL) + 1.120 x Loge (INR) + 0.643"),
  optnNa("meldNa.labFloor", 1, "Laboratory values less than 1.0 will be set to 1.0"),
  optnNa("meldNa.creatinineCap", 4, "The following candidates will receive a creatinine value of 4.0 mg/dL"),
  optnNa("meldNa.sodiumThreshold", 11, "For candidates with an initial MELD score greater than 11, the MELD score is then re-calculated"),
  optnNa("meldNa.coefSodium", 1.32, "MELD = MELD(i) + 1.32*(137-Na) – [0.033*MELD(i)*(137-Na)]"),
  optnNa("meldNa.coefInteraction", 0.033, "MELD = MELD(i) + 1.32*(137-Na) – [0.033*MELD(i)*(137-Na)]"),
  optnNa("meldNa.sodiumHigh", 137, "Sodium values less than 125 mmol/L will be set to 125, and values greater than 137 mmol/L will be set to 137."),
  optnNa("meldNa.sodiumLow", 125, "Sodium values less than 125 mmol/L will be set to 125, and values greater than 137 mmol/L will be set to 137."),
  optnNa("meldNa.max", 40, "The maximum MELD score is 40."),
  // OPTN MELD 3.0 policy notice (board approved 27 June 2022), hrsa.unos.org copy, read 2026-12-13.
  optn3("meld3.female", 1.33, "MELD = 1.33 (if female) + [4.56 x loge(bilirubin)] + [0.82 x (137-sodium)] – [0.24 x (137-sodium) x loge(bilirubin)] + [9.09 x loge(INR)] + [11.14 x loge(creatinine)] + [1.85 x (3.5-albumin)] – [1.83 x (3.5 – albumin) x loge(creatinine)] + 6"),
  optn3("meld3.bilirubin", 4.56, "[4.56 x loge(bilirubin)]"),
  optn3("meld3.sodium", 0.82, "[0.82 x (137-sodium)]"),
  optn3("meld3.sodiumBilirubin", 0.24, "– [0.24 x (137-sodium) x loge(bilirubin)]"),
  optn3("meld3.inr", 9.09, "[9.09 x loge(INR)]"),
  optn3("meld3.creatinine", 11.14, "[11.14 x loge(creatinine)]"),
  optn3("meld3.albumin", 1.85, "[1.85 x (3.5-albumin)]"),
  optn3("meld3.albuminCreatinine", 1.83, "– [1.83 x (3.5 – albumin) x loge(creatinine)] + 6"),
  optn3("meld3.constantAdult", 6, "– [1.83 x (3.5 – albumin) x loge(creatinine)] + 6"),
  P("optn-2022-meld3", "unread")("meld3.constantAdolescent", 7.33, "policy read 2026-12-13, verbatim not kept: ages 12-17 use + 7.33 and no sex term"),
  optn3("meld3.sodiumRef", 137, "Sodium values less than 125 mmol/L will be set to 125 mmol/L, and values greater than 137 mmol/L will be set to 137 mmol/L."),
  optn3("meld3.sodiumLow", 125, "Sodium values less than 125 mmol/L will be set to 125 mmol/L, and values greater than 137 mmol/L will be set to 137 mmol/L."),
  optn3("meld3.albuminHigh", 3.5, "Albumin values less than 1.5 g/dL will be set to 1.5 g/dL, and values greater than 3.5 g/dL will be set to 3.5 g/dL."),
  optn3("meld3.albuminLow", 1.5, "Albumin values less than 1.5 g/dL will be set to 1.5 g/dL, and values greater than 3.5 g/dL will be set to 3.5 g/dL."),
  P("optn-2022-meld3", "unread")("meld3.labFloor", 1, "policy read 2026-12-13, verbatim not kept: bilirubin, INR and creatinine below 1.0 set to 1.0"),
  P("optn-2022-meld3", "unread")("meld3.creatinineCap", 3, "policy read 2026-12-13, verbatim not kept: creatinine set to 3.0 if above 3.0 or ≥2 dialysis treatments or 24 h CVVHD within 7 days"),
  optn3("meld3.min", 6, "The minimum MELD score is 6. The maximum MELD score is 40."),
  optn3("meld3.max", 40, "The minimum MELD score is 6. The maximum MELD score is 40."),
  // Hillier TA et al. Am J Med 1999 (abstract, PMID 10225241), read 2026-12-13.
  hil("correctedNa.katzFactor", 1.6, "commonly used correction factor of a 1.6 meq/L decrease in serum sodium concentration for every 100 mg/dL increase in plasma glucose concentration"),
  hil("correctedNa.hillierFactor", 2.4, "a correction factor of a 2.4 meq/L decrease in sodium concentration per 100 mg/dL increase in glucose concentration is a better overall estimate"),
  hil("correctedNa.glucoseBase", 100, "for every 100 mg/dL increase in plasma glucose concentration"),
  hil("correctedNa.highGlucose", 400, "Up to 400 mg/dL, the standard correction of 1.6 worked well, but if the glucose concentration was >400 mg/dL, a correction factor of 4.0 was better."),
  // Payne RB et al. BMJ 1973 (abstract, PMID 4758544); Smith 2018 Clin Chem (abstract, PMID 30352866).
  P("payne-1973-ca", "read")("correctedCa.reference", 4, "Adjusted calcium = calcium - albumin + 4.0, where calcium is in mg/100 ml and albumin in g/100 ml."),
  P("smith-2018-ca", "read")("correctedCa.lowAlbumin", 3, "Adj-Ca overestimates calcium for patients with renal impairment and albumin concentrations <3.0g/dL."),
  // Smithline & Gardner JAMA 1976: equation not in the abstract; the standard reproduction is used.
  sg("osmolality.sodiumFactor", 2, "Calculated osmolality = 2 Na + glucose/18 + BUN/2.8 (reproduction; not read in the original)"),
  P("lynd-2008-osmgap", "read")("osmolality.gapThreshold", 10, "an osmole gap threshold of 10 has a sensitivity and negative predictive value of 1 for identifying patients for whom hemodialysis is recommended"),
  // MSD Manual Professional, alveolar gas table (page text), read 2026-12-13.
  msd("alveolarGas.waterVapour", 47, "PH2O is the partial pressure of water vapor (eg, usually 47 mm Hg)"),
  msd("alveolarGas.respiratoryQuotient", 0.8, "R is the respiratory quotient, which is assumed to be 0.8 in a patient who is resting and eating a normal diet."),
  msd("alveolarGas.seaLevel", 760, "Patm is the ambient barometric pressure (eg, 760 mm Hg at sea level)"),
  msd("alveolarGas.normalGradient", 20, "(A-a)DO2 is typically < 20 but increases with age"),
  // ARDS Definition Task Force, JAMA 2012 (abstract, PMID 22797452).
  ber("berlin.mild", 300, "mild (200 mm Hg < PaO2/FIO2 ≤ 300 mm Hg)"),
  ber("berlin.moderate", 200, "moderate (100 mm Hg < PaO2/FIO2 ≤ 200 mm Hg)"),
  ber("berlin.severe", 100, "severe (PaO2/FIO2 ≤ 100 mm Hg)"),
  // WHO/Europe fact sheet "Nutrition for a healthy life", read 2026-12-13.
  whoE("bmi.whoUnder", 18.5, "Below 18.5 | Underweight"),
  whoE("bmi.whoPre", 25, "25.0–29.9 | Pre-obesity"),
  whoE("bmi.whoI", 30, "30.0–34.9 | Obesity class I"),
  whoE("bmi.whoII", 35, "35.0–39.9 | Obesity class II"),
  whoE("bmi.whoIII", 40, "Above 40 | Obesity class III"),
  // Misra A et al. JAPI 2009 consensus, as reproduced in Misra & Shrivastava, Nutrients 2013 Table 1.
  mis("bmi.indiaUnder", 18, "Normal BMI: 18.0–22.9 kg/m2"),
  mis("bmi.indiaOver", 23, "Overweight: 23.0–24.9 kg/m2"),
  mis("bmi.indiaObese", 25, "Obesity: ≥25 kg/m2"),
  mis("bmi.waistMen", 90, "Abdominal obesity: waist circumference ≥90 cm for men"),
  mis("bmi.waistWomen", 80, "and ≥80 cm for women"),
  // Mosteller NEJM 1987 (letter, no abstract) and DuBois 1916: equations from standard reproductions.
  P("mosteller-1987-bsa", "unread")("bsa.mostellerDivisor", 3600, "BSA (m²) = ([height (cm) × weight (kg)] / 3600)^½ (reproduction)"),
  P("dubois-1916-bsa", "unread")("bsa.duboisConstant", 0.007184, "BSA = 0.007184 × W^0.425 × H^0.725 (reproduction)"),
  P("dubois-1916-bsa", "unread")("bsa.duboisWeightExp", 0.425, "W^0.425 (reproduction)"),
  P("dubois-1916-bsa", "unread")("bsa.duboisHeightExp", 0.725, "H^0.725 (reproduction)"),
  // Surawicz B et al. Circulation 2009 (Part III): category limits as summarised, not quoted.
  sur("qrsAxis.leftLimit", -30, "the normal QRS axis is considered to be within -30° to 90° in adults (Table, p. e236; minus signs lost in the text extraction)"),
  sur("qrsAxis.rightLimit", 90, "the normal QRS axis is considered to be within -30° to 90° in adults (Table, p. e236)"),
  sur("qrsAxis.marked", 45, "Moderate left-axis deviation -30° to -45°; marked -45° to -90°, associated with left anterior fascicular block (p. e236)"),
  sur("qrsAxis.moderateRight", 120, "Moderate right-axis deviation in adults is from 90° to 120°; marked 120° to 180° (p. e236)"),
  // ---- Fluids and electrolytes (Parity 2) ----
  ng29("fluids.maintenance.childFirst10MlPerKgDay", 100, "100 ml/kg/day for the first 10 kg of weight"),
  ng29("fluids.maintenance.childNext10MlPerKgDay", 50, "50 ml/kg/day for the next 10 kg"),
  ng29("fluids.maintenance.childOver20MlPerKgDay", 20, "20 ml/kg/day for the weight over 20 kg"),
  ng29("fluids.maintenance.maleRarelyAboveMl", 2500, "males rarely need more than 2500 ml (printed 2,500 ml)"),
  ng29("fluids.maintenance.femaleRarelyAboveMl", 2000, "females rarely need more than 2000 ml (printed 2,000 ml)"),
  ng29("fluids.maintenance.restrictLowFraction", 50, "restrict fluids to 50% to 80% of routine maintenance needs"),
  ng29("fluids.maintenance.restrictHighFraction", 80, "restrict fluids to 50% to 80% of routine maintenance needs"),
  ng29("fluids.maintenance.neonate.day1Low", 50, "birth to day 1: 50-60 ml/kg/day"),
  ng29("fluids.maintenance.neonate.day1High", 60, "birth to day 1: 50-60 ml/kg/day"),
  ng29("fluids.maintenance.neonate.day2Low", 70, "day 2: 70-80 ml/kg/day"),
  ng29("fluids.maintenance.neonate.day2High", 80, "day 2: 70-80 ml/kg/day"),
  ng29("fluids.maintenance.neonate.day3Low", 80, "day 3: 80-100 ml/kg/day"),
  ng29("fluids.maintenance.neonate.day3High", 100, "day 3: 80-100 ml/kg/day"),
  ng29("fluids.maintenance.neonate.day4Low", 100, "day 4: 100-120 ml/kg/day"),
  ng29("fluids.maintenance.neonate.day4High", 120, "day 4: 100-120 ml/kg/day"),
  ng29("fluids.maintenance.neonate.day5to28Low", 120, "days 5-28: 120-150 ml/kg/day"),
  ng29("fluids.maintenance.neonate.day5to28High", 150, "days 5-28: 120-150 ml/kg/day"),
  cg174("fluids.maintenance.adultWaterLow", 25, "25-30 ml/kg/day of water"),
  cg174("fluids.maintenance.adultWaterHigh", 30, "25-30 ml/kg/day of water"),
  cg174("fluids.maintenance.adultElectrolyteMmolPerKgDay", 1, "approximately 1 mmol/kg/day of potassium, sodium and chloride"),
  cg174("fluids.maintenance.adultGlucoseLowG", 50, "approximately 50-100 g/day of glucose"),
  cg174("fluids.maintenance.adultGlucoseHighG", 100, "approximately 50-100 g/day of glucose"),
  msfB("fluids.burns.rlMlPerKgPctPerPeriod", 2, "H0-H8: 2 ml/kg x % BSA of RL; H8-H24: 2 ml/kg x % BSA of RL"),
  msfB("fluids.burns.inhalationElectricalFirst8h", 3, "increase by 50% (3 ml/kg x % BSA for the first 8 hours)"),
  msfB("fluids.burns.bsaCalcCap", 50, "For burns > 50% BSA, limit the calculation to 50% BSA"),
  msfB("fluids.burns.childAgeCutoff", 12, "Children < 12 years / Children >= 12 years and adults"),
  msfB("fluids.burns.adultDay2MlPerKg", 40, "40 ml/kg RL minus oral fluids"),
  msfB("fluids.burns.childMaintFirst10", 4, "4 ml/kg/h for the first 10 kg"),
  msfB("fluids.burns.childMaintNext10", 2, "+ 2 ml/kg/h for the next 10 kg"),
  msfB("fluids.burns.childMaintOver20", 1, "+ 1 ml/kg/h for each additional kg (> 20 kg and up to 30 kg)"),
  msfB("fluids.burns.childMaintWeightCap", 30, "(> 20 kg and up to 30 kg)"),
  msfB("fluids.burns.severeChildPct", 10, "> 10% BSA in children"),
  msfB("fluids.burns.severeAdultPct", 15, "> 15% BSA in adults"),
  aba("fluids.burns.abaStartMlPerKgPct", 2, "abstract: starting at 2 mL/kg/%TBSA"),
  aba("fluids.burns.abaThresholdPct", 20, "abstract: adults with burns >= 20% TBSA"),
  msfB("fluids.lundBrowder.head[0]", 19, "Lund-Browder table, head (<1 y column): 19"),
  msfB("fluids.lundBrowder.head[1]", 17, "Lund-Browder table, head (1-4 y column): 17"),
  msfB("fluids.lundBrowder.head[2]", 13, "Lund-Browder table, head (5-9 y column): 13"),
  msfB("fluids.lundBrowder.head[3]", 10, "Lund-Browder table, head (10-15 y column): 10"),
  msfB("fluids.lundBrowder.head[4]", 7, "Lund-Browder table, head (adult column): 7"),
  msfB("fluids.lundBrowder.thigh[0]", 5.5, "Lund-Browder table, thigh (<1 y column): 5.5"),
  msfB("fluids.lundBrowder.thigh[1]", 6.5, "Lund-Browder table, thigh (1-4 y column): 6.5"),
  msfB("fluids.lundBrowder.thigh[2]", 8.5, "Lund-Browder table, thigh (5-9 y column): 8.5"),
  msfB("fluids.lundBrowder.thigh[3]", 8.5, "Lund-Browder table, thigh (10-15 y column): 8.5"),
  msfB("fluids.lundBrowder.thigh[4]", 9.5, "Lund-Browder table, thigh (adult column): 9.5"),
  msfB("fluids.lundBrowder.leg[0]", 5, "Lund-Browder table, leg (<1 y column): 5"),
  msfB("fluids.lundBrowder.leg[1]", 5, "Lund-Browder table, leg (1-4 y column): 5"),
  msfB("fluids.lundBrowder.leg[2]", 5.5, "Lund-Browder table, leg (5-9 y column): 5.5"),
  msfB("fluids.lundBrowder.leg[3]", 6, "Lund-Browder table, leg (10-15 y column): 6"),
  msfB("fluids.lundBrowder.leg[4]", 7, "Lund-Browder table, leg (adult column): 7"),
  msfB("fluids.lundBrowder.neck", 2, "Neck 2 (all ages)"),
  msfB("fluids.lundBrowder.anteriorTrunk", 13, "Anterior trunk 13 (all ages)"),
  msfB("fluids.lundBrowder.posteriorTrunk", 13, "Posterior trunk 13 (all ages)"),
  msfB("fluids.lundBrowder.buttock", 2.5, "Right buttock 2.5 / Left buttock 2.5"),
  msfB("fluids.lundBrowder.perineum", 1, "Perineum/genitalia 1"),
  msfB("fluids.lundBrowder.upperArm", 4, "Right upper arm 4 / Left upper arm 4"),
  msfB("fluids.lundBrowder.lowerArm", 3, "Right lower arm 3 / Left lower arm 3"),
  msfB("fluids.lundBrowder.hand", 2.5, "Right hand 2.5 / Left hand 2.5"),
  msfB("fluids.lundBrowder.foot", 3.5, "Right foot 3.5 / Left foot 3.5"),
  mna("fluids.sodium.nacl5", 855, "5% NaCl (855)"),
  mna("fluids.sodium.nacl3", 513, "3% NaCl (513)"),
  mna("fluids.sodium.nacl09", 154, "0.9% NaCl (Normal Saline) (154)"),
  mna("fluids.sodium.ringerLactateCations", 134, "Ringer Lactate (134), K 4 mEq/L"),
  mnaD("fluids.sodium.nacl045", 77, "half of 0.9% NaCl 154 mmol/L"),
  mnaD("fluids.sodium.dextrose5", 0, "5% dextrose has no sodium or potassium"),
  mna("fluids.sodium.tbwChild", 0.6, "Child: 0.6"),
  mna("fluids.sodium.tbwAdultMale", 0.6, "Adult Male: 0.6"),
  mna("fluids.sodium.tbwAdultFemale", 0.5, "Adult Female: 0.5"),
  mna("fluids.sodium.tbwElderlyMale", 0.5, "Elderly Male: 0.5"),
  mna("fluids.sodium.tbwElderlyFemale", 0.45, "Elderly Female: 0.45"),
  spas("fluids.sodium.mildLow", 130, "mild: serum sodium 130-135 mmol/l"),
  spas("fluids.sodium.moderateLow", 125, "moderate: 125-129 mmol/l; profound: <125 mmol/l"),
  spas("fluids.sodium.upperNormal", 135, "mild: 130-135 mmol/l; hyponatraemia <135 mmol/l"),
  spas("fluids.sodium.firstDayLimit", 10, "limit the increase in serum sodium concentration to a total of 10 mmol/l during the first 24 h"),
  spas("fluids.sodium.laterDayLimit", 8, "and an additional 8 mmol/l during every 24 h thereafter until 130 mmol/l"),
  spas("fluids.sodium.bolus3pctMl", 150, "150 ml 3% hypertonic saline or equivalent over 20 min"),
  spas("fluids.sodium.bolus3pctMin", 20, "150 ml 3% hypertonic saline over 20 min"),
  spas("fluids.sodium.bolusTargetRise", 5, "until a target of 5 mmol/l increase in serum sodium concentration is achieved"),
  mhn("fluids.sodium.msdFirstDayLimit", 8, "no more than 8 mEq/L in the first 24 hours"),
  mhn("fluids.sodium.msdBolusMl", 100, "rapid correction is accomplished by giving 100 mL of hypertonic saline IV over 15 minutes"),
  mhn("fluids.sodium.msdBolusMin", 15, "rapid correction is accomplished by giving 100 mL of hypertonic saline IV over 15 minutes"),
  mwd("fluids.waterDeficit.maleUnder65", 0.6, "Male <65 years: 0.6"),
  mwd("fluids.waterDeficit.male65Plus", 0.5, "Male >=65 years: 0.5"),
  mwd("fluids.waterDeficit.femaleUnder18", 0.6, "Female <18 years: 0.6"),
  mwd("fluids.waterDeficit.female18to65", 0.5, "Female 18-65 years: 0.5"),
  mwd("fluids.waterDeficit.female65Plus", 0.45, "Female >=65 years: 0.45"),
  mhr("fluids.waterDeficit.acuteHours", 24, "Hypernatremia that has occurred within the last 24 hours should be corrected over the next 24 hours"),
  mhr("fluids.waterDeficit.chronicHours", 48, "hypernatremia that is chronic or of unknown duration should be corrected over 48 hours"),
  mhr("fluids.waterDeficit.maxOsmolalityFallPerHour", 0.5, "the serum osmolality should be lowered at a rate of no faster than 0.5 mOsm/L/hour"),
  tpa("ivt.alteplaseLabelWindowH", 3, "Administer Activase as soon as possible but within 3 hours after onset of symptoms."),
  tnk("ivt.tenecteplaseLabelWindowH", 3, "Initiate treatment as soon as possible and within 3 hours after the onset of stroke symptoms."),
  aha26("ivt.guidelineWindowH", 4.5, "the new guidelines endorse the use of either alteplase or tenecteplase in the 4.5- hour thrombolytic treatment window"),
  aha26("ivt.extendedWindowH", 9, "support for extended window thrombolysis for select patients with stroke of unknown onset or 4.5–9 hours from onset, using advanced imaging criteria"),
  tpa("ivt.alteplaseSurgeryTraumaMonths", 3, "Recent (within 3 months) intracranial or intraspinal surgery or serious head trauma"),
  tnk("ivt.tenecteplaseSurgeryTraumaMonths", 2, "Intracranial or intraspinal surgery or trauma within 2 months"),
  mnt("icp.mannitolGPerKg", 0.25, "Usually a maximum reduction in intracranial pressure can be achieved with a dose of 0.25 gram/kg given intravenously"),
  mnt("icp.mannitolGPerMl", 0.2, "Injection: 20% (0.2 grams/mL); 20 grams of mannitol, USP per 100 mL"),
  mnt("icp.mannitolMinInfusionMin", 30, "as an intravenous infusion over at least 30 minutes, which may be repeated every six to eight hours"),
  mntD("icp.mannitolRepeatMinH", 6, "which may be repeated every six to eight hours (six written as a word)"),
  mntD("icp.mannitolRepeatMaxH", 8, "which may be repeated every six to eight hours (eight written as a word)"),
  ncs("icp.sodiumUpperLow", 155, "An upper serum sodium range of 155–160 mEq/L and a serum chloride range of 110–115 mEq/L may be reasonable"),
  ncs("icp.sodiumUpperHigh", 160, "An upper serum sodium range of 155–160 mEq/L"),
  ncs("icp.chlorideUpperLow", 110, "a serum chloride range of 110–115 mEq/L may be reasonable to decrease the risk of acute kidney injury"),
  ncs("icp.chlorideUpperHigh", 115, "a serum chloride range of 110–115 mEq/L"),
  ncs("icp.osmGapPractice", 20, "While the panel recognizes that an osmolar gap of 20 mOsm/kg has been used in clinical practice, we were unable to identify evidence to support this threshold"),
  ncs("icp.osmGapMannitolCorrelated", 55, "an osmolar gap of 55 mOsm/kg or higher being most correlated with serum mannitol concentration"),
  ncs("icp.osmolarityCommon", 320, "Recent studies have shown that an osmolarity threshold of greater than 320 mOsm/L does not affect the incidence of AKI"),
  kcl("fluids.potassium.routineMaxRate", 10, "serum potassium greater than 2.5 mEq/L: up to 10 mEq/hour"),
  kcl("fluids.potassium.routineMaxConc", 40, "in a concentration of up to 40 mEq/L"),
  kcl("fluids.potassium.routineMaxDay", 200, "The 24-hour total dose should not exceed 200 mEq"),
  kcl("fluids.potassium.routineThreshold", 2.5, "When serum potassium is greater than 2.5 mEq/L"),
  kcl("fluids.potassium.urgentThreshold", 2, "less than 2.0 mEq/L with ECG changes and/or muscle paralysis"),
  kcl("fluids.potassium.urgentMaxRate", 40, "up to 40 mEq/hour, infused very cautiously"),
  kcl("fluids.potassium.urgentMaxDay", 400, "as much as 400 mEq over a 24-hour period"),
  // ---- ECG simulator (Parity 4): AHA/ACCF/HRS standards and ACC/AHA/HRS definitions, read 2026-12-13 ----
  p1("ecg.paperSpeedMmPerS", 25, "at 25 mm/s recording speed (p. 403)"),
  p1u("ecg.gainMmPerMv", 10, "Part I as read gives no gain; 10 mm/mV is the conventional calibration and needs a primary source"),
  p1("ecg.sampleHz", 500, "500 samples per second are needed to allow the 150-Hz high-frequency digital filter cutoff (p. 398)"),
  brady("ecg.sinusBradyBelowBpm", 50, "Sinus bradycardia: Sinus rate <50 bpm (Table 3, p. e234; the < sign was lost in the text extraction)"),
  svt("ecg.sinusTachyAboveBpm", 100, "Rhythm arising from the sinus node in which the rate of impulses exceeds 100 bpm (Table 3, p. e142)"),
  brady("ecg.firstDegreePrAboveMs", 200, "First-degree atrioventricular block: P waves associated with 1:1 atrioventricular conduction and a PR interval >200 ms (Table 3; > sign lost in extraction)"),
  svt("ecg.flutterTypicalAtrialBpm", 300, "The atrial rate can be slower than the typical 300 bpm (cycle length 200 ms) (Table 3, p. e142)"),
  va("ecg.vtRateAboveBpm", 100, "Cardiac arrhythmia of ≥3 consecutive complexes originating in the ventricles at a rate >100 bpm (cycle length: <600 ms) (Table 5)"),
  va("ecg.vtMinBeats", 3, "Cardiac arrhythmia of ≥3 consecutive complexes originating in the ventricles (Table 5)"),
  va("ecg.sustainedVtS", 30, "Sustained: VT >30 s or requiring termination due to hemodynamic compromise in <30 s (Table 5)"),
  sur("ecg.qrsCompleteBbbMs", 120, "QRS duration greater than or equal to 120 ms in adults (complete RBBB and LBBB, p. e236-e237)"),
  sur("ecg.qrsIncompleteMs", 110, "QRS duration between 110 and 120 ms in adults (incomplete RBBB, p. e237)"),
  p4("ecg.qtcLongMenMs", 450, "the adjusted QT of 460 ms or longer in women and 450 ms or longer in men (p. e246)"),
  p4("ecg.qtcLongWomenMs", 460, "the adjusted QT of 460 ms or longer in women and 450 ms or longer in men (p. e246)"),
  p4("ecg.qtcShortMs", 390, "QT 390 ms and shorter be considered a short QT interval (p. e246)"),
];

/** Tables that are not single SourcedConstants. */
export const TABLE_PINS = {
  curb65MortalityPct: {
    value: [0.7, 3.2, 3.0, 17, 41.5, 57], citation: "lim-2003-curb65", check: "read" as PinCheck,
    quote: "score 0, 0.7%; score 1, 3.2%; score 2, 3%; score 3, 17%; score 4, 41.5% and score 5, 57%",
  },
  kdigoGfrCategories: {
    value: [["G1", 90], ["G2", 60], ["G3a", 45], ["G3b", 30], ["G4", 15], ["G5", 0]], citation: "kdigo-2024-ckd", check: "unread" as PinCheck,
    quote: "G1 ≥90; G2 60-89; G3a 45-59; G3b 30-44; G4 15-29; G5 <15",
  },
};
