import type { CalculatorSpec, Output, Warning } from "../../../core/types.js";
import { K } from "../constants.js";
import { buildResult, num } from "../../../core/validate.js";

export interface SnakeInput {
  syndrome: "neurotoxic" | "vasculotoxic";
  kraitConfirmed?: boolean;
  regimen?: "low-dose-infusion" | "high-dose-bolus";
  species?: "russell" | "saw-scaled" | "unknown";
  weightKg: number;
  isChild: boolean;
}

const G = "goi-stg-snakebite-2017";

export const snakebite: CalculatorSpec<SnakeInput> = {
  id: "snakebite-asv", version: "1.1.0", name: "Snake bite ASV protocol (Government of India STG 2017)", category: "toxicology",
  summary: "Polyvalent ASV vials by syndrome and regimen, repeat rules, ceilings, dilution volume, atropine-neostigmine trial and anaphylaxis adrenaline.",
  inputs: [
    { name: "syndrome", label: "Envenoming syndrome", type: "enum", options: ["neurotoxic", "vasculotoxic"], description: "Neuroparalytic (ptosis, weakness) or vasculotoxic (20WBCT incoherent, bleeding)." },
    { name: "kraitConfirmed", label: "Krait bite confirmed", type: "boolean", optional: true, description: "Neurotoxic only. The STG says not to give the atropine-neostigmine trial in confirmed krait bite and to give calcium gluconate instead." },
    { name: "regimen", label: "Vasculotoxic regimen", type: "enum", options: ["low-dose-infusion", "high-dose-bolus"], optional: true, description: "The STG gives both; choose the one your unit follows." },
    { name: "species", label: "Species if identified", type: "enum", options: ["russell", "saw-scaled", "unknown"], optional: true, description: "Changes the low-dose initial vials." },
    { name: "weightKg", label: "Weight", type: "number", unit: "kg", min: 2, max: 250, description: "For dilution volume and paediatric adjunct doses. ASV vials are NOT weight-based." },
    { name: "isChild", label: "Child", type: "boolean", description: "Selects paediatric atropine, neostigmine and adrenaline doses." },
  ],
  citations: [G], knowledgeBase: ["snakebite"],
  limitations: [
    "ASV only for signs of systemic envenoming or a positive 20WBCT; never prophylactically.",
    "No test dose. IV only; never IM or at the bite site.",
    "Children receive the same ASV dose as adults.",
    "The 2017 STG has two vasculotoxic regimens and an internal inconsistency on neurotoxic infusion time (30 vs 60 min); confirm locally.",
  ],
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute(i) {
    const s = K.snakebite;
    const o: Record<string, Output> = {};
    const interp: string[] = [];
    const warnings: Warning[] = [
      { severity: "danger", code: "no-test-dose", message: "No ASV test dose. Keep adrenaline drawn up before starting ASV." },
    ];

    if (i.syndrome === "neurotoxic") {
      o.initialVials = num("Initial ASV", s.neuroInitialVials.value, "vials", [G], 0);
      o.repeatVials = num("Repeat after 1 h if no improvement", s.neuroRepeatVials.value, "vials", [G], 0);
      o.maxVials = num("Maximum", s.neuroMaxVials.value, "vials", [G], 0);
      interp.push("10 vials IV over 30 minutes; repeat 10 vials after 1 hour if no improvement; maximum 20 vials. A repeat may be needed after 2-3 hours if neurotoxic signs relapse.");
      if (i.kraitConfirmed) {
        if (i.isChild) {
          o.calciumGluconateLow = num("Krait: calcium gluconate IV, 1:1 dilution, low (1 mL/kg)", s.calciumGluconateChildMlPerKgLow.value * i.weightKg, "mL", [G], 0);
          o.calciumGluconateHigh = num("Krait: calcium gluconate IV, 1:1 dilution, high (2 mL/kg)", s.calciumGluconateChildMlPerKgHigh.value * i.weightKg, "mL", [G], 0);
          interp.push("Confirmed krait bite: no atropine-neostigmine trial. Calcium gluconate 1-2 mL/kg (1:1 dilution) slowly over 5-10 minutes, every 6 hours.");
        } else {
          o.calciumGluconate = num("Krait: calcium gluconate IV", s.calciumGluconateAdultMl.value, "mL", [G], 0);
          interp.push("Confirmed krait bite: no atropine-neostigmine trial. Calcium gluconate 10 mL IV.");
        }
        warnings.push({ severity: "danger", code: "krait-no-an", message: "Confirmed krait bite: the STG says do not give the atropine-neostigmine trial; krait venom's presynaptic block does not respond to it." });
      } else if (i.isChild) {
        o.atropine = num("AN trial: atropine", s.atropineChildMgPerKg.value * i.weightKg, "mg", [G], 2);
        o.neostigmine = num("AN trial: neostigmine", s.neostigmineChildMgPerKg.value * i.weightKg, "mg", [G], 2);
        o.neostigmineFollow = num("Then neostigmine every 30 min × 5", s.neostigmineChildFollowMgPerKg.value * i.weightKg, "mg", [G], 2);
      } else {
        o.atropine = num("AN trial: atropine", s.atropineAdultMg.value, "mg", [G], 1);
        o.neostigmine = num("AN trial: neostigmine", s.neostigmineAdultMg.value, "mg", [G], 1);
        o.neostigmineFollow = num("Then neostigmine (with atropine) every 30 min × 5", s.neostigmineAdultFollowMg.value, "mg", [G], 1);
      }
      if (!i.kraitConfirmed) warnings.push({ severity: "caution", code: "krait-no-an", message: "Do not give the atropine-neostigmine trial if krait bite is confirmed (STG). No improvement after 3 doses suggests probable krait bite." });
    } else {
      const regimen = i.regimen;
      if (!regimen) {
        warnings.push({ severity: "caution", code: "regimen-missing", message: "Vasculotoxic regimen not chosen; showing the high-dose bolus regimen. Select low-dose-infusion if your unit uses it." });
      }
      const r = regimen ?? "high-dose-bolus";
      if (r === "high-dose-bolus") {
        o.initialVials = num("Initial ASV (over 30 min)", s.vascHighInitialVials.value, "vials", [G], 0);
        o.repeatVials = num("Then every 6 h until 20WBCT is coherent", s.vascHighRepeatVials.value, "vials", [G], 0);
      } else {
        const sawScaled = i.species === "saw-scaled";
        o.initialVials = num("Initial ASV infusion (over 30 min)", sawScaled ? s.vascLowSawScaledInitialVials.value : s.vascLowRussellInitialVials.value, "vials", [G], 0);
        o.repeatVials = num("Then every 6 h as infusion until coagulation restored", s.vascLowRepeatVials.value, "vials", [G], 0);
        interp.push("Low-dose regimen: continue until clotting time normalises or for 3 days, whichever is earlier.");
        if (!i.species || i.species === "unknown") warnings.push({ severity: "info", code: "species-unknown", message: "Species unknown: using the Russell's viper initial dose (10 vials)." });
      }
      o.reconsiderAt = num("Reconsider continuing ASV after", s.vascReconsiderVials.value, "vials", [G], 0);
      interp.push("Repeat 20WBCT every hour for the first 3 hours, then every 6 hours for 24 hours; continue ASV until coagulation is restored; reconsider after 30 vials.");
    }
    o.dilutionMlLow = num("Dilution volume, normal saline (low)", s.dilutionMlPerKgLow.value * i.weightKg, "mL", [G], 0);
    o.dilutionMlHigh = num("Dilution volume, normal saline (high)", s.dilutionMlPerKgHigh.value * i.weightKg, "mL", [G], 0);
    o.adrenalineIm = i.isChild
      ? num("Anaphylaxis: adrenaline IM 1:1000", s.adrenalineChildMgPerKg.value * i.weightKg, "mg", [G], 2)
      : num("Anaphylaxis: adrenaline IM 1:1000", s.adrenalineAdultMg.value, "mg", [G], 1);
    if (i.syndrome === "vasculotoxic" && i.kraitConfirmed) warnings.push({ severity: "caution", code: "krait-with-vasculotoxic", message: "Krait envenoming is neurotoxic; check the syndrome entered." });
    // The STG gives paediatric adjunct doses per kg with no stated ceiling. Flag, but do not change, any that exceed the adult dose.
    if (i.isChild) {
      const over: string[] = [];
      const chk = (key: string, adult: number, name: string) => { const v = o[key]?.raw; if (typeof v === "number" && v > adult + 1e-9) over.push(`${name} ${o[key].value} mg (adult ${adult} mg)`); };
      chk("atropine", s.atropineAdultMg.value, "atropine");
      chk("neostigmine", s.neostigmineAdultMg.value, "neostigmine");
      chk("neostigmineFollow", s.neostigmineAdultFollowMg.value, "neostigmine repeat");
      chk("adrenalineIm", s.adrenalineAdultMg.value, "adrenaline");
      if (over.length) warnings.push({ severity: "danger", code: "child-dose-exceeds-adult", message: `Weight-based child dose is above the adult dose: ${over.join("; ")}. The STG states no paediatric maximum; check before giving.` });
    }
    return buildResult(this, o, interp, warnings);
  },
};
