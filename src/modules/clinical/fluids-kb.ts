import type { SourcedConstant } from "../../core/types.js";

/**
 * Fluids and electrolytes knowledge base (Parity 2). Every number here has a hand-typed pin in
 * test/source-pins.ts with the source's words. Values marked "derived" in the pins are arithmetic
 * on sourced values (e.g. 0.45% saline = half of 154 mmol/L), not read from a source.
 */
const c = (value: number, unit: string, citation: string, locator: string, note?: string): SourcedConstant =>
  ({ value, unit, citation, locator, ...(note ? { note } : {}) });

const NG29 = "nice-ng29-iv-fluids-children";
const CG174 = "nice-cg174-iv-fluids-adults";
const MSF = "msf-cg-burns";
const NA = "msd-hyponatremia-calc";
const WD = "msd-water-deficit-calc";
const SP = "spasovski-2014-hyponatraemia";
const MHN = "msd-hyponatremia-page";
const MHR = "msd-hypernatremia-page";
const KCL = "pfizer-kcl-concentrate";

export const FLUIDS_KB = {
  maintenance: {
    /** NG29 1.4.1 Holliday-Segar, children (not neonates). */
    childFirst10MlPerKgDay: c(100, "ml/kg/day", NG29, "1.4.1 100 ml/kg/day for the first 10 kg"),
    childNext10MlPerKgDay: c(50, "ml/kg/day", NG29, "1.4.1 50 ml/kg/day for the next 10 kg"),
    childOver20MlPerKgDay: c(20, "ml/kg/day", NG29, "1.4.1 20 ml/kg/day for the weight over 20 kg"),
    maleRarelyAboveMl: c(2500, "ml/day", NG29, "1.4.1 males rarely need more than 2,500 ml"),
    femaleRarelyAboveMl: c(2000, "ml/day", NG29, "1.4.1 females rarely need more than 2,000 ml"),
    restrictLowFraction: c(50, "%", NG29, "1.4.9 restrict to 50% to 80% of routine maintenance if at risk of water retention (non-osmotic ADH)"),
    restrictHighFraction: c(80, "%", NG29, "1.4.9 restrict to 50% to 80% of routine maintenance"),
    /** NG29 1.4.2 term neonates, ml/kg/day ranges by day of life. */
    neonate: {
      day1Low: c(50, "ml/kg/day", NG29, "1.4.2 birth to day 1: 50-60 ml/kg/day"),
      day1High: c(60, "ml/kg/day", NG29, "1.4.2 birth to day 1: 50-60 ml/kg/day"),
      day2Low: c(70, "ml/kg/day", NG29, "1.4.2 day 2: 70-80 ml/kg/day"),
      day2High: c(80, "ml/kg/day", NG29, "1.4.2 day 2: 70-80 ml/kg/day"),
      day3Low: c(80, "ml/kg/day", NG29, "1.4.2 day 3: 80-100 ml/kg/day"),
      day3High: c(100, "ml/kg/day", NG29, "1.4.2 day 3: 80-100 ml/kg/day"),
      day4Low: c(100, "ml/kg/day", NG29, "1.4.2 day 4: 100-120 ml/kg/day"),
      day4High: c(120, "ml/kg/day", NG29, "1.4.2 day 4: 100-120 ml/kg/day"),
      day5to28Low: c(120, "ml/kg/day", NG29, "1.4.2 days 5-28: 120-150 ml/kg/day"),
      day5to28High: c(150, "ml/kg/day", NG29, "1.4.2 days 5-28: 120-150 ml/kg/day"),
    },
    /** CG174 1.4.1 adults. */
    adultWaterLow: c(25, "ml/kg/day", CG174, "1.4.1 25-30 ml/kg/day of water"),
    adultWaterHigh: c(30, "ml/kg/day", CG174, "1.4.1 25-30 ml/kg/day of water"),
    adultElectrolyteMmolPerKgDay: c(1, "mmol/kg/day", CG174, "1.4.1 approximately 1 mmol/kg/day of potassium, sodium and chloride"),
    adultGlucoseLowG: c(50, "g/day", CG174, "1.4.1 approximately 50-100 g/day of glucose"),
    adultGlucoseHighG: c(100, "g/day", CG174, "1.4.1 approximately 50-100 g/day of glucose"),
  },
  burns: {
    /** MSF Clinical guidelines, Burns (Aug 2022), first 48 hours table. */
    rlMlPerKgPctPerPeriod: c(2, "ml/kg/%BSA", MSF, "H0-H8 and H8-H24: 2 ml/kg x % BSA of RL (each period)"),
    inhalationElectricalFirst8h: c(3, "ml/kg/%BSA", MSF, "inhalation or electrical burns: increase by 50% (3 ml/kg x % BSA for the first 8 hours)"),
    bsaCalcCap: c(50, "%BSA", MSF, "For burns > 50% BSA, limit the calculation to 50% BSA"),
    childAgeCutoff: c(12, "years", MSF, "Children < 12 years / children >= 12 years and adults"),
    adultDay2MlPerKg: c(40, "ml/kg", MSF, "H24-H48 adults: 40 ml/kg RL minus oral fluids"),
    childMaintFirst10: c(4, "ml/kg/h", MSF, "maintenance: 4 ml/kg/h for the first 10 kg"),
    childMaintNext10: c(2, "ml/kg/h", MSF, "+ 2 ml/kg/h for the next 10 kg"),
    childMaintOver20: c(1, "ml/kg/h", MSF, "+ 1 ml/kg/h for each additional kg (> 20 kg and up to 30 kg)"),
    childMaintWeightCap: c(30, "kg", MSF, "each additional kg (> 20 kg and up to 30 kg)"),
    severeChildPct: c(10, "%BSA", MSF, "severe burn: > 10% BSA in children"),
    severeAdultPct: c(15, "%BSA", MSF, "severe burn: > 15% BSA in adults"),
    /** ABA 2023 CPG (abstract): starting estimate for adults with burns >= 20% TBSA. */
    abaStartMlPerKgPct: c(2, "ml/kg/%TBSA", "cartotto-2023-aba-burn-resus", "abstract: start at 2 mL/kg/%TBSA"),
    abaThresholdPct: c(20, "%TBSA", "cartotto-2023-aba-burn-resus", "abstract: adults with burns >= 20% TBSA"),
  },
  /** MSF Burns, Lund-Browder table; % BSA per region (per side where sided), columns <1, 1-4, 5-9, 10-15, adult. */
  lundBrowder: {
    head: [c(19, "%", MSF, "Lund-Browder: head <1 y"), c(17, "%", MSF, "head 1-4 y"), c(13, "%", MSF, "head 5-9 y"), c(10, "%", MSF, "head 10-15 y"), c(7, "%", MSF, "head adult")],
    thigh: [c(5.5, "%", MSF, "each thigh <1 y"), c(6.5, "%", MSF, "each thigh 1-4 y"), c(8.5, "%", MSF, "each thigh 5-9 y"), c(8.5, "%", MSF, "each thigh 10-15 y"), c(9.5, "%", MSF, "each thigh adult")],
    leg: [c(5, "%", MSF, "each leg <1 y"), c(5, "%", MSF, "each leg 1-4 y"), c(5.5, "%", MSF, "each leg 5-9 y"), c(6, "%", MSF, "each leg 10-15 y"), c(7, "%", MSF, "each leg adult")],
    neck: c(2, "%", MSF, "neck, all ages"),
    anteriorTrunk: c(13, "%", MSF, "anterior trunk, all ages"),
    posteriorTrunk: c(13, "%", MSF, "posterior trunk, all ages"),
    buttock: c(2.5, "%", MSF, "each buttock, all ages"),
    perineum: c(1, "%", MSF, "perineum/genitalia, all ages"),
    upperArm: c(4, "%", MSF, "each upper arm, all ages"),
    lowerArm: c(3, "%", MSF, "each lower arm, all ages"),
    hand: c(2.5, "%", MSF, "each hand, all ages"),
    foot: c(3.5, "%", MSF, "each foot, all ages"),
  },
  sodium: {
    /** MSD hyponatremia correction calculator (Adrogue-Madias): infusate cation content, mmol/L. */
    nacl5: c(855, "mmol/L", NA, "5% NaCl (855)"),
    nacl3: c(513, "mmol/L", NA, "3% NaCl (513)"),
    nacl09: c(154, "mmol/L", NA, "0.9% NaCl (154)"),
    ringerLactateCations: c(134, "mmol/L", NA, "Ringer lactate (134), K 4 mEq/L included"),
    nacl045: c(77, "mmol/L", NA, "derived: half of 0.9% NaCl (154)"),
    dextrose5: c(0, "mmol/L", NA, "derived: 5% dextrose contains no sodium or potassium"),
    /** Total body water fractions on the MSD calculator. */
    tbwChild: c(0.6, "", NA, "Child 0.6"),
    tbwAdultMale: c(0.6, "", NA, "Adult Male 0.6"),
    tbwAdultFemale: c(0.5, "", NA, "Adult Female 0.5"),
    tbwElderlyMale: c(0.5, "", NA, "Elderly Male 0.5"),
    tbwElderlyFemale: c(0.45, "", NA, "Elderly Female 0.45"),
    /** Spasovski 2014 (ESE/ESICM/ERA-EDTA) severity and limits. */
    mildLow: c(130, "mmol/L", SP, "6.1.1 mild: 130-135 mmol/l"),
    moderateLow: c(125, "mmol/L", SP, "6.1.1 moderate: 125-129 mmol/l; profound: <125 mmol/l"),
    upperNormal: c(135, "mmol/L", SP, "6.1.1 mild: 130-135 mmol/l"),
    firstDayLimit: c(10, "mmol/L per 24 h", SP, "7.1.2.4 limit the increase to 10 mmol/l in the first 24 h"),
    laterDayLimit: c(8, "mmol/L per 24 h", SP, "7.1.2.4 and 8 mmol/l during every 24 h thereafter until 130 mmol/l"),
    bolus3pctMl: c(150, "ml", SP, "7.1.1.1 150 ml 3% hypertonic saline over 20 min"),
    bolus3pctMin: c(20, "min", SP, "7.1.1.1 over 20 min"),
    bolusTargetRise: c(5, "mmol/L", SP, "7.1.1.3 until a 5 mmol/l increase in serum sodium"),
    msdFirstDayLimit: c(8, "mmol/L per 24 h", MHN, "no more than 8 mEq/L in the first 24 h"),
    msdBolusMl: c(100, "ml", MHN, "giving 100 mL of hypertonic saline IV over 15 minutes"),
    msdBolusMin: c(15, "min", MHN, "giving 100 mL of hypertonic saline IV over 15 minutes"),
  },
  waterDeficit: {
    maleUnder65: c(0.6, "", WD, "Male <65 years 0.6"),
    male65Plus: c(0.5, "", WD, "Male >=65 years 0.5"),
    femaleUnder18: c(0.6, "", WD, "Female <18 years 0.6"),
    female18to65: c(0.5, "", WD, "Female 18-65 years 0.5"),
    female65Plus: c(0.45, "", WD, "Female >=65 years 0.45"),
    acuteHours: c(24, "h", MHR, "occurred within the last 24 hours should be corrected over the next 24 hours"),
    chronicHours: c(48, "h", MHR, "chronic or of unknown duration should be corrected over 48 hours"),
    maxOsmolalityFallPerHour: c(0.5, "mOsm/L/h", MHR, "serum osmolality should be lowered at a rate of no faster than 0.5 mOsm/L/hour"),
  },
  potassium: {
    /** Potassium Chloride for Injection Concentrate, USP (Pfizer/Hospira), Dosage and Administration. */
    routineMaxRate: c(10, "mmol/h", KCL, "serum potassium greater than 2.5 mEq/L: up to 10 mEq/hour"),
    routineMaxConc: c(40, "mmol/L", KCL, "concentration up to 40 mEq/L"),
    routineMaxDay: c(200, "mmol/24 h", KCL, "The 24-hour total dose should not exceed 200 mEq"),
    routineThreshold: c(2.5, "mmol/L", KCL, "serum potassium greater than 2.5 mEq/L"),
    urgentThreshold: c(2, "mmol/L", KCL, "less than 2.0 mEq/L with ECG changes and/or muscle paralysis"),
    urgentMaxRate: c(40, "mmol/h", KCL, "up to 40 mEq/hour, very cautiously"),
    urgentMaxDay: c(400, "mmol/24 h", KCL, "as much as 400 mEq over a 24-hour period"),
  },
} as const;
