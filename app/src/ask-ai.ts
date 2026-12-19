/** "Ask your AI" for the drug pages and antibiotic guide (loaded on demand). See ai-apps.ts. */
import type { Ctx } from "./dom.js";
import { aiAppLinks } from "./ai-apps.js";
import { flashDone } from "./feel.js";

/** Button plus status line. On copy the status names the apps; if the clipboard is blocked, the text is shown to select by hand. */
export function askAiBlock(ctx: Ctx, prompt: () => string, hint: string): HTMLElement {
  const { h, env } = ctx;
  const status = h("p", { class: "copy-status", role: "status" });
  const btn = h("button", { type: "button", "data-action": "ask-ai" }, "Ask your AI");
  btn.addEventListener("click", async () => {
    const text = prompt();
    try { await env.copy(text); flashDone(btn); status.replaceChildren("Prompt copied. ", aiAppLinks(h)); }
    catch { status.replaceChildren(h("textarea", { readonly: true, rows: "6", "aria-label": "Prompt for your AI app" }, text)); }
  });
  return h("div", { class: "ask-ai" }, h("div", { class: "actions" }, btn), h("p", { class: "hint" }, hint), status);
}

const RULES = [
  "Do not change, recalculate or add any number. Use only what is below.",
  "If something looks wrong to you, say which number and why, and point me back to the cited source.",
  "Do not give a treatment decision or a prescription; this is for learning.",
];

/** Prompt for a drug page. Held doses must stay held: the AI lists each source's number and picks none. */
export function drugPrompt(name: string, pageText: string, disclaimer: string, url?: string): string {
  return [
    `I'm studying ${name} in an educational drug reference. Its page is below.`,
    "Please explain it for a medical student: what the drug is for, how the doses are used, the kidney and liver adjustments and the key safety points.",
    "Where a dose is marked Held, the sources disagree or only one gives it: list each source's own number exactly as shown and do not choose one.",
    ...RULES,
    "", pageText, "",
    `${disclaimer} Not a medical device.${url ? " Page: " + url : ""}`,
  ].join("\n");
}

/** Prompt for one antibiotic guideline row, as printed. */
export function abxPrompt(condition: string, rowText: string, url?: string): string {
  return [
    `This is the empirical antibiotic choice for "${condition}" from India's National Treatment Guidelines for Antimicrobial Use (NCDC/ICMR), as printed.`,
    "Please explain it for a medical student: why these drugs, what the alternatives are for, and what to check before using them (allergy, kidney function, local antibiogram, cultures).",
    ...RULES,
    "", rowText, "",
    `Educational reference only, not a medical device.${url ? " Page: " + url : ""}`,
  ].join("\n");
}
