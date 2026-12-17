import { ValidationError, type CalculatorSpec, type Warning } from "../../../core/types.js";
import { K } from "../constants.js";
import { buildResult, num } from "../../../core/validate.js";

/*
 * Thrombolysis checklist for acute ischaemic stroke. Covers what we could read word for word: the
 * contraindications in section 4 of the US Activase and TNKase labels, their time windows, and the
 * 2026 AHA/ASA guideline's time windows and non-disabling-deficit advice from the AHA's own summary.
 * The guideline's full contraindication table (blood pressure, glucose, platelets, coagulation,
 * anticoagulant timing and others) was not readable to us, so this checklist does not decide those.
 */

const AGENTS = ["alteplase (Activase)", "tenecteplase (TNKase)"] as const;
const TPA = "activase-label-2022";
const TNK = "tnkase-label-2025";
const AHA = "aha-2026-ais-top-things";

interface Input {
  agent: typeof AGENTS[number];
  hoursSinceLastKnownWell?: number;
  unknownOnset?: boolean;
  disablingDeficit: boolean;
  intracranialHaemorrhage: boolean;
  subarachnoidHaemorrhage: boolean;
  activeInternalBleeding: boolean;
  monthsSinceSurgeryOrHeadTrauma?: number;
  intracranialCondition: boolean;
  bleedingDiathesis: boolean;
  severeUncontrolledHypertension: boolean;
}

