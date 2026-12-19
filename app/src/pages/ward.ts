/**
 * On the ward, Home: one question ("What is happening?"), the patient's weight, and a row of situations to
 * swipe through. Everything else (search, every emergency tool) is one tap away, not on screen. The weight
 * is the Patient strip's value, held in memory only, so it also fills the calculators the cards open.
 */
import { calculate, CALCULATORS } from "../../../src/calc.js";
import type { Ctx } from "../dom.js";
import { patient } from "../session.js";

interface Situation { id: string; title: string; sub: string; mark: string }
/** A situation opens the one calculator a clinician reaches for first. Cards whose calculator is missing are left out. */
export const SITUATIONS: Situation[] = [
  { id: "tenecteplase-stroke", title: "Stroke", sub: "Thrombolysis dose", mark: "▲" },
  { id: "status-epilepticus", title: "Seizure", sub: "Status epilepticus doses", mark: "≈" },
  { id: "gcs", title: "Low consciousness", sub: "Glasgow Coma Scale", mark: "◎" },
  { id: "qsofa", title: "Sepsis", sub: "qSOFA screen", mark: "◈" },
  { id: "heart-score", title: "Chest pain", sub: "HEART score", mark: "♡" },
  { id: "snakebite-asv", title: "Snake bite", sub: "Antivenom guide", mark: "~" },
];

export const WEIGHT_MIN = 1, WEIGHT_MAX = 300;

/** The stroke card's live answer: the label dose for the weight, or null when the weight is missing or out of the calculator's range. */
export function strokePreview(weight: string): { mg: number; ml: number } | null {
  const w = Number(weight);
  if (!weight || !Number.isFinite(w) || w < 30 || w > 300) return null;
  try { const r = calculate("tenecteplase-stroke", { weightKg: w }); return { mg: Number(r.outputs.doseMg.value), ml: Number(r.outputs.volumeMl.value) }; } catch { return null; }
}

export function wardHome(ctx: Ctx): HTMLElement {
  const { h, icon } = ctx;
  const cards = SITUATIONS.filter((s) => CALCULATORS.some((c) => c.id === s.id));
  const weightBtn = h("button", { type: "button", class: "ward-weight", id: "ward-weight", "aria-haspopup": "dialog" });
  let preview: HTMLElement | null = null;
  const rail = h("div", { class: "ward-rail", id: "ward-rail", role: "list", "aria-label": "Situations" },
    ...cards.map((s) => {
      const pv = h("span", { class: "sit-preview" });
      if (s.id === "tenecteplase-stroke") preview = pv;
      return h("a", { href: `#/c/${s.id}`, class: "sit", role: "listitem", "data-situation": s.id, "data-em": `#/c/${s.id}` },
        h("span", { class: "sit-mark", "aria-hidden": "true" }, s.mark),
        h("span", { class: "sit-text" },
        h("span", { class: "sit-title" }, s.title),
        h("span", { class: "sit-sub" }, s.sub), pv));
    }));
  const dots = h("div", { class: "ward-dots", "aria-hidden": "true" }, ...cards.map((_, i) => h("i", { class: i === 0 ? "on" : "" })));
  rail.addEventListener("scroll", () => {
    const f = rail.firstElementChild as HTMLElement | null;
    const n = Math.min(cards.length - 1, Math.round(rail.scrollLeft / ((f?.offsetWidth ?? 0) + 12 || 1)));
    [...dots.children].forEach((d, i) => d.classList.toggle("on", i === n));
  }, { passive: true });

  const sync = () => {
    const w = patient.get().weightKg;
    weightBtn.replaceChildren(h("span", { class: "w-label" }, "Weight"), h("strong", { class: "w-val" }, w ? `${w} kg` : "Not set"), h("span", { class: "w-edit" }, w ? "Edit" : "Set"));
    const p = strokePreview(w);
    preview?.replaceChildren(...(p ? [h("strong", {}, `${p.mg} mg`), h("span", {}, ` for ${w} kg`)] : [h("span", { class: "dim" }, w ? "Weight outside 30 to 300 kg" : "Set the weight for the dose")]));
  };
  sync();
  const stop = patient.subscribe(sync);
  const root = h("section", { class: "ward-home", "aria-labelledby": "ward-h" },
    h("h2", { id: "ward-h", class: "ward-q" }, h("span", {}, "What is "), h("strong", {}, "happening?")),
    weightBtn, rail, dots,
    h("p", { class: "hint ward-hint" }, "Swipe the cards. Search is in the bar below."),
    h("a", { href: "#/emergency", class: "em-all", id: "em-all" }, icon("emerg"), h("span", {}, "All emergency tools"), h("span", { "aria-hidden": "true" }, "\u203a")));
  // The subscription ends with the page: the next render replaces this element, so a stale update finds nothing.
  void stop;

  // The weight sheet loads on first tap, so Home stays inside the start-up budget.
  weightBtn.addEventListener("click", () => void import("./weight-sheet.js").then((m) => m.openWeightSheet(ctx, root, weightBtn)));
  return root;
}
