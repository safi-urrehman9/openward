/**
 * Study topic: one score at a time, in three parts (Learn, Try, Quiz) that you swipe between or pick by tab.
 * Sources and notes stay folded until asked for. Try and Quiz run the app's own calculator, so a number
 * shown here is a number the calculator gives. Notes are kept in memory only: they clear on reload.
 */
import { calculate, CALCULATORS, DISCLAIMER, getCitation, type CalculatorSpec } from "../../../src/calc.js";
import type { Ctx } from "../dom.js";

export { TOPICS } from "../topics.js";

/** CURB-65's five criteria and a representative reading that meets or misses each one (urea in mmol/L). */
const CURB: Array<{ key: string; label: string; yes: Record<string, unknown>; no: Record<string, unknown> }> = [
  { key: "confusion", label: "New confusion", yes: { confusion: true }, no: { confusion: false } },
  { key: "urea", label: "Urea above 7 mmol/L", yes: { urea: 8 }, no: { urea: 5 } },
  { key: "rr", label: "Breathing 30 or more a minute", yes: { respiratoryRate: 32 }, no: { respiratoryRate: 18 } },
  { key: "bp", label: "Systolic below 90 or diastolic 60 or less", yes: { systolicBp: 85, diastolicBp: 50 }, no: { systolicBp: 120, diastolicBp: 75 } },
  { key: "age", label: "Age 65 or over", yes: { age: 70 }, no: { age: 40 } },
];
export function curbResult(mask: number): { score: number; mortality: number; band: string } {
  const input: Record<string, unknown> = { ureaUnit: "mmol/L" };
  CURB.forEach((c, i) => Object.assign(input, mask & (1 << i) ? c.yes : c.no));
  const r = calculate("curb65", input);
  return { score: Number(r.outputs.score.value), mortality: Number(r.outputs.mortality30d.value), band: String(r.outputs.riskBand.value) };
}
export const QUIZ: Array<{ mask: number; ask: "score" | "band" }> = [{ mask: 0b10101, ask: "score" }, { mask: 0b00011, ask: "band" }, { mask: 0b11111, ask: "score" }];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function topicPage(ctx: Ctx, id: string): HTMLElement {
  const { doc, h } = ctx;
  const spec = CALCULATORS.find((c) => c.id === id) as CalculatorSpec | undefined;
  if (!spec) return h("main", { id: "main" }, h("p", {}, "That topic is not here."), h("a", { href: "#/study" }, "Back to Study"));
  const rich = id === "curb65";
  type Tab = "learn" | "try" | "quiz";
  const tabs: readonly Tab[] = rich ? ["learn", "try", "quiz"] : ["learn"];
  let tab: Tab = "learn";
  let mask = 0b10101, quizI = 0, answered: Array<{ pick: string; ok: boolean }> = [], notes = "";
  const body = h("div", { class: "topic-body", id: "topic-body", tabindex: "-1" });
  const bar = h("div", { class: "topic-tabs", role: "group", "aria-label": "Section" });

  const sources = (): HTMLElement => {
    const cites = spec.citations.map((cid) => { try { return getCitation(cid); } catch { return null; } }).filter((c): c is NonNullable<typeof c> => !!c);
    return h("details", { class: "topic-fold", id: "topic-sources" }, h("summary", {}, "Sources and review"),
      h("ul", {}, ...cites.map((c) => h("li", {}, `${c.title}. ${c.publisher}, ${c.edition}.`))),
      h("p", {}, spec.review.status === "unreviewed" ? "Unreviewed until a named doctor signs it off." : `Reviewed by ${spec.review.reviewer ?? "a named doctor"}.`),
      spec.limitations.length ? h("ul", {}, ...spec.limitations.map((l) => h("li", {}, l))) : null);
  };
  const notesBox = (): HTMLElement => {
    const ta = h("textarea", { id: "topic-notes", rows: "4", "aria-label": "My notes", placeholder: "Your notes. Not saved: they clear on reload." });
    ta.value = notes; ta.addEventListener("input", () => { notes = ta.value; });
    return h("details", { class: "topic-fold", id: "topic-notes-fold", ...(notes ? { open: "" } : {}) }, h("summary", {}, "My notes"), ta);
  };
  const learn = (): HTMLElement[] => {
    const out: HTMLElement[] = [h("section", { class: "topic-card" }, h("h2", {}, "What it is"), h("p", {}, spec.summary))];
    if (rich) {
      const rows = [0, 1, 2, 3, 4, 5].map((n) => { const m = (n === 0 ? 0 : (1 << n) - 1); return { n, ...curbResult(m) }; });
      out.push(h("section", { class: "topic-card" }, h("h2", {}, "Published 30-day mortality by score"),
        h("ol", { class: "topic-mort" }, ...rows.map((r) => h("li", {}, h("strong", {}, `${r.mortality}%`), h("span", {}, `score ${r.n}`)))),
        h("p", { class: "hint" }, "Lim 2003 put 0 to 1 in the low band, 2 in moderate and 3 to 5 in high. Treatment thresholds follow local guidelines.")));
    } else {
      out.push(h("section", { class: "topic-card" }, h("h2", {}, "Use it"), h("p", {}, "This topic is read-only for now."), h("a", { href: `#/c/${id}`, class: "btn-primary big", id: "topic-open-calc" }, "Open the calculator")));
    }
    out.push(sources(), notesBox());
    return out;
  };
  const tryIt = (): HTMLElement[] => {
    const res = h("section", { class: "topic-result", id: "topic-result", "aria-live": "polite" });
    const paint = () => {
      const r = curbResult(mask);
      res.replaceChildren(h("span", { class: "cap" }, "CURB-65 score"), h("strong", { class: "topic-score" }, String(r.score)),
        h("span", { class: `topic-band ${r.band}` }, `${r.band} risk band`), h("span", { class: "hint" }, `Published 30-day mortality ${r.mortality}%`));
    };
    const sw = CURB.map((c, i) => {
      const b = h("button", { type: "button", class: "topic-sw", role: "switch", "aria-checked": String(!!(mask & (1 << i))), "data-criterion": c.key }, h("span", {}, c.label), h("i", { "aria-hidden": "true" }));
      b.addEventListener("click", () => { mask ^= 1 << i; b.setAttribute("aria-checked", String(!!(mask & (1 << i)))); paint(); });
      return b;
    });
    paint();
    return [h("div", { class: "topic-switches" }, ...sw), res];
  };
  const quiz = (): HTMLElement[] => {
    if (quizI >= QUIZ.length) {
      const n = answered.filter((a) => a.ok).length;
      const again = h("button", { type: "button", class: "btn-primary big", id: "topic-quiz-again" }, "Try again");
      again.addEventListener("click", () => { quizI = 0; answered = []; draw(); });
      return [h("section", { class: "topic-card", id: "topic-quiz-done" }, h("h2", {}, "Done"), h("p", { class: "topic-score" }, `${n}/${QUIZ.length}`), h("p", { class: "hint" }, "Source: Lim 2003, Thorax. Unreviewed.")), again];
    }
    const q = QUIZ[quizI], r = curbResult(q.mask), has = answered[quizI];
    const crit = CURB.filter((_, i) => q.mask & (1 << i)).map((c) => c.label.toLowerCase()).join(", ");
    const right = q.ask === "score" ? String(r.score) : r.band;
    const opts = q.ask === "score" ? [r.score - 1 < 0 ? r.score + 2 : r.score - 1, r.score, r.score + 1 > 5 ? r.score - 2 : r.score + 1].sort((a, b) => a - b).map(String) : ["low", "moderate", "high"];
    const out: HTMLElement[] = [h("p", { class: "cap" }, `Question ${quizI + 1} of ${QUIZ.length}`),
      h("p", { class: "topic-q", id: "topic-q" }, q.ask === "score" ? `A patient has: ${crit}. What is the CURB-65 score?` : `A patient scores ${r.score} on CURB-65. Which risk band did Lim 2003 put that in?`)];
    for (const o of opts) {
      const b = h("button", { type: "button", class: `topic-opt${has ? (o === right ? " right" : has.pick === o ? " wrong" : "") : ""}`, "data-option": o, ...(has ? { disabled: true } : {}) }, q.ask === "score" ? o : cap(o), has && o === right ? " \u2713" : "");
      b.addEventListener("click", () => { answered[quizI] = { pick: o, ok: o === right }; draw(); doc.getElementById("topic-feedback")?.scrollIntoView?.({ block: "nearest" }); });
      out.push(b);
    }
    if (has) {
      const next = h("button", { type: "button", class: "btn-primary big", id: "topic-next" }, quizI < QUIZ.length - 1 ? "Next question" : "Finish");
      next.addEventListener("click", () => { quizI++; draw(); });
      out.push(h("div", { class: "topic-card", id: "topic-feedback", role: "status" }, h("strong", {}, has.ok ? "Right. " : "Not quite. "),
        `Criteria met: ${crit || "none"}. Score ${r.score}, published 30-day mortality ${r.mortality}%, ${r.band} band. Source: Lim 2003, Thorax.`), next);
    }
    return out;
  };
  const draw = () => {
    body.replaceChildren(...(tab === "learn" ? learn() : tab === "try" ? tryIt() : quiz()));
    for (const b of bar.children) b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.tab === tab));
  };
  if (tabs.length > 1) for (const t of tabs) {
    const b = h("button", { type: "button", class: "topic-tab", "data-tab": t, "aria-pressed": String(t === tab) }, cap(t));
    b.addEventListener("click", () => { tab = t; draw(); });
    bar.append(b);
  }
  // Swipe sideways to move between parts; the tabs above do the same, so a gesture is never the only way.
  let x0: number | null = null, y0 = 0;
  body.addEventListener("pointerdown", (e) => { const t = e.target as HTMLElement; if (t.closest("textarea,input,details")) return; x0 = e.clientX; y0 = e.clientY; });
  body.addEventListener("pointerup", (e) => {
    if (x0 === null || tabs.length < 2) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const i = Math.max(0, Math.min(tabs.length - 1, tabs.indexOf(tab) + (dx < 0 ? 1 : -1)));
    if (tabs[i] !== tab) { tab = tabs[i]; draw(); }
  });
  draw();
  const full = spec.name.replace(/ \(.*\)$/, ""), cut = full.lastIndexOf(" ");
  return h("main", { id: "main", class: "topic" },
    h("a", { href: "#/study", class: "topic-back", "aria-label": "Back to Study" }, "\u2039"),
    h("h1", {}, ...(cut < 0 ? [full] : [`${full.slice(0, cut)} `, h("b", {}, full.slice(cut + 1))])),
    bar, body,
    h("p", { class: "disclaimer" }, DISCLAIMER));
}
