/** ECG simulator pages, loaded when first opened. */
import { CITATIONS, DISCLAIMER } from "../../../src/calc.js";
import { isOff, setOff } from "../feel.js";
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
    return h("div", { class: "ecg-scroll", id: "ecg-scroll", tabindex: "0", role: "region", "aria-label": `${label} Scroll with the arrow keys.` }, svg);
  }

  /** Zoom and scroll buttons: same actions as the arrow keys and pinch, for mouse, touch and keyboard. */
  function stripControls(box: HTMLElement): HTMLElement {
    const sizes = ["ecg-z1", "ecg-z2", "ecg-z3"];
    const labels = ["Fit", "Large", "Largest"];
    let z = 0;
    const state = h("span", { class: "hint", role: "status", id: "ecg-zoom-state" }, "Size: Fit.");
    const apply = (n: number) => {
      z = Math.max(0, Math.min(sizes.length - 1, n));
      const svg = box.querySelector("svg");
      svg?.classList.remove(...sizes); svg?.classList.add(sizes[z]);
      state.textContent = `Size: ${labels[z]}.`;
      setOff(out, z === 0 ? "Already at the smallest size." : null); setOff(inn, z === sizes.length - 1 ? "Already at the largest size." : null);
    };
    const inn = h("button", { type: "button", "data-zoom": "in", "aria-label": "Zoom in on the strip" }, "Zoom in +");
    const out = h("button", { type: "button", "data-zoom": "out", "aria-label": "Zoom out of the strip" }, "Zoom out −");
    inn.addEventListener("click", () => { if (!isOff(inn)) apply(z + 1); });
    out.addEventListener("click", () => { if (!isOff(out)) apply(z - 1); });
    const scroll = (dir: number) => () => box.scrollBy?.({ left: dir * box.clientWidth * 0.6 });
    const left = h("button", { type: "button", "data-scroll": "left", "aria-label": "Earlier part of the strip" }, "◀ Earlier");
    const right = h("button", { type: "button", "data-scroll": "right", "aria-label": "Later part of the strip" }, "Later ▶");
    left.addEventListener("click", scroll(-1)); right.addEventListener("click", scroll(1));
    box.addEventListener("keydown", (e) => {
      if (e.key === "+" || e.key === "=") { apply(z + 1); e.preventDefault(); }
      else if (e.key === "-") { apply(z - 1); e.preventDefault(); }
    });
    const group = h("div", { class: "ecg-controls actions", role: "group", "aria-label": "Strip controls" }, out, inn, left, right, state);
    setOff(out, "Already at the smallest size.");
    return group;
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
    const nextCase = ECG_CASES[ECG_CASES.indexOf(c) + 1];
    const status = h("p", { class: "hint", role: "status", id: "ecg-grade-status" });
    const box = h("div", { id: "ecg-grade" });
    const mark = (correct: boolean) => {
      const card = study.record(ecgItemId(c.id), correct);
      box.remove();
      status.textContent = card ? `Saved on this device${correct ? "" : " as missed"}. Next review ${whenText(study.daysUntil(card))}.${correct ? "" : " Read the teaching points above, then try it again later."}` : "Could not save progress. This browser is blocking storage.";
      status.append(" ", nextCase ? h("a", { href: `#/ecg/${nextCase.id}`, id: "ecg-after-next" }, `Next strip: ${nextCase.level}`) : h("a", { href: "#/ecg", id: "ecg-after-next" }, "All strips"));
    };
    box.append(h("p", { id: "ecg-grade-q" }, "Compare with the answer above. Did you name it right?"),
      h("div", { class: "ecg-grade-rows" },
        h("button", { type: "button", "data-grade": "right", onclick: () => mark(true) }, "I named it right"),
        h("button", { type: "button", "data-grade": "missed", onclick: () => mark(false) }, "I missed it")));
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
    const revealBar = h("div", { class: "case-bar" });
    const reveal = h("button", { type: "button", id: "ecg-reveal", class: "primary big", "aria-controls": "ecg-answer-slot",
      onclick: () => { slot.replaceChildren(answerBlock(c.params, c, c.sex), selfGrade(c)); reveal.remove(); revealBar.remove(); (slot.firstChild as HTMLElement | null)?.focus?.(); } }, "Show answer");
    revealBar.append(reveal);
    const i = ECG_CASES.indexOf(c);
    const strip = paper(c.params, `ECG strip ${i + 1}: six limb leads and a lead II rhythm strip, 25 mm/s, 10 mm/mV.`);
    const next = ECG_CASES[i + 1];
    return h("main", { id: "main" },
      h("p", { class: "crumb" }, h("a", { href: "#/ecg" }, "ECG simulator"), ` · strip ${i + 1} of ${ECG_CASES.length} · ${c.level}`),
      h("h1", {}, `Strip ${i + 1}`),
      markButton(ecgItemId(c.id)),
      h("p", { class: "lede" }, c.question, c.sex ? ` The patient is a ${c.sex === "female" ? "woman" : "man"}.` : ""),
      h("p", { class: "ecg-rotate", id: "ecg-rotate" }, "Turn the phone sideways for a wider strip."),
      strip, stripControls(strip),
      h("p", { class: "hint" }, "Small squares are 1 mm (40 ms, 0.1 mV); large squares are 5 mm (200 ms, 0.5 mV). Scroll sideways on a small screen."),
      h("details", {}, h("summary", {}, "Text description of the strip"), h("pre", { class: "ecg-text" }, quizText)),
      slot, revealBar,
      next ? h("p", {}, h("a", { href: `#/ecg/${next.id}`, class: "tap" }, `Next strip: ${next.level}`)) : h("p", {}, h("a", { href: "#/ecg", class: "tap" }, "Back to all strips")),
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
        const strip = paper(params, `Custom ECG strip: ${RHYTHM_NAMES[rhythm]}.`);
        out.replaceChildren(strip, stripControls(strip), answerBlock(params, undefined, sex),
          h("details", {}, h("summary", {}, "Text description of the strip"), h("pre", { class: "ecg-text" }, describeStrip(params, { sex }).text)));
      } catch (e) {
        out.replaceChildren(h("p", { class: "warn danger", role: "alert" }, h("strong", {}, "Cannot draw this strip. "), e instanceof Error ? e.message : String(e)));
      }
    };
    const field = (name: string, label: string, hint: string) => h("label", { class: "field" }, h("span", {}, label),
      h("input", { name, type: "text", inputmode: "decimal", enterkeyhint: "done", value: vals[name] ?? "", "data-ecg": name }), h("span", { class: "hint" }, hint));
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
      h("button", { type: "submit", class: "primary big" }, "Draw strip"));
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
    const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
    let filter: EcgCase["level"] | "all" = "all";
    const tried = ECG_CASES.filter((c) => cards[ecgItemId(c.id)]).length;
    const groups = h("div", { id: "ecg-groups" });
    const count = h("p", { class: "hint", role: "status", id: "ecg-count" });
    const draw = () => {
      const shown = ECG_CASES.filter((c) => filter === "all" || c.level === filter);
      count.textContent = `${shown.length} of ${ECG_CASES.length} strips shown.`;
      if (!shown.length) { groups.replaceChildren(h("p", { class: "empty" }, "No strips at this level.")); return; }
      groups.replaceChildren(...levels.filter((lv) => filter === "all" || filter === lv).map((lv) => h("section", {}, h("h2", {}, cap(lv)),
        h("ol", { class: "ecg-cases" }, ...ECG_CASES.filter((c) => c.level === lv).map((c) =>
          h("li", {}, h("a", { href: `#/ecg/${c.id}`, "data-ecg-case": c.id }, `Strip ${ECG_CASES.indexOf(c) + 1}`), stripState(c.id)))))));
    };
    const chips = h("div", { class: "filter", role: "group", "aria-label": "Level" },
      ...(["all", ...levels] as const).map((lv) => {
        const b = h("button", { type: "button", "data-level": lv, "aria-pressed": String(lv === "all") }, lv === "all" ? "All levels" : cap(lv));
        b.addEventListener("click", () => { filter = lv; draw(); for (const x of chips.querySelectorAll("button")) x.setAttribute("aria-pressed", String(x === b)); });
        return b;
      }));
    draw();
    return h("main", { id: "main" },
      h("h1", {}, "ECG simulator"),
      h("p", { class: "lede" }, `${ECG_CASES.length} practice strips: name the rhythm, then check the answer, the measurements and the guideline limits behind them. Six limb leads and a lead II rhythm strip, drawn from a heart-vector model on this device.`),
      h("p", {}, h("a", { href: "#/ecg/custom", class: "calc-link", id: "ecg-build" }, h("span", { class: "name" }, "Build your own strip"), h("span", { class: "sub" }, "Choose the rhythm, rate, intervals and axis."))),
      h("p", { class: "hint", id: "ecg-tried" }, `${tried} of ${ECG_CASES.length} strips tried.`),
      chips, count, groups,
      ecgSources());
  }

  if (route.custom) {
    return ecgCustom(route.custom);
  }
  const c = route.id ? ECG_CASES.find((x) => x.id === route.id) : undefined;
  return c ? ecgCase(getEcgCase(c.id)) : ecgHome();
}
