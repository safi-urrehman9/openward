import type { Citation } from "../../core/types.js";

/**
 * Second-source cross-check. For a dose or limit in the knowledge base, a second source that is
 * independent of the one the value was taken from, and what it says.
 *
 * This replaces "a clinician will check it": we have no clinician. It is a document check by us,
 * not a clinical review, and the app still calls every calculator unreviewed and educational.
 *
 * Verdicts:
 *  - "agrees": the second source prints the same number for the same use.
 *  - "partly": the second source prints a compatible but not identical rule (a range our value sits
 *    inside, or a different boundary). The note says how they differ.
 *  - "disagrees": the second source prints a different number for the same use. Always an open flag.
 *  - "same-issuer": the only other source found comes from the same body (e.g. an earlier edition),
 *    so it confirms the transcription but is not independent.
 *  - "not-found": we read the second source and it does not give this figure.
 * A constant with no entry here has not been cross-checked yet.
 */
export type SecondVerdict = "agrees" | "partly" | "disagrees" | "same-issuer" | "not-found";

export interface SecondCheck {
  path: string;
  verdict: SecondVerdict;
  /** Citation id of the second source. */
  source: string;
  /** The second source's own words, as read; empty for "not-found". */
  quote: string;
  /** What was read: the full text, the abstract only, or a regulator's label/SmPC. */
  read: "full text" | "abstract" | "label";
  on: string;
  note?: string;
  /** For a value that is a sum of figures the source prints (e.g. Na + K), the printed figures. */
  adds?: number[];
}

import { SECOND_CITATIONS } from "./second-source-citations.js";
export { SECOND_CITATIONS };
const ON = "2026-12-15";

type R = SecondCheck["read"];
const mk = (source: string, read: R) =>
  (path: string, verdict: SecondVerdict, quote: string, note?: string): SecondCheck =>
    ({ path, verdict, source, quote, read, on: ON, ...(note ? { note } : {}) });

const esett = mk("kapur-2019-esett", "full text");
const ramp = mk("silbergleit-2011-rampart", "full text");
const vacs = mk("treiman-1998-vacs", "abstract");
const pht = mk("phenytoin-inj-label-hikma-2025", "label");
const dil = mk("dilantin-inj-label-2017", "label");
const tnk = mk("campbell-2018-extend-ia-tnk", "abstract");
const smpc = mk("actilyse-smpc-uk-2026", "label");
const stg16 = mk("dghs-stg-snakebite-2016", "full text");
const wao = mk("cardona-2020-wao-anaphylaxis", "full text");
const kcl = mk("kcl-label-baxter-2026", "label");
const man = mk("mannitol-label-bbraun-2023", "label");
const nice191 = mk("nice-cg191-pneumonia", "full text");
const niddk = mk("niddk-egfr-adults-2025", "full text");
const tiko = mk("tikosyn-label-2023", "label");
const kim21 = mk("kim-2021-meld3", "full text");
const ards = mk("matthay-2024-global-ards", "full text");
const whoFs = mk("who-obesity-factsheet-2026", "full text");
const who04 = mk("who-2004-asian-bmi", "abstract");
const verb = mk("verbraecken-2006-bsa", "abstract");
const msdAbT = mk("msd-acid-base-table", "full text");
const msdAb = mk("msd-acid-base-page", "full text");
const msdNa = mk("msd-hyponatremia-page", "full text");
const msdCa = mk("msd-hypocalcemia-2025", "full text");
const iowa = mk("uiowa-osmolal-gap", "full text");
const lr = mk("bbraun-lr-label-2025", "label");
const hyp = mk("baxter-hypertonic-nacl-2018", "label");

const SE = "statusEpilepticus.";
const SB = "snakebite.";
const K = "fluids.potassium.";

