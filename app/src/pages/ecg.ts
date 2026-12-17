/** ECG simulator pages, loaded when first opened. */
import { CITATIONS, DISCLAIMER } from "../../../src/calc.js";
import { generate as generateEcg, RHYTHMS, type EcgParams, type Rhythm } from "../../../src/modules/clinical/ecg/generator.js";
import { RHYTHM_NAMES } from "../../../src/modules/clinical/ecg/reader.js";
import { layoutPaper } from "../../../src/modules/clinical/ecg/render.js";
import { ECG_CASES, getEcgCase, type EcgCase } from "../../../src/modules/clinical/ecg/cases.js";
import { describeStrip, ECG_SOURCES, ECG_LIMITS } from "../../../src/modules/clinical/ecg/describe.js";
import type { Ctx } from "../dom.js";
import { ECG_FORM_KEYS, type EcgForm } from "../model.js";
import { whenText } from "../study.js";
import { ecgItemId } from "../study-items.js";


export function ecgPage({ h, doc, env, study }: Ctx, route: { id?: string; custom?: EcgForm }): HTMLElement {
  const SVG_NS = "http://www.w3.org/2000/svg";
  /** SVG elements get numeric or fixed attribute values only; text goes in through textContent. */
  function s(tag: string, attrs: Record<string, string | number>, text?: string): SVGElement {
    const el = doc.createElementNS(SVG_NS, tag) as SVGElement;
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function paper(params: EcgParams, label: string): HTMLElement {
    const p = layoutPaper(generateEcg(params));
    const svg = s("svg", { viewBox: `0 0 ${p.widthMm} ${p.heightMm}`, class: "ecg-paper", role: "img", "aria-label": label, preserveAspectRatio: "xMinYMin meet" });
    svg.append(s("rect", { x: 0, y: 0, width: p.widthMm, height: p.heightMm, class: "ecg-bg" }),
      s("path", { d: p.minor, class: "grid-minor" }), s("path", { d: p.major, class: "grid-major" }));
    for (const t of p.traces) svg.append(s("path", { d: t.d, class: "ecg-trace", "data-lead": t.lead }), s("text", { x: t.labelX, y: t.labelY, class: "ecg-label" }, t.label));
    svg.append(s("path", { d: p.calibration, class: "ecg-trace ecg-cal" }));
    return h("div", { class: "ecg-scroll" }, svg);
  }

  function ecgSources(): HTMLElement {
    return h("div", {},
      h("h2", {}, "Sources"),
      h("ul", { class: "sources" }, ...ECG_SOURCES.map((id) => { const c = CITATIONS[id]; return h("li", {}, h("a", { href: c.url, target: "_blank", rel: "noopener noreferrer" }, c.title), c.publisher ? `. ${c.publisher}.` : "."); })),
      h("h2", {}, "Limits"),
      h("ul", {}, ...ECG_LIMITS.map((l) => h("li", {}, l))),
      h("p", { class: "disclaimer" }, DISCLAIMER));
  }

  function answerBlock(params: EcgParams, c: EcgCase | undefined, sex: "female" | "male" | undefined): HTMLElement {
    const rep = describeStrip(params, { c, sex });
    const r = rep.reading;
    const ms = (x: number | null) => (x === null ? "not measurable" : `${Math.round(x)} ms`);
    return h("div", { class: "ecg-answer", id: "ecg-answer", tabindex: "-1" },
      h("h2", {}, c ? `Answer: ${c.title}` : r.rhythmName),
      c ? h("p", {}, `Reader: ${r.rhythmName}.`) : null,
      h("dl", { class: "ecg-measures" },
        h("dt", {}, "Ventricular rate"), h("dd", {}, `${Math.round(r.ventricularRate)} bpm`),
        r.atrialRate ? h("dt", {}, "Atrial rate") : null, r.atrialRate ? h("dd", {}, `${Math.round(r.atrialRate)} per minute`) : null,
        h("dt", {}, "PR"), h("dd", {}, r.prMs === null ? "no constant PR" : ms(r.prMs)),
        h("dt", {}, "QRS"), h("dd", {}, ms(r.qrsMs)),
        h("dt", {}, "QT"), h("dd", {}, ms(r.qtMs)),
        h("dt", {}, "QTc (Framingham)"), h("dd", {}, ms(r.qtcFraminghamMs)),
        h("dt", {}, "QRS axis"), h("dd", {}, `${Math.round(r.axisDeg)}°`)),
      h("h3", {}, "Findings"), h("ul", {}, ...r.findings.map((f) => h("li", {}, f))),
      c ? h("h3", {}, "Teaching points") : null, c ? h("ul", {}, ...c.points.map((p) => h("li", {}, p))) : null);
  }

  /** The strip is named in the reader's head, so the reader marks it; the mark sets the next review. */
  function selfGrade(c: EcgCase): HTMLElement {
    const status = h("p", { class: "hint", role: "status", id: "ecg-grade-status" });
    const box = h("div", { class: "actions", id: "ecg-grade" });
    const mark = (correct: boolean) => {
      const card = study.record(ecgItemId(c.id), correct);
      box.remove();
      status.textContent = card ? `Saved on this device${correct ? "" : " as missed"}. Next review ${whenText(study.daysUntil(card))}.` : "This browser is not letting the app save progress.";
    };
    box.append(h("span", {}, "Did you name it right? "),
      h("button", { type: "button", "data-grade": "right", onclick: () => mark(true) }, "I named it right"),
      h("button", { type: "button", "data-grade": "missed", onclick: () => mark(false) }, "I missed it"));
    return h("div", {}, box, status);
  }

  function markButton(mid: string): HTMLElement {
    const label = (on: boolean) => (on ? "★ Bookmarked" : "☆ Bookmark this strip");
    const b = h("button", { type: "button", class: "fav", id: "bookmark", "aria-pressed": String(study.isMarked(mid)) }, label(study.isMarked(mid)));
    b.addEventListener("click", () => { const on = study.toggleMark(mid); b.setAttribute("aria-pressed", String(on)); b.textContent = label(on); });
    return b;
  }

  function ecgCase(c: EcgCase): HTMLElement {
    const quizText = describeStrip(c.params, { c, quiz: true }).text;
    const slot = h("div", { id: "ecg-answer-slot" });
    const reveal = h("button", { type: "button", id: "ecg-reveal", class: "primary", "aria-controls": "ecg-answer-slot",
      onclick: () => { slot.replaceChildren(answerBlock(c.params, c, c.sex), selfGrade(c)); reveal.remove(); (slot.firstChild as HTMLElement | null)?.focus?.(); } }, "Show answer");
    const i = ECG_CASES.indexOf(c);
    const next = ECG_CASES[i + 1];
    return h("main", { id: "main" },
      h("p", { class: "crumb" }, h("a", { href: "#/ecg" }, "ECG simulator"), ` · case ${i + 1} of ${ECG_CASES.length} · ${c.level}`),
      h("h1", {}, `Strip ${i + 1}`),
      markButton(ecgItemId(c.id)),
      h("p", { class: "lede" }, c.question, c.sex ? ` The patient is a ${c.sex === "female" ? "woman" : "man"}.` : ""),
      paper(c.params, `ECG strip ${i + 1}: six limb leads and a lead II rhythm strip, 25 mm/s, 10 mm/mV.`),
      h("p", { class: "hint" }, "Small squares are 1 mm (40 ms, 0.1 mV); large squares are 5 mm (200 ms, 0.5 mV). Scroll sideways on a small screen."),
      h("details", {}, h("summary", {}, "Text description of the strip"), h("pre", { class: "ecg-text" }, quizText)),
      reveal, slot,
      next ? h("p", {}, h("a", { href: `#/ecg/${next.id}` }, `Next strip: ${next.level}`)) : h("p", {}, h("a", { href: "#/ecg" }, "Back to all strips")),
      ecgSources());
  }

  const ECG_DEFAULT: Record<string, string> = { rhythm: "sinus", rate: "72", prMs: "160", qrsMs: "90", qtMs: "400", axisDeg: "60" };

  function ecgCustom(form: EcgForm): HTMLElement {
    const vals: Record<string, string> = { ...ECG_DEFAULT, ...form };
    const out = h("div", { id: "ecg-custom-out" });
    const draw = (v: Record<string, string>) => {
      const n = (k: string) => (v[k] === undefined || v[k] === "" ? undefined : Number(v[k]));
      const rhythm = (RHYTHMS as readonly string[]).includes(v.rhythm) ? (v.rhythm as Rhythm) : "sinus";
      const params: EcgParams = { rhythm, rate: n("rate")!, atrialRate: n("atrialRate"), conduction: n("conduction"), prMs: n("prMs")!, qrsMs: n("qrsMs")!, qtMs: n("qtMs")!, axisDeg: n("axisDeg")! };
      const sex = v.sex === "female" || v.sex === "male" ? v.sex : undefined;
      try {
        out.replaceChildren(paper(params, `Custom ECG strip: ${RHYTHM_NAMES[rhythm]}.`), answerBlock(params, undefined, sex),
          h("details", {}, h("summary", {}, "Text description of the strip"), h("pre", { class: "ecg-text" }, describeStrip(params, { sex }).text)));
      } catch (e) {
        out.replaceChildren(h("p", { class: "warn danger", role: "alert" }, h("strong", {}, "Cannot draw this strip. "), e instanceof Error ? e.message : String(e)));
      }
    };
    const field = (name: string, label: string, hint: string) => h("label", { class: "field" }, h("span", {}, label),
      h("input", { name, type: "number", inputmode: "decimal", value: vals[name] ?? "", "data-ecg": name }), h("span", { class: "hint" }, hint));
    const formEl = h("form", { id: "ecg-form", class: "ecg-form",
      onsubmit: (e) => {
        e.preventDefault();
        const v: Record<string, string> = {};
        for (const k of ECG_FORM_KEYS) { const el = formEl.elements.namedItem(k) as HTMLInputElement | HTMLSelectElement | null; if (el && el.value !== "") v[k] = el.value.slice(0, 12); }
        env.replaceHash(`#/ecg/custom?${new URLSearchParams(v).toString()}`);
        draw({ ...v });
      } },
      h("label", { class: "field" }, h("span", {}, "Rhythm"),
        h("select", { name: "rhythm", "data-ecg": "rhythm" }, ...RHYTHMS.map((r) => h("option", { value: r, selected: r === vals.rhythm }, RHYTHM_NAMES[r])))),
      field("rate", "Ventricular rate (bpm)", "20-250. For blocks and VT, the escape or VT rate."),
      field("atrialRate", "Atrial rate (per minute)", "For flutter, blocks and VT. Blank uses a default."),
      field("conduction", "Conduction ratio", "Flutter 2-4 (n:1); Mobitz 3-6 (P waves per group)."),
      field("prMs", "PR (ms)", "80-400"), field("qrsMs", "QRS (ms)", "60-200; VT needs 120 or more"),
      field("qtMs", "QT (ms)", "200-700, and at least QRS + 120"), field("axisDeg", "QRS axis (°)", "-180 to 180"),
      h("label", { class: "field" }, h("span", {}, "Sex, for the QTc limit"),
        h("select", { name: "sex", "data-ecg": "sex" }, h("option", { value: "" }, "Not set"),
          h("option", { value: "female", selected: vals.sex === "female" }, "Woman"), h("option", { value: "male", selected: vals.sex === "male" }, "Man"))),
      h("button", { type: "submit", class: "primary" }, "Draw strip"));
    draw(vals);
    return h("main", { id: "main" },
      h("p", { class: "crumb" }, h("a", { href: "#/ecg" }, "ECG simulator"), " · build your own"),
      h("h1", {}, "Build a strip"),
      h("p", { class: "lede" }, "Set the rhythm and intervals; the strip is drawn on this device and measured back by the built-in reader."),
      formEl, out, ecgSources());
  }

  function ecgHome(): HTMLElement {
    const cards = study.load().cards;
    const stripState = (id: string) => {
      const k = cards[ecgItemId(id)];
      const marked = study.isMarked(ecgItemId(id));
      const words = [k ? (k.box >= 2 ? "right last time" : "missed last time") : "", marked ? "bookmarked" : ""].filter(Boolean).join(", ");
      return words ? h("span", { class: "sub", "data-ecg-state": id }, ` (${words})`) : null;
    };
    const levels: EcgCase["level"][] = ["basic", "intermediate", "advanced"];
    return h("main", { id: "main" },
      h("h1", {}, "ECG simulator"),
      h("p", { class: "lede" }, `${ECG_CASES.length} practice strips: name the rhythm, then check the answer, the measurements and the guideline limits behind them. Six limb leads and a lead II rhythm strip, drawn from a heart-vector model on this device.`),
      h("p", {}, h("a", { href: "#/ecg/custom", class: "calc-link", id: "ecg-build" }, h("span", { class: "name" }, "Build your own strip"), h("span", { class: "sub" }, "Choose the rhythm, rate, intervals and axis."))),
      ...levels.map((lv) => h("section", {}, h("h2", {}, lv[0].toUpperCase() + lv.slice(1)),
        h("ol", { class: "ecg-cases" }, ...ECG_CASES.filter((c) => c.level === lv).map((c) =>
          h("li", {}, h("a", { href: `#/ecg/${c.id}`, "data-ecg-case": c.id }, `Strip ${ECG_CASES.indexOf(c) + 1}`), stripState(c.id)))))),
      ecgSources());
  }

  if (route.custom) {
    return ecgCustom(route.custom);
  }
  const c = route.id ? ECG_CASES.find((x) => x.id === route.id) : undefined;
  return c ? ecgCase(getEcgCase(c.id)) : ecgHome();
}
