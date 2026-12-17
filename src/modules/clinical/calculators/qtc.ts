import type { CalculatorSpec, Warning } from "../../../core/types.js";
import { K } from "../constants.js";
import { buildResult, num } from "../../../core/validate.js";

export interface QtcInput { qtMs: number; heartRate: number }

export const qtc: CalculatorSpec<QtcInput> = {
  id: "qtc", version: "1.0.0", name: "Corrected QT (Bazett, Fridericia, Framingham)", category: "cardiology",
  summary: "Bazett QT/√RR; Fridericia QT/∛RR; Framingham QT + 154 × (1 − RR), RR in seconds = 60/HR.",
  inputs: [
    { name: "qtMs", label: "QT interval", type: "number", unit: "ms", min: 200, max: 800, description: "Measured QT in milliseconds." },
    { name: "heartRate", label: "Heart rate", type: "number", unit: "bpm", min: 20, max: 250, description: "Ventricular rate for the same beats." },
  ],
  citations: ["bazett-1920", "fridericia-1920", "sagie-1992-framingham"], knowledgeBase: ["qtc"],
  limitations: [
    "Bazett over-corrects at fast rates and under-corrects at slow rates (Sagie 1992); prefer Fridericia or Framingham away from 60 bpm.",
    "Unreliable in atrial fibrillation (variable RR) and with wide QRS; measure manually.",
  ],
  review: { reviewer: null, date: null, status: "unreviewed" },
  compute({ qtMs, heartRate }) {
    const rr = 60 / heartRate;
    const bazett = qtMs / Math.sqrt(rr);
    const fridericia = qtMs / Math.cbrt(rr);
    const framingham = qtMs + K.qtc.framinghamCoef.value * 1000 * (1 - rr);
    const warnings: Warning[] = [];
    // Formulas agree exactly at 60 bpm (RR = 1 s) and diverge away from it; flag a spread big enough to matter.
    const spread = Math.max(bazett, fridericia, framingham) - Math.min(bazett, fridericia, framingham);
    if (spread > 20)
      warnings.push({ severity: "info", code: "formulas-diverge", message: `Formulas differ by ${Math.round(spread)} ms at this rate; Bazett is least accurate away from 60 bpm.` });
    return buildResult(this, {
      rrSec: num("RR interval", rr, "s", ["bazett-1920"], 3),
      bazett: num("QTc Bazett", bazett, "ms", ["bazett-1920"], 0),
      fridericia: num("QTc Fridericia", fridericia, "ms", ["fridericia-1920"], 0),
      framingham: num("QTc Framingham", framingham, "ms", ["sagie-1992-framingham"], 0),
    }, [`QTc: Bazett ${Math.round(bazett)} ms, Fridericia ${Math.round(fridericia)} ms, Framingham ${Math.round(framingham)} ms.`], warnings);
  },
};
