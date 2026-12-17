export * from "./calc.js";

export { ANTIBIOTIC_GUIDE, GUIDE_CITATION, GUIDE_VERSION, NOT_CHECKED_WARNING, CHECKED_NOTE, searchGuide, renderRow } from "./modules/clinical/guides/antibiotics.js";
export type { GuideRow, DrugLine, Option as GuideOption } from "./modules/clinical/guides/antibiotics.js";

export { generate as generateEcg, leadsFromDipole, LIMB_LEADS, RHYTHMS } from "./modules/clinical/ecg/generator.js";
export type { EcgParams, Trace as EcgTrace, Lead, Rhythm } from "./modules/clinical/ecg/generator.js";
export { readEcg, RHYTHM_NAMES } from "./modules/clinical/ecg/reader.js";
export type { Reading as EcgReading } from "./modules/clinical/ecg/reader.js";
export { layoutPaper } from "./modules/clinical/ecg/render.js";
export type { Paper as EcgPaper } from "./modules/clinical/ecg/render.js";
export { ECG_CASES, getEcgCase, qtForQtc } from "./modules/clinical/ecg/cases.js";
export type { EcgCase } from "./modules/clinical/ecg/cases.js";
export { describeStrip, ECG_SOURCES, ECG_LIMITS } from "./modules/clinical/ecg/describe.js";
export { NEURO_CASES, getNeuroCase, stepAnswer, checkStep, caseResult, resolvedInput, caseCitations, renderCase } from "./modules/clinical/cases/neuro.js";
export type { NeuroCase, CaseStep, StepAnswer, Evidence } from "./modules/clinical/cases/neuro.js";
export { SECOND_CHECKS, SECOND_CITATIONS, secondSourceFlags, secondCheckFor } from "./modules/clinical/second-source.js";
export type { SecondCheck, SecondVerdict } from "./modules/clinical/second-source.js";
export { DRUGS, DRUG_NOTE, HELD_NOTE, drugFamily, FAMILY_ORDER, getDrug, searchDrugs, formatDose, isHeld, statusLabel, factCounts, renderDrug } from "./modules/clinical/drugs/index.js";
export type { DrugPage, DoseFact, DoseValue, FactStatus, FactSource, DrugCitation } from "./modules/clinical/drugs/index.js";
