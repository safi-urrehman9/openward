import type { SourcedConstant } from "../../core/types.js";

/**
 * Thrombolysis checklist knowledge base. Label time windows and surgery/trauma windows from the US
 * Activase and TNKase labels (section 2.1 and 4); the 4.5 h and 4.5-9 h guideline windows from the
 * AHA's own summary of the 2026 AIS guideline. Pinned by hand in test/source-pins.ts.
 */
const c = (value: number, unit: string, citation: string, locator: string, note?: string): SourcedConstant =>
  ({ value, unit, citation, locator, ...(note ? { note } : {}) });

const TPA = "activase-label-2022";
const TNK = "tnkase-label-2025";
const AHA = "aha-2026-ais-top-things";

export const IVT_KB = {
  alteplaseLabelWindowH: c(3, "h", TPA, "2.1 Administer as soon as possible but within 3 hours after onset of symptoms"),
  tenecteplaseLabelWindowH: c(3, "h", TNK, "2.1 Initiate treatment as soon as possible and within 3 hours after the onset of stroke symptoms"),
  guidelineWindowH: c(4.5, "h", AHA, "Either alteplase or tenecteplase in the 4.5-hour thrombolytic treatment window"),
  extendedWindowH: c(9, "h", AHA, "Extended window: unknown onset or 4.5-9 hours from onset, with advanced imaging criteria"),
  alteplaseSurgeryTraumaMonths: c(3, "months", TPA, "4.1 Recent (within 3 months) intracranial or intraspinal surgery or serious head trauma"),
  tenecteplaseSurgeryTraumaMonths: c(2, "months", TNK, "4 Intracranial or intraspinal surgery or trauma within 2 months"),
};
