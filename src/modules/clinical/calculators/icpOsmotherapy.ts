import type { CalculatorSpec, Warning } from "../../../core/types.js";
import { K } from "../constants.js";
import { buildResult, num, round } from "../../../core/validate.js";

/*
 * ICP osmotherapy: the mannitol dose from the US mannitol 20% label, the Neurocritical Care Society
 * 2020 choice of agent by condition, and its sodium, chloride and osmolar-gap safety ranges.
 * No hypertonic saline dose is given: neither source gives one for ICP.
 */

const LBL = "mannitol-20-label";
const NCS = "cook-2020-ncs-cerebral-edema";

const CONDITIONS = [
  "traumatic brain injury",
  "acute ischaemic stroke",
  "intracerebral haemorrhage",
  "subarachnoid haemorrhage",
  "hepatic encephalopathy or liver failure",
  "bacterial meningitis",
  "other or not sure",
] as const;

/** NCS 2020 agent suggestion by condition, in our words, with the recommendation it comes from. */
const AGENT: Record<typeof CONDITIONS[number], string> = {
  "traumatic brain injury": "NCS 2020 suggests hypertonic saline over mannitol for the initial management of raised ICP or cerebral oedema in TBI, with mannitol as an effective alternative when hypertonic saline cannot be given. Neither is expected to improve neurological outcome.",
  "acute ischaemic stroke": "NCS 2020 suggests either hypertonic saline or mannitol for raised ICP or cerebral oedema after ischaemic stroke, hypertonic saline if mannitol has not worked, and suggests against prophylactic scheduled mannitol.",
  "intracerebral haemorrhage": "NCS 2020 suggests hypertonic saline over mannitol for raised ICP or cerebral oedema in intracerebral haemorrhage, by bolus or to a sodium target.",
  "subarachnoid haemorrhage": "NCS 2020 suggests symptom-based bolus doses of hypertonic saline rather than dosing to a sodium target in subarachnoid haemorrhage.",
  "hepatic encephalopathy or liver failure": "NCS 2020 suggests either hypertonic saline or mannitol for raised ICP or cerebral oedema in hepatic encephalopathy.",
  "bacterial meningitis": "NCS 2020 found insufficient evidence to say whether hypertonic saline or mannitol works better in bacterial meningitis.",
  "other or not sure": "NCS 2020 gives agent advice for TBI, ischaemic stroke, intracerebral and subarachnoid haemorrhage, hepatic encephalopathy and bacterial meningitis only.",
};

interface Input {
  weightKg: number;
  condition: typeof CONDITIONS[number];
  serumSodium?: number;
  serumChloride?: number;
  osmolarGap?: number;
  serumOsmolarity?: number;
}

