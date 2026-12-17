/** Neurology practice cases, loaded when first opened. Answers and marking come from the cited calculators. */
import { CALCULATORS, CITATIONS, DISCLAIMER } from "../../../src/calc.js";
import { NEURO_CASES, stepAnswer, checkStep, caseResult, caseCitations, resolvedInput, type NeuroCase, type CaseStep } from "../../../src/modules/clinical/cases/neuro.js";
import type { Ctx } from "../dom.js";
import { encodeShare } from "../model.js";
import { progress, whenText } from "../study.js";
import { caseQuestionIds, caseMarkId } from "../study-items.js";

export function casesPage({ h, study }: Ctx, id?: string): HTMLElement {
  const levels: NeuroCase["level"][] = ["basic", "intermediate", "advanced"];
  const calcName = (calc: string) => CALCULATORS.find((c) => c.id === calc)!.name;

  function home(): HTMLElement {
    const cards = study.load().cards;
    return h("main", { id: "main" },
      h("h1", {}, "Neurology cases"),
      h("p", { class: "lede" }, `${NEURO_CASES.length} fictional patients to score at your own pace. Each answer is worked out by the app's cited calculators, and each scored finding is quoted from the case so you can see why.`),
      ...levels.map((lv) => h("section", {}, h("h2", {}, lv[0].toUpperCase() + lv.slice(1)),
        h("ul", { class: "case-list" }, ...NEURO_CASES.filter((c) => c.level === lv).map((c) => {
          const p = progress(cards, caseQuestionIds(c));
          return h("li", {}, h("a", { href: `#/cases/${c.id}`, class: "calc-link", "data-case": c.id }, h("span", { class: "name" }, c.title),
            h("span", { class: "sub", "data-case-progress": c.id }, p.tried ? `${p.right} of ${p.total} questions right now${study.isMarked(caseMarkId(c.id)) ? " · bookmarked" : ""}` : `${p.total} questions${study.isMarked(caseMarkId(c.id)) ? " · bookmarked" : ""}`)));
        })))),
      h("p", { class: "disclaimer" }, DISCLAIMER));
  }

  function stepBlock(c: NeuroCase, s: CaseStep, i: number): HTMLElement {
    const a = stepAnswer(CALCULATORS, c, s);
    const fid = `step-${i}`;
    const feedback = h("div", { class: "case-feedback", "aria-live": "polite", id: `${fid}-fb` });
    let control: HTMLElement;
    let read: () => string;
    if (s.kind === "pick") {
      const sel = h("select", { id: fid, name: fid }, h("option", { value: "" }, "Choose…"), ...a.options!.map((o) => h("option", { value: o }, o)));
      control = sel; read = () => sel.value;
    } else if (s.kind === "number") {
      const unit = s.unit ?? a.result.outputs[s.output]?.unit;
      const inp = h("input", { id: fid, name: fid, inputmode: "decimal", autocomplete: "off" });
      control = h("span", { class: "with-unit" }, inp, unit ? h("span", { class: "unit" }, ` ${unit}`) : "");
      read = () => inp.value;
    } else {
      control = h("span", {}); read = () => "";
    }
    const btn = h("button", { type: "button", "data-step": String(i) }, s.kind === "reveal" ? "Show answer" : "Check");
    btn.addEventListener("click", () => {
      const r = checkStep(CALCULATORS, c, s, read());
      const card = s.kind === "reveal" ? null : study.record(`case:${c.id}:${i}`, r.correct);
      const unit = s.kind === "number" ? (s.unit ?? a.result.outputs[s.output]?.unit ?? "") : "";
      const expected = `${r.expected}${unit ? " " + unit : ""}`;
      feedback.replaceChildren(
        s.kind === "reveal" ? h("p", { class: "ok" }, expected)
          : r.correct ? h("p", { class: "ok" }, `Correct: ${expected}.`) : h("p", { class: "warn caution" }, read().trim() === "" ? `Answer: ${expected}.` : `Not quite. The answer is ${expected}.`),
        ...(a.evidence ? [h("p", {}, "The case says: ", h("q", {}, a.evidence))] : []),
        ...(card ? [h("p", { class: "hint", "data-next-review": "" }, `Saved on this device. Next review ${whenText(study.daysUntil(card))}.`)] : []));
    });
    return h("li", { class: "case-step" }, h("label", { for: fid }, s.question), " ", control, " ", btn, feedback);
  }

  function markButton(mid: string): HTMLElement {
    const label = (on: boolean) => (on ? "★ Bookmarked" : "☆ Bookmark this case");
    const b = h("button", { type: "button", class: "fav", id: "bookmark", "aria-pressed": String(study.isMarked(mid)) }, label(study.isMarked(mid)));
    b.addEventListener("click", () => { const on = study.toggleMark(mid); b.setAttribute("aria-pressed", String(on)); b.textContent = label(on); });
    return b;
  }

  function casePage(c: NeuroCase): HTMLElement {
    const teach = h("div", { id: "case-teach", hidden: "" },
      h("h2", {}, "What the calculators say"),
      ...Object.keys(c.inputs).map((calc) => {
        const r = caseResult(CALCULATORS, c, calc);
        return h("section", {}, h("h3", {}, calcName(calc)),
          h("ul", {}, ...r.interpretation.map((t) => h("li", {}, t)), ...r.warnings.filter((w) => w.severity !== "info").map((w) => h("li", { class: `warn ${w.severity}` }, w.message))),
          h("p", {}, h("a", { href: encodeShare(calc, resolvedInput(CALCULATORS, c, calc)) }, `Open ${calcName(calc)} with this patient's values`)));
      }));
    const show = h("button", { type: "button", id: "case-show" }, "Show the full working");
    show.addEventListener("click", () => { teach.hidden = false; show.remove(); });
    const cites = caseCitations(CALCULATORS, c).map((x) => CITATIONS[x]).filter(Boolean);
    return h("main", { id: "main" },
      h("p", {}, h("a", { href: "#/cases" }, "All cases")),
      h("h1", {}, c.title),
      markButton(caseMarkId(c.id)),
      h("p", { class: "muted" }, "This patient is fictional."),
      h("div", { class: "case-stem" }, ...c.stem.map((p) => h("p", {}, p))),
      h("h2", {}, "Questions"),
      h("ol", { class: "case-steps" }, ...c.steps.map((s, i) => stepBlock(c, s, i))),
      show, teach,
      h("h2", {}, "Sources"),
      h("ul", { class: "sources" }, ...cites.map((x) => h("li", {}, h("a", { href: x.url, target: "_blank", rel: "noopener noreferrer" }, x.title), x.publisher ? `. ${x.publisher}.` : "."))),
      h("p", { class: "disclaimer" }, DISCLAIMER));
  }

  const c = id ? NEURO_CASES.find((x) => x.id === id) : undefined;
  return c ? casePage(c) : home();
}
