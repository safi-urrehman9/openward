import type { SourcedConstant } from "../../core/types.js";

/**
 * ICP osmotherapy knowledge base: mannitol dose and administration from the US mannitol 20% label
 * (ICU Medical, DailyMed), and the safety ranges of the Neurocritical Care Society 2020 cerebral
 * oedema guideline (Cook 2020). Neither source gives a hypertonic saline dose for ICP, so none is held.
 */
const c = (value: number, unit: string, citation: string, locator: string, note?: string): SourcedConstant =>
  ({ value, unit, citation, locator, ...(note ? { note } : {}) });

const LBL = "mannitol-20-label";
const NCS = "cook-2020-ncs-cerebral-edema";

export const ICP_KB = {
  mannitolGPerKg: c(0.25, "g/kg", LBL, "2.2 maximum reduction in intracranial pressure can be achieved with a dose of 0.25 gram/kg"),
  mannitolGPerMl: c(0.2, "g/mL", LBL, "3 Injection: 20% (0.2 grams/mL)"),
  mannitolMinInfusionMin: c(30, "min", LBL, "2.2 as an intravenous infusion over at least 30 minutes"),
  mannitolRepeatMinH: c(6, "h", LBL, "2.2 may be repeated every six to eight hours"),
  mannitolRepeatMaxH: c(8, "h", LBL, "2.2 may be repeated every six to eight hours"),
  sodiumUpperLow: c(155, "mmol/L", NCS, "Safety recommendation 1: an upper serum sodium range of 155-160 mEq/L may be reasonable"),
  sodiumUpperHigh: c(160, "mmol/L", NCS, "Safety recommendation 1: upper serum sodium range of 155-160 mEq/L"),
  chlorideUpperLow: c(110, "mmol/L", NCS, "Safety recommendation 1: serum chloride range of 110-115 mEq/L"),
  chlorideUpperHigh: c(115, "mmol/L", NCS, "Safety recommendation 1: serum chloride range of 110-115 mEq/L"),
  osmGapPractice: c(20, "mOsm/kg", NCS, "Mannitol recommendation 2: a gap of 20 mOsm/kg has been used in practice; no evidence supports it"),
  osmGapMannitolCorrelated: c(55, "mOsm/kg", NCS, "Mannitol recommendation 2: one study found a gap of 55 mOsm/kg or higher most correlated with serum mannitol"),
  osmolarityCommon: c(320, "mOsm/L", NCS, "Mannitol rationale: a serum osmolarity of 320 is commonly used, but recent studies show it does not affect AKI incidence"),
};