export const icpOsmotherapy: CalculatorSpec<Input> = {
  id: "icp-osmotherapy", version: "1.0.0", name: "ICP osmotherapy (mannitol dose and hyperosmolar safety checks)", category: "neurology",
  summary: "Mannitol 20% dose for raised intracranial pressure from the US label, the Neurocritical Care Society 2020 choice between mannitol and hypertonic saline by condition, and its sodium, chloride and osmolar-gap safety ranges.",
  inputs: [
    { name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 3, max: 300, description: "Body weight." },
    { name: "condition", label: "Cause of raised ICP or cerebral oedema", type: "enum", options: CONDITIONS, description: "Picks the Neurocritical Care Society 2020 advice on which agent to use." },
    { name: "serumSodium", label: "Serum sodium", type: "number", unit: "mmol/L", min: 100, max: 200, optional: true, description: "Latest serum sodium, for the hypertonic saline safety range." },
    { name: "serumChloride", label: "Serum chloride", type: "number", unit: "mmol/L", min: 60, max: 160, optional: true, description: "Latest serum chloride, for the hypertonic saline safety range." },
    { name: "osmolarGap", label: "Osmolar gap", type: "number", unit: "mOsm/kg", min: -30, max: 200, optional: true, description: "Measured minus calculated osmolality (use the osmolal gap calculator), for mannitol monitoring." },
    { name: "serumOsmolarity", label: "Serum osmolality", type: "number", unit: "mOsm/kg", min: 230, max: 450, optional: true, description: "Measured serum osmolality, if known." },
  ],
  citations: [LBL, NCS], knowledgeBase: ["icp"],
  limitations: [
    "Mannitol dose is the label's single dose for ICP. The label notes that studies have not defined the optimal dose in children.",
    "No hypertonic saline dose is given: neither the label nor the NCS 2020 guideline sets one for ICP. Use the local protocol for the concentration, volume and line.",
    "The NCS 2020 recommendations are conditional and based on low or very low quality evidence.",
    "Osmotherapy treats raised ICP while the cause is addressed; it is not a substitute for neurosurgical or critical care assessment.",
  ],
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute(i) {
    const k = K.icp;
    const g = k.mannitolGPerKg.value * i.weightKg;
    const ml = g / k.mannitolGPerMl.value;
    const warnings: Warning[] = [];
    const interpretation: string[] = [
      `Mannitol 20%: ${round(g, 1)} g (${round(ml)} mL) IV over at least ${k.mannitolMinInfusionMin.value} minutes; may be repeated every ${k.mannitolRepeatMinH.value} to ${k.mannitolRepeatMaxH.value} hours (label).`,
      AGENT[i.condition],
    ];
    warnings.push({ severity: "info", code: "mannitol-filter",
      message: "Mannitol label: give through an administration set with a final in-line filter (crystals can form), preferably into a large central vein. Contraindicated in anuria, severe hypovolaemia, pulmonary oedema or vascular congestion, and active intracranial bleeding except during craniotomy." });

    if (i.serumSodium !== undefined) {
      if (i.serumSodium > k.sodiumUpperHigh.value)
        warnings.push({ severity: "danger", code: "sodium-above-160", message: `Sodium ${i.serumSodium} mmol/L is above the ${k.sodiumUpperLow.value}-${k.sodiumUpperHigh.value} upper range NCS 2020 suggests to lower the risk of acute kidney injury with hypertonic saline.` });
      else if (i.serumSodium >= k.sodiumUpperLow.value)
        warnings.push({ severity: "caution", code: "sodium-in-upper-range", message: `Sodium ${i.serumSodium} mmol/L is within the ${k.sodiumUpperLow.value}-${k.sodiumUpperHigh.value} upper range NCS 2020 suggests for hypertonic saline; further rises raise the risk of acute kidney injury.` });
    }
    if (i.serumChloride !== undefined) {
      if (i.serumChloride > k.chlorideUpperHigh.value)
        warnings.push({ severity: "danger", code: "chloride-above-115", message: `Chloride ${i.serumChloride} mmol/L is above the ${k.chlorideUpperLow.value}-${k.chlorideUpperHigh.value} range NCS 2020 suggests to lower the risk of acute kidney injury.` });
      else if (i.serumChloride >= k.chlorideUpperLow.value)
        warnings.push({ severity: "caution", code: "chloride-in-upper-range", message: `Chloride ${i.serumChloride} mmol/L is within the ${k.chlorideUpperLow.value}-${k.chlorideUpperHigh.value} range NCS 2020 suggests as an upper limit.` });
    }
    if (i.osmolarGap !== undefined) {
      if (i.osmolarGap >= k.osmGapMannitolCorrelated.value)
        warnings.push({ severity: "caution", code: "osm-gap-55", message: `Osmolar gap ${i.osmolarGap} mOsm/kg: NCS 2020 cites a study in which a gap of ${k.osmGapMannitolCorrelated.value} or more correlated best with high serum mannitol. Check renal function before another dose.` });
      else if (i.osmolarGap >= k.osmGapPractice.value)
        warnings.push({ severity: "info", code: "osm-gap-20", message: `Osmolar gap ${i.osmolarGap} mOsm/kg: a gap of ${k.osmGapPractice.value} is used in practice as a mannitol limit, but NCS 2020 found no evidence for it and sets no cut-off.` });
    }
    if (i.serumOsmolarity !== undefined && i.serumOsmolarity > k.osmolarityCommon.value)
      warnings.push({ severity: "info", code: "osmolarity-320", message: `Osmolality above ${k.osmolarityCommon.value}: a common threshold, but NCS 2020 notes recent studies found it does not change the rate of kidney injury and suggests following the osmolar gap instead.` });
    warnings.push({ severity: "info", code: "monitor-renal", message: "NCS 2020: monitor renal function closely with either agent, and sodium and chloride with hypertonic saline." });

    return buildResult(this, {
      mannitolG: num("Mannitol dose", g, "g", [LBL], 1),
      mannitolMl: num("Mannitol 20% volume", ml, "mL", [LBL], 0),
      infusionMin: num("Infuse over at least", k.mannitolMinInfusionMin.value, "min", [LBL], 0),
      agentAdvice: { label: "Agent (NCS 2020)", value: AGENT[i.condition], citations: [NCS] },
    }, interpretation, warnings);
  },
};
