/** The weight sheet: stepper, typed value, quick chips. Loaded on first use. Weight stays in memory only. */
import type { Ctx } from "../dom.js";
import { patient } from "../session.js";
import { WEIGHT_MIN, WEIGHT_MAX } from "./ward.js";

export function openWeightSheet(ctx: Ctx, root: HTMLElement, weightBtn: HTMLElement): void {
  const { doc, h } = ctx;
  if (root.querySelector(".ward-sheet-wrap")) return;
  let sheet: HTMLElement | null = null;
  let stopMark: () => void = () => {};
  const closeSheet = () => { stopMark(); sheet?.remove(); sheet = null; doc.removeEventListener("keydown", onKey); weightBtn.focus(); };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && sheet) { e.preventDefault(); closeSheet(); } };
    const msg = h("p", { class: "ward-msg", role: "status" }, `Whole or decimal kilograms, ${WEIGHT_MIN} to ${WEIGHT_MAX}. Not saved: it clears when you reload.`);
    const input = h("input", { type: "text", inputmode: "decimal", id: "ward-w-in", class: "ward-w-in", autocomplete: "off", spellcheck: "false", enterkeyhint: "done", "aria-label": "Weight in kilograms", value: patient.get().weightKg });
    const set = (raw: string) => {
      const n = Number(raw);
      if (!raw.trim()) { patient.set("weightKg", ""); msg.textContent = "Weight cleared."; return; }
      if (!Number.isFinite(n) || n < WEIGHT_MIN || n > WEIGHT_MAX) { msg.textContent = `${raw} is outside ${WEIGHT_MIN} to ${WEIGHT_MAX} kg. The weight was not changed.`; msg.classList.add("bad"); return; }
      msg.classList.remove("bad"); msg.textContent = `${n} kg set.`; if (!chipEls.some((c) => c.dataset.w === String(n))) { const b = h("button", { type: "button", class: "ward-chip", "data-w": String(n) }, String(n)); b.addEventListener("click", () => set(String(n))); chipEls.push(b); const at = chipEls.filter((c) => Number(c.dataset.w) > n).sort((x, y) => Number(x.dataset.w) - Number(y.dataset.w))[0]; if (at) chips.insertBefore(b, at); else chips.append(b); } patient.set("weightKg", String(n)); input.value = String(n);
    };
    const step = (d: number) => { const cur = Number(input.value) || Number(patient.get().weightKg) || 70; set(String(Math.min(WEIGHT_MAX, Math.max(WEIGHT_MIN, Math.round(cur) + d)))); };
    input.addEventListener("change", () => set(input.value));
    const stepBtn = (d: number, label: string, text: string) => { const b = h("button", { type: "button", class: "ward-step", "aria-label": label }, text); b.addEventListener("click", () => step(d)); return b; };
    const base = [50, 60, 70, 80, 90, 100], cur = Number(patient.get().weightKg);
    const values = [...new Set([...base, ...(Number.isFinite(cur) && cur >= WEIGHT_MIN && cur <= WEIGHT_MAX && cur > 0 ? [cur] : [])])].sort((a, b) => a - b);
    const chipEls = values.map((w) => { const b = h("button", { type: "button", class: "ward-chip", "data-w": String(w) }, String(w)); b.addEventListener("click", () => set(String(w))); return b; });
    const markChips = () => { const now = patient.get().weightKg; chipEls.forEach((b) => b.classList.toggle("on", b.dataset.w === now)); };
    const chips = h("div", { class: "ward-chips" }, ...chipEls);
    markChips(); stopMark = patient.subscribe(markChips);
    const done = h("button", { type: "button", class: "btn-primary big", id: "ward-w-done" }, "Done");
    done.addEventListener("click", () => { set(input.value); if (!msg.classList.contains("bad")) closeSheet(); });
    const close = h("button", { type: "button", class: "ward-close", "aria-label": "Close weight" }, "\u00d7");
    close.addEventListener("click", closeSheet);
    const scrim = h("div", { class: "ward-scrim" }); scrim.addEventListener("click", closeSheet);
    sheet = h("div", { class: "ward-sheet-wrap" }, scrim,
      h("div", { class: "ward-sheet", role: "dialog", "aria-modal": "true", "aria-labelledby": "ward-sheet-h" },
        h("div", { class: "ward-grab", "aria-hidden": "true" }),
        h("div", { class: "ward-sheet-head" }, h("h2", { id: "ward-sheet-h" }, "Patient weight"), close),
        h("div", { class: "ward-stepper" }, stepBtn(-1, "One kilogram less", "\u2212"), input, stepBtn(1, "One kilogram more", "+")), msg, chips, done));
    root.append(sheet);
    doc.addEventListener("keydown", onKey);
    input.focus(); input.select?.();
}