export const ivtChecklist: CalculatorSpec<Input> = {
  id: "thrombolysis-checklist", version: "1.0.0", name: "Thrombolysis checklist (acute ischaemic stroke)", category: "stroke",
  summary: "Checks the label contraindications of alteplase or tenecteplase and where the patient sits against the label and 2026 AHA/ASA time windows. It does not cover the guideline's blood pressure, laboratory or anticoagulant criteria.",
  inputs: [
    { name: "agent", label: "Thrombolytic", type: "enum", options: AGENTS, description: "The drug whose label to check." },
    { name: "hoursSinceLastKnownWell", label: "Time since last known well", type: "number", unit: "h", min: 0, max: 72, optional: true,
      description: "Hours from when the patient was last known to be well. Leave blank if the onset time is unknown." },
    { name: "unknownOnset", label: "Onset time unknown (e.g. wake-up stroke)", type: "boolean", optional: true, description: "The time of onset or last known well cannot be established." },
    { name: "disablingDeficit", label: "Disabling deficit", type: "boolean", description: "The stroke deficit would be disabling if it persisted, judged by the treating clinician." },
    { name: "intracranialHaemorrhage", label: "Intracranial haemorrhage now", type: "boolean", description: "Current intracranial haemorrhage on imaging." },
    { name: "subarachnoidHaemorrhage", label: "Subarachnoid haemorrhage", type: "boolean", description: "Subarachnoid haemorrhage." },
    { name: "activeInternalBleeding", label: "Active internal bleeding", type: "boolean", description: "Active internal bleeding." },
    { name: "monthsSinceSurgeryOrHeadTrauma", label: "Months since intracranial or intraspinal surgery or serious head trauma", type: "number", unit: "months", min: 0, max: 600, optional: true,
      description: "Leave blank if none." },
    { name: "intracranialCondition", label: "Intracranial condition that raises bleeding risk", type: "boolean", description: "For example intracranial neoplasm, arteriovenous malformation or aneurysm." },
    { name: "bleedingDiathesis", label: "Bleeding diathesis", type: "boolean", description: "Known bleeding diathesis." },
    { name: "severeUncontrolledHypertension", label: "Severe uncontrolled hypertension now", type: "boolean", description: "Current severe uncontrolled hypertension." },
  ],
  citations: [TPA, TNK, AHA, "aha-2026-ais"], knowledgeBase: ["ivt"],
  limitations: [
    "Not a full eligibility check. The 2026 AHA/ASA guideline's contraindication table (blood pressure before treatment, glucose, platelets, coagulation tests, anticoagulant timing, recent stroke, gastrointestinal bleeding and others) was not readable to us and is not applied here.",
    "The US labels give 3 hours; the 2026 AHA/ASA guideline supports either drug up to 4.5 hours, and selected patients up to 9 hours or with unknown onset only with advanced imaging. Local licences and protocols differ.",
    "Imaging, the disabling-deficit judgement and the final decision belong to the treating stroke team.",
  ],
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute(i) {
    const k = K.ivt;
    const tnk = i.agent === AGENTS[1];
    const label = tnk ? TNK : TPA;
    if (i.hoursSinceLastKnownWell === undefined && i.unknownOnset !== true)
      throw new ValidationError("hoursSinceLastKnownWell", "give the hours since last known well, or tick onset time unknown");
    if (i.hoursSinceLastKnownWell !== undefined && i.unknownOnset === true)
      throw new ValidationError("unknownOnset", "give either the hours since last known well or onset unknown, not both");

    const found: string[] = [];
    const warnings: Warning[] = [];
    if (i.intracranialHaemorrhage) found.push(tnk ? "active intracranial haemorrhage" : "current intracranial haemorrhage");
    if (i.subarachnoidHaemorrhage) found.push(tnk ? "subarachnoid haemorrhage (an intracranial haemorrhage)" : "subarachnoid haemorrhage");
    if (i.activeInternalBleeding) found.push("active internal bleeding");
    const sxMonths = tnk ? k.tenecteplaseSurgeryTraumaMonths.value : k.alteplaseSurgeryTraumaMonths.value;
    const m = i.monthsSinceSurgeryOrHeadTrauma;
    if (m !== undefined && m < sxMonths) found.push(`intracranial or intraspinal surgery or ${tnk ? "" : "serious head "}trauma within ${sxMonths} months`);
    if (tnk && m !== undefined && m >= sxMonths && m < k.alteplaseSurgeryTraumaMonths.value)
      warnings.push({ severity: "caution", code: "surgery-trauma-2-to-3-months",
        message: `Surgery or head trauma ${m} months ago: outside the TNKase label's ${sxMonths}-month window but inside the Activase label's ${k.alteplaseSurgeryTraumaMonths.value}-month window. Check the guideline and discuss with the stroke team.` });
    if (i.intracranialCondition) found.push("intracranial condition that may increase the risk of bleeding");
    if (i.bleedingDiathesis) found.push("bleeding diathesis");
    if (i.severeUncontrolledHypertension) found.push("current severe uncontrolled hypertension");

    const interpretation: string[] = [];
    let labelVerdict: string;
    if (found.length) {
      labelVerdict = `Contraindicated by the ${tnk ? "TNKase" : "Activase"} label: ${found.join("; ")}.`;
      warnings.unshift({ severity: "danger", code: "label-contraindication", message: labelVerdict });
    } else labelVerdict = `No ${tnk ? "TNKase" : "Activase"} label contraindication ticked. Check the guideline's full list before treating.`;
    interpretation.push(labelVerdict);

    const lw = tnk ? k.tenecteplaseLabelWindowH.value : k.alteplaseLabelWindowH.value;
    let windowText: string;
    const h = i.hoursSinceLastKnownWell;
    if (h === undefined) {
      windowText = `Onset unknown: outside the label window. The 2026 AHA/ASA guideline supports thrombolysis for selected patients with unknown onset only with advanced imaging criteria.`;
      warnings.push({ severity: "caution", code: "unknown-onset-imaging", message: "Unknown onset: thrombolysis only for selected patients meeting advanced imaging criteria (2026 AHA/ASA guideline)." });
    } else if (h <= lw) {
      windowText = `${h} h since last known well: within the ${lw}-hour label window and the ${k.guidelineWindowH.value}-hour guideline window.`;
    } else if (h <= k.guidelineWindowH.value) {
      windowText = `${h} h since last known well: past the ${lw}-hour US label window, inside the ${k.guidelineWindowH.value}-hour window in which the 2026 AHA/ASA guideline supports either drug.`;
      warnings.push({ severity: "info", code: "beyond-label-window", message: `Past the ${lw}-hour US label window; within the guideline's ${k.guidelineWindowH.value}-hour window. Follow the local licence and protocol.` });
    } else if (h <= k.extendedWindowH.value) {
      windowText = `${h} h since last known well: in the ${k.guidelineWindowH.value} to ${k.extendedWindowH.value}-hour extended window, for selected patients with advanced imaging criteria only (2026 AHA/ASA guideline).`;
      warnings.push({ severity: "caution", code: "extended-window-imaging", message: `${k.guidelineWindowH.value} to ${k.extendedWindowH.value} hours: thrombolysis only for selected patients meeting advanced imaging criteria.` });
    } else {
      windowText = `${h} h since last known well: beyond the ${k.extendedWindowH.value}-hour extended thrombolysis window in the 2026 AHA/ASA guideline.`;
      warnings.push({ severity: "danger", code: "beyond-extended-window", message: `More than ${k.extendedWindowH.value} hours since last known well: outside every thrombolysis window this checklist knows.` });
    }
    interpretation.push(windowText);

    if (!i.disablingDeficit) {
      warnings.push({ severity: "caution", code: "non-disabling",
        message: "Non-disabling deficit: the 2026 AHA/ASA guideline says trials have failed to show benefit from thrombolysis and prefers dual antiplatelet therapy." });
      interpretation.push("Non-disabling deficit: dual antiplatelet therapy is preferred over thrombolysis (2026 AHA/ASA guideline).");
    }
    warnings.push({ severity: "info", code: "guideline-criteria-not-checked",
      message: "Blood pressure before treatment, glucose, platelets, coagulation tests, anticoagulant timing, recent stroke and gastrointestinal bleeding are not checked here. Apply the guideline's contraindication table." });

    return buildResult(this, {
      labelCheck: { label: "Label contraindications", value: found.length ? `${found.length} found` : "None ticked", citations: [label] },
      window: { label: "Time window", value: windowText, citations: [label, AHA] },
      labelWindowH: num("Label time window", lw, "h", [label], 1),
      guidelineWindowH: num("Guideline time window (either drug)", k.guidelineWindowH.value, "h", [AHA], 1),
    }, interpretation, warnings);
  },
};