export const SECOND_CHECKS: SecondCheck[] = [
  // --- Status epilepticus (primary: AES 2016 Figure 1, read in a reproduction; phenytoin from MSF) ---
  ramp(SE + "midazolamImAdultMg", "agrees", "Adults and children greater than or equal to 40 kg who are randomized to active IM therapy are treated with 10 mg midazolam IM"),
  ramp(SE + "midazolamImChildMg", "agrees", "Active therapy in children estimated to be less than 40 kg is either 5 mg midazolam IM or 2 mg lorazepam IV."),
  ramp(SE + "midazolamImChildMinKg", "agrees", "Children estimated to be less than 13 kg are not enrolled."),
  ramp(SE + "midazolamImAdultMinKg", "partly", "Adults and children greater than or equal to 40 kg ... 10 mg midazolam IM",
    "Boundary differs at exactly 40 kg: RAMPART gives 10 mg at 40 kg; AES 2016 gives 10 mg only above 40 kg, so the calculator gives 5 mg at 40 kg."),
  vacs(SE + "lorazepamMgPerKg", "agrees", "lorazepam (0.1 mg per kilogram)"),
  esett(SE + "lorazepamMaxMg", "agrees", "lorazepam at a dose of 4 mg (administered intravenously) ... for all adults and for children with a body weight of at least 32 kg",
    "ESETT gives 4 mg as the adequate adult dose, which matches the AES maximum per dose."),
  vacs(SE + "diazepamMgPerKgLow", "agrees", "diazepam (0.15 mg per kilogram of body weight) followed by phenytoin"),
  vacs(SE + "diazepamMgPerKgHigh", "not-found", "", "The VA trial used 0.15 mg/kg only; no second source for the 0.2 mg/kg upper end was read."),
  esett(SE + "diazepamMaxMg", "agrees", "diazepam at a dose of 10 mg (administered intravenously or rectally) ... for all adults"),
  vacs(SE + "phenobarbitalMgPerKg", "agrees", "phenobarbital (15 mg per kilogram)",
    "Neither source gives a maximum dose, so the calculator's uncapped-dose warning stays."),
  esett(SE + "fosphenytoinMgPePerKg", "agrees", "fosphenytoin at a dose of 20 mgPE per kilogram (maximum, 1500 mgPE)"),
  esett(SE + "fosphenytoinMaxMgPe", "agrees", "fosphenytoin at a dose of 20 mgPE per kilogram (maximum, 1500 mgPE)",
    "ESETT adds that the 1500 mgPE cap came from its 10-minute infusion limit and may be submaximal above 75 kg."),
  esett(SE + "valproateMgPerKg", "agrees", "valproate at a dose of 40 mg per kilogram (maximum, 3000 mg)"),
  esett(SE + "valproateMaxMg", "agrees", "valproate at a dose of 40 mg per kilogram (maximum, 3000 mg)"),
  esett(SE + "levetiracetamMgPerKg", "agrees", "levetiracetam at a dose of 60 mg per kilogram (maximum, 4500 mg)"),
  esett(SE + "levetiracetamMaxMg", "agrees", "levetiracetam at a dose of 60 mg per kilogram (maximum, 4500 mg)"),
  pht(SE + "phenytoinMgPerKg", "disagrees", "In adults, a loading dose of 10 to 15 mg/kg should be administered slowly intravenously ... In the pediatric population, a loading dose of 15 to 20 mg/kg",
    "MSF gives 20 mg/kg for all ages; both US labels give 10-15 mg/kg for adults and 15-20 mg/kg for children; the VA trial used 18 mg/kg."),
  pht(SE + "phenytoinMaxMg", "not-found", "", "Neither US label states a maximum total loading dose; the 2 g cap is MSF's alone."),
  pht(SE + "phenytoinMaxRateMgMin", "agrees", "at a rate not exceeding 50 mg per minute"),
  dil(SE + "phenytoinMaxRateElderlyMgMin", "not-found", "",
    "The Dilantin label says only that slower rates are recommended to reduce cardiovascular reactions; it gives no 25 mg/min figure."),
  pht(SE + "phenytoinChildRateMgKgMin", "partly", "at a rate not exceeding 1 to 3 mg/kg/min or 50 mg per minute, whichever is slower",
    "The label allows 1-3 mg/kg/min; MSF's 1 mg/kg/min is the slowest end of that range."),
  pht(SE + "phenytoinChildRateMaxKg", "not-found", "", "The label uses 'whichever is slower' instead of a 25 kg weight band."),

  // --- Thrombolysis (primary: Activase and TNKase US labels) ---
  smpc("alteplase.mgPerKg", "agrees", "The recommended total dose is 0.9 mg alteplase/kg body weight (maximum of 90 mg)"),
  smpc("alteplase.maxTotalMg", "agrees", "The recommended total dose is 0.9 mg alteplase/kg body weight (maximum of 90 mg)"),
  smpc("alteplase.bolusFraction", "agrees", "starting with 10% of the total dose as an initial intravenous bolus"),
  smpc("alteplase.bolusMinutes", "not-found", "", "The UK SmPC does not give a time for the bolus."),
  smpc("alteplase.infusionMinutes", "agrees", "immediately followed by the remainder of the total dose infused intravenously over 60 minutes"),
  tnk("tenecteplase.mgPerKg", "agrees", "tenecteplase (at a dose of 0.25 mg per kilogram of body weight; maximum dose, 25 mg)"),
  tnk("tenecteplase.maxMg", "agrees", "tenecteplase (at a dose of 0.25 mg per kilogram of body weight; maximum dose, 25 mg)"),
  tnk("tenecteplase.concentrationMgPerMl", "not-found", "", "Product-specific; the trial does not describe reconstitution."),
  tnk("tenecteplase.bolusSeconds", "not-found", "", "The abstract does not give a bolus time."),
  ...[0, 1, 2, 3, 4].map((i) => tnk(`tenecteplase.bands[${i}].mg`, "not-found", "",
    "The weight bands are the label's own table; no independent source prints them. A test checks each band equals 0.25 mg/kg × the band's upper weight, capped at 25 mg.")),

  // --- Snake bite (primary: MoHFW STG August 2017). The only other Indian source read is the same ministry's 2016 edition. ---
  stg16(SB + "neuroInitialVials", "same-issuer", "ASV 10 vials stat as infusion over 30 minutes"),
  stg16(SB + "neuroRepeatVials", "same-issuer", "followed by 2nd dose of 10 vials if no improvement within 1st hour"),
  stg16(SB + "neuroMaxVials", "not-found", "",
    "The 2016 edition gives no 20-vial ceiling; it says the 2nd dose may be repeated after 2-3 hours if neurotoxicity relapses."),
  stg16(SB + "vascHighInitialVials", "not-found", "", "The 2016 edition names the high-dose regimen but its readable text gives no vial count."),
  stg16(SB + "vascHighRepeatVials", "not-found", ""),
  stg16(SB + "vascLowRussellInitialVials", "not-found", ""),
  stg16(SB + "vascLowSawScaledInitialVials", "not-found", ""),
  stg16(SB + "vascLowRepeatVials", "not-found", ""),
  stg16(SB + "vascReconsiderVials", "same-issuer", "If 30 vials of ASV have been administered reconsider whether continued administration of ASV is serving any purpose."),
  stg16(SB + "wbctEarlyIntervalHours", "same-issuer", "the test should be carried out every 1 h from admission for three hours and then 6 hourly for 24 hours"),
  stg16(SB + "wbctEarlyHours", "same-issuer", "every 1 h from admission for three hours"),
  stg16(SB + "repeatIntervalHours", "same-issuer", "and then 6 hourly for 24 hours"),
  stg16(SB + "vascLowMaxDays", "not-found", ""),
  stg16(SB + "calciumGluconateAdultMl", "same-issuer", "Give Inj. Calcium gluconate 10ml IV"),
  stg16(SB + "calciumGluconateChildMlPerKgLow", "same-issuer", "in children 1-2 ml/kg (1:1 dilution) slowly over 5-10 min every 6 hourly"),
  stg16(SB + "calciumGluconateChildMlPerKgHigh", "same-issuer", "in children 1-2 ml/kg (1:1 dilution)"),
  stg16(SB + "calciumGluconateIntervalHours", "same-issuer", "every 6 hourly"),
  stg16(SB + "dilutionMlPerKgLow", "not-found", ""),
  stg16(SB + "dilutionMlPerKgHigh", "not-found", ""),
  stg16(SB + "atropineAdultMg", "same-issuer", "Atropine 0.6 mg followed by neostigmine (1.5mg) IV stat."),
  stg16(SB + "neostigmineAdultMg", "same-issuer", "Atropine 0.6 mg followed by neostigmine (1.5mg) IV stat."),
  stg16(SB + "neostigmineAdultFollowMg", "same-issuer", "Repeat neostigmine 0.5 mg (in children 0.01mg/kg) with atropine every 30 minutes for 5 doses."),
  stg16(SB + "atropineChildMgPerKg", "same-issuer", "In children Inj. Atropine 0.05 mg/kg followed by Inj. Neostigmine 0.04 mg/kg IV."),
  stg16(SB + "neostigmineChildMgPerKg", "same-issuer", "In children Inj. Atropine 0.05 mg/kg followed by Inj. Neostigmine 0.04 mg/kg IV."),
  stg16(SB + "neostigmineChildFollowMgPerKg", "same-issuer", "Repeat neostigmine 0.5 mg (in children 0.01mg/kg)"),
  wao(SB + "adrenalineAdultMg", "agrees", "Teenagers and adults 0.5 mg = 1 mg/mL (1:1000)"),
  wao(SB + "adrenalineChildMgPerKg", "partly", "0.01 mg/kg of body weight, to a maximum total dose of 0.5 mg",
    "WAO caps the per-kg dose at 0.5 mg; the STG prints no cap. The calculator flags a child dose above the adult dose."),

  // --- IV potassium (primary: Pfizer/Hospira concentrate label) ---
  kcl(K + "routineMaxRate", "agrees", "Recommended administration rates should not usually exceed 10 mEq per hour or 200 mEq for a 24 hour period"),
  kcl(K + "routineMaxDay", "agrees", "should not usually exceed 10 mEq per hour or 200 mEq for a 24 hour period"),
  kcl(K + "routineThreshold", "agrees", "if the serum potassium level is greater than 2.5 mEq per liter"),
  kcl(K + "urgentThreshold", "agrees", "In urgent cases where the serum potassium level is less than 2.0 mEq per liter"),
  kcl(K + "urgentMaxRate", "agrees", "rates up to 40 mEq per hour or 400 mEq over a 24 hour period can be administered very carefully"),
  kcl(K + "urgentMaxDay", "agrees", "rates up to 40 mEq per hour or 400 mEq over a 24 hour period"),
  kcl(K + "routineMaxConc", "not-found", "",
    "Baxter's premixed bags give no peripheral concentration limit; they say 400 mEq/L bags go through a central line only."),

  // --- Mannitol (primary: ICU Medical 20% label) ---
  man("icp.mannitolGPerKg", "agrees", "a dose of 0.25 g/kg infused intravenously over 30 minutes"),
  man("icp.mannitolGPerMl", "agrees", "Mannitol Injection 20% USP", "20% w/v is 0.2 g/mL."),
  man("icp.mannitolMinInfusionMin", "agrees", "a dose of 0.25 g/kg infused intravenously over 30 minutes"),
  man("icp.mannitolRepeatMinH", "agrees", "which may be repeated every six to eight hours"),
  man("icp.mannitolRepeatMaxH", "agrees", "which may be repeated every six to eight hours"),

  // ===== Part 2: score and formula thresholds =====
  // --- CURB-65 (primary: Lim 2003) ---
  nice191("curb65.ureaThresholdMmol", "agrees", "raised blood urea nitrogen (over 7 mmol/litre)"),
  nice191("curb65.respRateThreshold", "agrees", "raised respiratory rate (30 breaths per minute or more)"),
  nice191("curb65.sbpThreshold", "agrees", "low blood pressure (diastolic 60 mmHg or less, or systolic less than 90 mmHg)"),
  nice191("curb65.dbpThreshold", "agrees", "low blood pressure (diastolic 60 mmHg or less, or systolic less than 90 mmHg)"),
  nice191("curb65.ageThreshold", "agrees", "age 65 years or more"),

  // --- Renal (primary: Inker 2021; Cockcroft-Gault 1976, unread) ---
  niddk("ckdEpi2021.multiplier", "agrees", "eGFR = 142 × min(SCr/κ,1)α × max(SCr/κ,1)-1.200 × 0.9938Age × 1.012 [if female]"),
  niddk("ckdEpi2021.kappaFemale", "agrees", "κ = 0.7 (females) or 0.9 (males)"),
  niddk("ckdEpi2021.kappaMale", "agrees", "κ = 0.7 (females) or 0.9 (males)"),
  niddk("ckdEpi2021.alphaFemale", "agrees", "α = -0.241 (females) or -0.302 (males)"),
  niddk("ckdEpi2021.alphaMale", "agrees", "α = -0.241 (females) or -0.302 (males)"),
  niddk("ckdEpi2021.maxExponent", "agrees", "eGFR = 142 × min(SCr/κ,1)α × max(SCr/κ,1)-1.200 × 0.9938Age × 1.012 [if female]"),
  niddk("ckdEpi2021.ageBase", "agrees", "eGFR = 142 × min(SCr/κ,1)α × max(SCr/κ,1)-1.200 × 0.9938Age × 1.012 [if female]"),
  niddk("ckdEpi2021.femaleFactor", "agrees", "eGFR = 142 × min(SCr/κ,1)α × max(SCr/κ,1)-1.200 × 0.9938Age × 1.012 [if female]"),
  tiko("cockcroftGault.constant", "agrees", "creatinine clearance (male) = (140-age) × actual body weight in kg 72 × serum creatinine (mg/dL)"),
  tiko("cockcroftGault.femaleFactor", "agrees", "creatinine clearance (female) = (140-age) × actual body weight in kg × 0.85 72 × serum creatinine (mg/dL)"),
  tiko("units.creatUmolPerMgdl", "agrees", "If serum creatinine is given in µmol/L, divide the value by 88.4"),

  // --- MELD-Na (primary: OPTN policy 2017) and MELD 3.0 (primary: OPTN policy 2022) ---
  kim21("meldNa.coefSodium", "agrees", "MELDNa=MELD+1.32*(137-Na)−[0.033*MELD*(137-Na)]"),
  kim21("meldNa.coefInteraction", "agrees", "MELDNa=MELD+1.32*(137-Na)−[0.033*MELD*(137-Na)]"),
  kim21("meldNa.sodiumHigh", "agrees", "the serum sodium concentration (Na) is bound between 125 and 137 mmol/L, as defined by the OPTN"),
  kim21("meldNa.sodiumLow", "agrees", "the serum sodium concentration (Na) is bound between 125 and 137 mmol/L, as defined by the OPTN"),
  kim21("meldNa.sodiumThreshold", "agrees", "MELDNa is applied only if MELD is greater than 11"),
  kim21("meldNa.labFloor", "agrees", "bilirubin, INR and creatinine values below 1.0 were set to 1.0"),
  kim21("meldNa.creatinineCap", "agrees", "creatinine values to 4.0 mg/dL if serum creatinine was ≥4 mg/dL or the patient received 2 or more dialysis treatments"),
  kim21("meldNa.coefCreatinine", "not-found", "", "Kim 2021 names the original MELD terms but does not print their coefficients."),
  kim21("meldNa.coefBilirubin", "not-found", ""),
  kim21("meldNa.coefInr", "not-found", ""),
  kim21("meldNa.constant", "not-found", ""),
  kim21("meldNa.max", "not-found", "", "Kim 2021 says a cap was set when MELD was first used but does not print the figure for MELDNa."),
  kim21("meld3.female", "agrees", "MELD3.0=1.33(if female)+4.56*loge(bilirubin)+0.82*(137 - Na)−0.24*(137 - Na)*loge(bilirubin)"),
  kim21("meld3.bilirubin", "agrees", "MELD3.0=1.33(if female)+4.56*loge(bilirubin)+0.82*(137 - Na)−0.24*(137 - Na)*loge(bilirubin)"),
  kim21("meld3.sodium", "agrees", "MELD3.0=1.33(if female)+4.56*loge(bilirubin)+0.82*(137 - Na)−0.24*(137 - Na)*loge(bilirubin)"),
  kim21("meld3.sodiumBilirubin", "agrees", "MELD3.0=1.33(if female)+4.56*loge(bilirubin)+0.82*(137 - Na)−0.24*(137 - Na)*loge(bilirubin)"),
  kim21("meld3.inr", "agrees", "+9.09*loge(INR)+11.14*loge(creatinine)+1.85*(3.5 - albumin)−1.83*(3.5 -albumin)*loge(creatinine)+6"),
  kim21("meld3.creatinine", "agrees", "+9.09*loge(INR)+11.14*loge(creatinine)+1.85*(3.5 - albumin)−1.83*(3.5 -albumin)*loge(creatinine)+6"),
  kim21("meld3.albumin", "agrees", "+9.09*loge(INR)+11.14*loge(creatinine)+1.85*(3.5 - albumin)−1.83*(3.5 -albumin)*loge(creatinine)+6"),
  kim21("meld3.albuminCreatinine", "agrees", "+9.09*loge(INR)+11.14*loge(creatinine)+1.85*(3.5 - albumin)−1.83*(3.5 -albumin)*loge(creatinine)+6"),
  kim21("meld3.constantAdult", "agrees", "−1.83*(3.5 -albumin)*loge(creatinine)+6"),
  kim21("meld3.sodiumRef", "agrees", "the serum sodium concentration (Na) is bound between 125 and 137 mmol/L, as defined by the OPTN"),
  kim21("meld3.sodiumLow", "agrees", "the serum sodium concentration (Na) is bound between 125 and 137 mmol/L, as defined by the OPTN"),
  kim21("meld3.albuminHigh", "agrees", "for serum albumin, lower and upper bounds of 1.5 g/dL and 3.5 g/dL, respectively, were selected"),
  kim21("meld3.albuminLow", "agrees", "for serum albumin, lower and upper bounds of 1.5 g/dL and 3.5 g/dL, respectively, were selected"),
  kim21("meld3.labFloor", "agrees", "bilirubin, INR and creatinine values below 1.0 were set to 1.0"),
  kim21("meld3.creatinineCap", "agrees", "serum creatinine of 3.0 mg/dl was selected as the inflection point"),
  kim21("meld3.constantAdolescent", "not-found", "", "Kim 2021 models adults only; the adolescent constant is OPTN policy."),
  kim21("meld3.min", "not-found", ""),
  kim21("meld3.max", "partly", "did not set a maximum score of 40 for MELD 3.0 (and other scores)",
    "The MELD 3.0 authors set no ceiling; OPTN allocation policy caps the score at 40. The calculator follows OPTN, as used for allocation."),

  // --- ARDS (primary: Berlin 2012) ---
  ards("berlin.mild", "agrees", "200 < PaO2:FiO2 ⩽ 300 mm Hg"),
  ards("berlin.moderate", "agrees", "100 < PaO2:FiO2 ⩽ 200 mm Hg"),
  ards("berlin.severe", "agrees", "PaO2:FiO2 ⩽ 100 mm Hg"),

  // --- BMI (primary: WHO Europe; Misra 2009 for India) ---
  whoFs("bmi.whoPre", "agrees", "overweight is a BMI greater than or equal to 25"),
  whoFs("bmi.whoI", "agrees", "obesity is a BMI greater than or equal to 30"),
  whoFs("bmi.whoUnder", "not-found", ""),
  whoFs("bmi.whoII", "not-found", ""),
  whoFs("bmi.whoIII", "not-found", ""),
  who04("bmi.indiaOver", "agrees", "potential public health action points (23.0, 27.5, 32.5, and 37.5 kg/m2)",
    "WHO calls 23.0 an action point for Asian populations; Misra 2009 calls 23.0-24.9 overweight for Asian Indians."),
  who04("bmi.indiaObese", "partly", "the WHO BMI cut-off points should be retained as international classifications",
    "WHO 2004 keeps 25 as the international overweight cut-off and gives 27.5 as the next Asian action point; Misra 2009 calls 25 and above obesity in Asian Indians. The calculator shows both scales."),
  who04("bmi.indiaUnder", "not-found", ""),
  who04("bmi.waistMen", "not-found", ""),
  who04("bmi.waistWomen", "not-found", ""),

  // --- BSA (primary: Mosteller 1987, DuBois 1916) ---
  verb("bsa.mostellerDivisor", "agrees", "[weight (kg) x height (cm)/3600](1/2)"),
  verb("bsa.duboisConstant", "not-found", ""),

  // --- Acid-base (primary: UCSF hospitalist handbook; Rastegar 2007, unread) ---
  msdAbT("acidBase.winterSlope", "agrees", "Pco2 = (1.5 × HCO3⁻) + 8 (± 2)"),
  msdAbT("acidBase.winterIntercept", "agrees", "Pco2 = (1.5 × HCO3⁻) + 8 (± 2)"),
  msdAbT("acidBase.winterTolerance", "agrees", "Pco2 = (1.5 × HCO3⁻) + 8 (± 2)"),
  msdAbT("acidBase.metAlkSlope", "partly", "Pco2 rises 0.6–0.75 mm Hg per 1 mEq/L (mmol/L) rise in HCO3⁻",
    "MSD gives a range of 0.6 to 0.75; UCSF's 0.7 sits inside it. MSD also says Pco2 should not exceed 55 mm Hg in compensation."),
  msdAbT("acidBase.respAcidAcute", "partly", "Acute: HCO3⁻ rises 1–2 mEq/L per 10 mm Hg rise in Pco2",
    "MSD gives 1 to 2 per 10 mm Hg (0.1-0.2 per mm Hg); UCSF's 0.1 is the low end."),
  msdAbT("acidBase.respAcidChronic", "partly", "Chronic: HCO3⁻ rises 3–4 mEq/L per 10 mm Hg rise in Pco2",
    "MSD gives 3 to 4 per 10 mm Hg; UCSF's 0.35 per mm Hg is the middle."),
  msdAbT("acidBase.respAlkAcute", "disagrees", "Acute: HCO3⁻ falls 1–2 mEq/L per 10 mm Hg drop in Pco2",
    "MSD gives 1 to 2 per 10 mm Hg; UCSF's 0.22 per mm Hg (2.2 per 10) is just above that range. Both call these rules of thumb."),
  msdAbT("acidBase.respAlkChronic", "partly", "Chronic: HCO3⁻ falls 4–5 mEq/L per 10 mm Hg drop in Pco2",
    "MSD gives 4 to 5 per 10 mm Hg; UCSF's 0.4 per mm Hg is the low end."),
  msdAb("acidBase.acidemiaPh", "disagrees", "Acidemia is serum pH < 7.35",
    "UCSF uses 7.38, MSD 7.35. The ABG calculator says so when a pH falls between them (cutoffs-differ)."),
  msdAb("acidBase.alkalemiaPh", "disagrees", "Alkalemia is serum pH > 7.45",
    "UCSF uses 7.42, MSD 7.45. The ABG calculator says so when a pH falls between them (cutoffs-differ)."),
  msdAb("acidBase.metAcidHco3", "disagrees", "serum HCO3− < 24 mEq/L (< 24 mmol/L)",
    "UCSF uses HCO3 < 22, MSD < 24. The ABG calculator says so when HCO3 falls between them (cutoffs-differ)."),
  msdAb("acidBase.metAlkHco3", "disagrees", "serum HCO3− > 28 mEq/L (> 28 mmol/L)",
    "UCSF uses HCO3 > 26, MSD > 28. The ABG calculator says so when HCO3 falls between them (cutoffs-differ)."),
  msdAb("acidBase.respAcidPco2", "disagrees", "Pco2 > 40 mm Hg (hypercapnia)",
    "UCSF uses pCO2 > 42, MSD > 40. The ABG calculator says so when pCO2 falls between them (cutoffs-differ)."),
  msdAb("acidBase.respAlkPco2", "agrees", "Pco2 < 38 mm Hg (hypocapnia)"),
  msdAb("acidBase.normalAnionGap", "agrees", "the typical anion gap is 23 − 11 = 12 mEq/L (12 mmol/L)"),
  msdAb("acidBase.albuminAgFactor", "agrees", "adjusting the normal range for the anion gap 2.5 mEq/L (2.5 mmol/L) downward for every 1g/dL (10 g/L) fall in albumin"),
  msdAb("acidBase.deltaRatioLow", "not-found", "", "MSD uses the delta gap added to HCO3, not the delta ratio."),
  msdAb("acidBase.deltaRatioHigh", "not-found", ""),

  // --- Corrected sodium, calcium and osmolality ---
  msdNa("correctedNa.katzFactor", "agrees", "Serum sodium concentration falls approximately 1.6 mEq/L (1.6 mmol/L) for every 100-mg/dL (5.55-mmol/L) rise"),
  msdNa("correctedNa.glucoseBase", "agrees", "falls approximately 1.6 mEq/L (1.6 mmol/L) for every 100-mg/dL (5.55-mmol/L) rise"),
  msdNa("correctedNa.hillierFactor", "not-found", "", "MSD gives only the 1.6 factor."),
  msdNa("correctedNa.highGlucose", "not-found", ""),
  msdCa("correctedCa.reference", "agrees", "(normal, 4.0 g/dL [40 g/L])", "MSD: total calcium changes by about 0.8 mg/dL for every 1 g/dL change in albumin."),
  msdCa("correctedCa.lowAlbumin", "not-found", ""),
  iowa("osmolality.sodiumFactor", "agrees", "CO = 2 x NA + 1.15 * GLU/18 + BUN/2.8"),
  iowa("osmolality.gapThreshold", "partly", "Approximately 97% of osmolar gaps in patients are between -10 and +10",
    "Iowa puts 97% of gaps within 10 but calls a gap above 15 the traditional critical cut-off; Lynd 2008 uses 10."),

  // --- Hyponatraemia (primary: ESE 2014) ---
  msdNa("fluids.sodium.upperNormal", "agrees", "mild to moderate, asymptomatic hyponatremia (ie, serum sodium ≥ 121 and < 135 mEq/L"),
  msdNa("fluids.sodium.mildLow", "disagrees", "mild to moderate, asymptomatic hyponatremia (ie, serum sodium ≥ 121 and < 135 mEq/L",
    "ESE grades by 130 and 125 mmol/L (mild, moderate, profound); MSD grades by 121 (mild to moderate, severe). The calculator uses ESE's grades and names them."),
  msdNa("fluids.sodium.moderateLow", "disagrees", "severe hyponatremia (serum sodium < 121 mEq/L [< 121 mmol/L])",
    "ESE calls below 125 profound; MSD calls below 121 severe."),
  msdNa("fluids.sodium.firstDayLimit", "disagrees", "Should not be increased by more than 8 mEq/L (8 mmol/L) over the first 24 hours",
    "ESE limits the first-day rise to 10, MSD to 8. The calculator already shows both and warns above 8."),
  msdNa("fluids.sodium.bolus3pctMl", "disagrees", "rapid correction is accomplished by giving 100 mL of hypertonic saline IV over 15 minutes",
    "ESE gives 150 ml over 20 minutes, MSD 100 ml over 15 minutes. The calculator now shows both."),
  msdNa("fluids.sodium.bolus3pctMin", "disagrees", "giving 100 mL of hypertonic saline IV over 15 minutes",
    "ESE 20 minutes, MSD 15 minutes."),
  msdNa("fluids.sodium.bolusTargetRise", "partly", "rapid correction of sodium by 4 to 6 mEq/L (4 to 6 mmol/L) using hypertonic saline is indicated",
    "MSD's 4 to 6 contains ESE's 5."),
  msdNa("fluids.sodium.laterDayLimit", "not-found", "", "MSD gives an hourly limit (0.5 mmol/L/h) after the first hours, not a daily one."),

  // --- Infusate sodium (primary: MSD hyponatraemia calculator) ---
  hyp("fluids.sodium.nacl3", "agrees", "pH 5.0 (4.5 TO 7.0) mEq/L SODIUM 513 CHLORIDE 513"),
  hyp("fluids.sodium.nacl5", "partly", "pH 5.0 (4.5 TO 7.0) mEq/L SODIUM 856 CHLORIDE 856",
    "Baxter prints 856, MSD 855; 50 g/L divided by 58.44 g/mol is 855.6. A rounding difference only."),
  { ...lr("fluids.sodium.ringerLactateCations", "agrees", "Electrolytes (mEq/liter): Na+ 130; K+ 4; Ca++ 3; Cl– 110; Lactate 28",
    "Sodium plus potassium, as the MSD calculator counts infusate cations."), adds: [130, 4] },

  // --- Thrombolysis windows (primary: US labels and AHA 2026) ---
  smpc("ivt.guidelineWindowH", "agrees", "Thrombolytic treatment of acute ischaemic stroke (AIS) within 4.5 hours from last known well"),
  smpc("ivt.alteplaseSurgeryTraumaMonths", "agrees", "major surgery or significant trauma in past 3 months",
    "Same 3 months; the UK SmPC covers any major surgery or significant trauma, the US label intracranial or intraspinal surgery or serious head trauma."),
];

/** Values a second source contradicts, or only partly supports. Shown as open flags. */
export function secondSourceFlags(): SecondCheck[] {
  return SECOND_CHECKS.filter((c) => c.verdict === "disagrees" || c.verdict === "partly");
}

export function secondCheckFor(path: string): SecondCheck | undefined {
  return SECOND_CHECKS.find((c) => c.path === path);
}
