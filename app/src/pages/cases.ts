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

  const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

  function home(missing = false): HTMLElement {
    const cards = study.load().cards;
    const done = (c: NeuroCase) => { const p = progress(cards, caseQuestionIds(c)); return p.total > 0 && p.tried === p.total; };
    const doneCount = NEURO_CASES.filter(done).length;
    let filter: NeuroCase["level"] | "all" = "all";
    const list = h("div", { id: "case-groups" });
    const status = h("p", { class: "hint", role: "status", id: "case-count" });
    const draw = () => {
      const shown = NEURO_CASES.filter((c) => filter === "all" || c.level === filter);
      status.textContent = `${shown.length} of ${NEURO_CASES.length} cases shown.`;
      if (!shown.length) { list.replaceChildren(h("p", { class: "empty" }, "No cases at this level.")); return; }
      list.replaceChildren(...levels.filter((lv) => filter === "all" || filter === lv).map((lv) => h("section", {}, h("h2", {}, cap(lv)),
        h("ul", { class: "case-list" }, ...NEURO_CASES.filter((c) => c.level === lv).map((c) => {
          const p = progress(cards, caseQuestionIds(c));
          const bm = study.isMarked(caseMarkId(c.id)) ? " · bookmarked" : "";
          return h("li", {}, h("a", { href: `#/cases/${c.id}`, class: "calc-link", "data-case": c.id },
            h("span", { class: "name" }, c.title, done(c) ? h("span", { class: "done-mark", "data-done": c.id }, " ✓ Done") : null),
            h("span", { class: "sub", "data-case-progress": c.id }, p.tried ? `${p.right} of ${p.total} questions right last time${bm}` : `${p.total} questions${bm}`)));
        })))));
    };
    const chips = h("div", { class: "filter", role: "group", "aria-label": "Level" },
      ...(["all", ...levels] as const).map((lv) => {
        const b = h("button", { type: "button", "data-level": lv, "aria-pressed": String(lv === "all") }, lv === "all" ? "All levels" : cap(lv));
        b.addEventListener("click", () => {
          filter = lv; draw();
          for (const x of chips.querySelectorAll("button")) x.setAttribute("aria-pressed", String(x === b));
        });
        return b;
      }));
    draw();
    return h("main", { id: "main" },
      h("h1", {}, "Neurology cases"),
      missing ? h("p", { class: "warn caution", role: "alert", id: "case-missing" }, "That case link does not match any case in the app, so the full list is shown. It may be from an older version.") : null,
      h("p", { class: "lede" }, `${NEURO_CASES.length} fictional patients to score at your own pace. Each answer is worked out by the app's cited calculators, and each scored finding is quoted from the case so you can see why.`),
      h("p", { class: "hint", id: "case-done-count" }, `${doneCount} of ${NEURO_CASES.length} cases done. A case counts as done once every question has been answered.`),
      chips, status, list,
      h("p", { class: "disclaimer" }, DISCLAIMER));
  }

  function stepBlock(c: NeuroCase, s: CaseStep, i: number, onAnswer: (i: number, correct: boolean | null) => void, goNext: () => void, isLast: boolean): HTMLElement {
    const a = stepAnswer(CALCULATORS, c, s);
    const fid = `step-${i}`;
    const feedback = h("div", { class: "case-feedback", "aria-live": "polite", id: `${fid}-fb`, hidden: "" });
    const opts = h("div", { class: "opts", role: "radiogroup", "aria-labelledby": `${fid}-q` });
    let control: HTMLElement;
    let read: () => string;
    let lock: () => void = () => undefined;
    let mark: (right: string, correct: boolean) => void = () => undefined;
    if (s.kind === "pick") {
      const rows = a.options!.map((o, k) => {
        const inp = h("input", { type: "radio", name: fid, id: `${fid}-o${k}`, value: o });
        const tag = h("span", { class: "opt-tag" });
        return { o, inp, tag, row: h("label", { class: "opt", for: `${fid}-o${k}`, "data-option": o }, inp, h("span", { class: "opt-text" }, o), tag) };
      });
      opts.append(...rows.map((r) => r.row));
      control = opts;
      read = () => rows.find((r) => (r.inp as HTMLInputElement).checked)?.o ?? "";
      lock = () => rows.forEach((r) => ((r.inp as HTMLInputElement).disabled = true));
      mark = (right, correct) => {
        const chosen = read();
        for (const r of rows) {
          if (r.o === right) { r.row.setAttribute("data-state", "right"); r.tag.textContent = chosen === r.o ? "Your answer, correct" : "Correct answer"; }
          else if (r.o === chosen && !correct) { r.row.setAttribute("data-state", "wrong"); r.tag.textContent = "Your answer"; }
        }
        // The explanation goes directly under the answer the learner chose (or under the right one if they left it blank).
        const under = rows.find((r) => r.o === (chosen || right))!.row;
        under.after(feedback);
      };
    } else if (s.kind === "number") {
      const unit = s.unit ?? a.result.outputs[s.output]?.unit;
      const inp = h("input", { id: fid, name: fid, type: "text", inputmode: "decimal", enterkeyhint: "done", autocomplete: "off", class: "num-in", "aria-describedby": `${fid}-fb` });
      control = h("span", { class: "with-unit" }, inp, unit ? h("span", { class: "unit" }, ` ${unit}`) : "");
      read = () => inp.value;
      lock = () => ((inp as HTMLInputElement).readOnly = true);
    } else {
      control = h("span", {}); read = () => "";
    }
    const btn = h("button", { type: "button", class: "primary big", "data-step": String(i) }, s.kind === "reveal" ? "Show answer" : "Check answer");
    const nextBtn = h("button", { type: "button", class: "primary big", "data-next": String(i), hidden: "" }, "Next question");
    nextBtn.addEventListener("click", goNext);
    const check = () => {
      if (!btn.isConnected || btn.hidden) return;
      const r = checkStep(CALCULATORS, c, s, read());
      onAnswer(i, s.kind === "reveal" ? null : r.correct);
      const card = s.kind === "reveal" ? null : study.record(`case:${c.id}:${i}`, r.correct);
      const unit = s.kind === "number" ? (s.unit ?? a.result.outputs[s.output]?.unit ?? "") : "";
      const expected = `${r.expected}${unit ? " " + unit : ""}`;
      feedback.hidden = false;
      feedback.setAttribute("data-correct", s.kind === "reveal" ? "reveal" : String(r.correct));
      feedback.replaceChildren(
        s.kind === "reveal" ? h("p", { class: "ok" }, expected)
          : r.correct ? h("p", { class: "ok" }, `Correct: ${expected}.`) : h("p", { class: "warn caution" }, read().trim() === "" ? `Answer: ${expected}.` : `Not quite. The answer is ${expected}.`),
        ...(a.evidence ? [h("p", { class: "why" }, h("strong", {}, "Why: "), "the case says ", h("q", {}, a.evidence))] : []),
        ...(card ? [h("p", { class: "hint", "data-next-review": "" }, `Saved on this device. Next review ${whenText(study.daysUntil(card))}.`)] : []));
      lock(); mark(r.expected === undefined ? "" : String(r.expected), s.kind === "reveal" ? true : r.correct);
      btn.hidden = true;
      if (isLast) nextBtn.hidden = true; else { nextBtn.hidden = false; nextBtn.focus(); }
      if (!isLast) feedback.scrollIntoView?.({ block: "nearest" });
    };
    btn.addEventListener("click", check);
    if (s.kind === "number") control.querySelector("input")!.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") { e.preventDefault(); check(); } });
    const q = h("h2", { class: "q", id: `${fid}-q`, tabindex: "-1" }, s.question);
    const bar = h("div", { class: "case-bar" }, btn, nextBtn);
    const kids = [q, s.kind === "number" ? h("label", { class: "visually-hidden", for: fid }, s.question) : null, control];
    // For pick questions the feedback card is moved under the chosen row when answered; otherwise it sits under the input.
    return h("li", { class: "case-step", id: `case-q${i}`, hidden: i === 0 ? undefined : "" }, ...kids, feedback, bar);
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
    const total = c.steps.length;
    const scored = c.steps.filter((x) => x.kind !== "reveal").length;
    const answered = new Map<number, boolean | null>();
    let current = 0;
    const progressEl = h("p", { class: "case-progress", id: "case-progress", role: "status" }, `Question 1 of ${total}. Answered 0.`);
    const progressBar = h("progress", { class: "case-meter", max: String(total), value: "0", "aria-hidden": "true" });
    const stem = h("details", { class: "case-stem", open: "" }, h("summary", {}, "The patient"), ...c.stem.map((p) => h("p", {}, p)));
    const steps: HTMLElement[] = [];
    const goNext = () => {
      if (current >= total - 1) return;
      steps[current].hidden = true; current++; steps[current].hidden = false;
      (stem as HTMLDetailsElement).open = false;
      progressEl.textContent = `Question ${current + 1} of ${total}. Answered ${answered.size}.`;
      const q = steps[current].querySelector<HTMLElement>(".q");
      q?.focus({ preventScroll: true }); steps[current].scrollIntoView?.({ block: "start" });
    };
    const resultEl = h("div", { class: "case-result", id: "case-result", tabindex: "-1", hidden: "" });
    const idx = NEURO_CASES.indexOf(c);
    const nextCase = NEURO_CASES[idx + 1];
    const onAnswer = (i: number, correct: boolean | null) => {
      answered.set(i, correct);
      const n = answered.size;
      const nextOpen = c.steps.findIndex((_, k) => !answered.has(k));
      void nextOpen;
      (progressBar as HTMLProgressElement).value = n;
      progressEl.textContent = n === total ? `All ${total} questions answered.` : `Question ${current + 1} of ${total}. Answered ${n}.`;
      if (n === total) {
        const right = [...answered.values()].filter((v) => v === true).length;
        resultEl.hidden = false;
        resultEl.replaceChildren(h("h2", {}, "Case finished"),
          h("p", { class: "ok" }, scored ? `${right} of ${scored} scored questions right.` : "No scored questions in this case."),
          h("p", {}, "The full working below shows why each answer is right."),
          h("p", { class: "case-links" }, nextCase ? h("a", { href: `#/cases/${nextCase.id}` }, `Next case: ${nextCase.title}`) : null, nextCase ? " " : "", h("a", { href: "#/cases" }, "All cases")));
        resultEl.scrollIntoView?.({ block: "nearest" });
      }
    };
    c.steps.forEach((st, i) => steps.push(stepBlock(c, st, i, onAnswer, goNext, i === total - 1)));
    const confirmBox = h("div", { class: "leave-confirm", id: "leave-confirm", role: "alertdialog", "aria-labelledby": "leave-q", hidden: "" });
    const back = h("a", { href: "#/cases", id: "cases-back", class: "tap" }, "← All cases");
    back.addEventListener("click", (e) => {
      if (answered.size === 0 || answered.size === total) return;
      e.preventDefault();
      const stay = h("button", { type: "button", class: "primary" }, "Keep working");
      stay.addEventListener("click", () => { confirmBox.hidden = true; (back as HTMLElement).focus(); });
      confirmBox.replaceChildren(h("p", { id: "leave-q" }, `Leave this case? You have answered ${answered.size} of ${total}. Answers already checked are saved on this device.`), stay, " ", h("a", { href: "#/cases", id: "leave-go", class: "button" }, "Leave case"));
      confirmBox.hidden = false; stay.focus();
    });
    return h("main", { id: "main" },
      h("p", {}, back),
      confirmBox,
      h("h1", {}, c.title),
      markButton(caseMarkId(c.id)),
      h("p", { class: "muted" }, "This patient is fictional."),
      stem,
      progressEl, progressBar,
      h("ol", { class: "case-steps" }, ...steps),
      resultEl,
      show, teach,
      h("h2", {}, "Sources"),
      h("ul", { class: "sources" }, ...cites.map((x) => h("li", {}, h("a", { href: x.url, target: "_blank", rel: "noopener noreferrer" }, x.title), x.publisher ? `. ${x.publisher}.` : "."))),
      h("p", { class: "disclaimer" }, DISCLAIMER));
  }

  const c = id ? NEURO_CASES.find((x) => x.id === id) : undefined;
  return c ? casePage(c) : home(!!id);
}
