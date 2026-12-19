/** Calculator page: the form, live result bar, working, points table and sources. */
import { CALCULATORS, CITATIONS, DISCLAIMER, ValidationError, run, type CalculatorSpec, type InputField, type Result, type Warning } from "../../../src/calc.js";
import { flashDone } from "../feel.js";
import { optionPoints } from "../option-points.js";
import type { Ctx, Env, H } from "../dom.js";
import { patient, patientFields, URGENT_CALCS, cameFromApp, watchNavigation } from "../session.js";
import { aiAppLinks } from "../ai-apps.js";
import { aiPrompt, encodeShare, fieldHint, parseForm, resultAsText, showWorking, type RawForm } from "../model.js";

/** Indian units by default; the user can switch, and a share link keeps whatever they chose. */
const UNIT_DEFAULTS: Record<string, string> = { ureaUnit: "mg/dL urea", creatinineUnit: "mg/dL" };

export { optionPoints };

function fieldEl(h: H, spec: CalculatorSpec, f: InputField, raw: RawForm): HTMLElement {
  const id = `f-${f.name}`;
  const hint = fieldHint(f);
  const desc = h("small", { id: `${id}-desc`, class: "desc" }, f.description);
  const err = h("span", { id: `${id}-err`, class: "err", "data-error-for": f.name });
  if (f.type === "boolean") {
    return h("div", { class: "field check" },
      h("label", { class: "row", for: id },
        h("input", { type: "checkbox", id, name: f.name, "aria-describedby": `${id}-desc`, checked: raw[f.name] === true || raw[f.name] === "true" }),
        h("span", { class: "row-text" }, f.label)),
      desc, err);
  }
  if (f.type === "enum") {
    const current = typeof raw[f.name] === "string" ? (raw[f.name] as string) : (UNIT_DEFAULTS[f.name] ?? "");
    const opts = [...(f.optional ? [""] : []), ...(f.options ?? [])];
    return h("fieldset", { class: "field radios", "aria-describedby": `${id}-desc` },
      h("legend", {}, f.label, f.optional ? h("span", { class: "hint" }, " optional") : null),
      h("div", { class: "rows" }, ...opts.map((o, i) => {
        const p = optionPoints(o);
        return h("label", { class: "row opt" },
          h("input", { type: "radio", name: f.name, value: o, id: i === 0 ? id : undefined, checked: o === current }),
          h("span", { class: "row-text" }, o === "" ? "not set" : p ? p.text : o.replace(/-/g, " ")),
          p ? h("span", { class: "pts", "aria-hidden": "true" }, p.points) : null);
      })),
      desc, err);
  }
  return h("div", { class: "field" },
    h("label", { for: id }, f.label, hint ? h("span", { class: "hint" }, ` (${hint})`) : null),
    h("input", { type: "text", inputmode: "decimal", id, name: f.name, autocomplete: "off", spellcheck: "false", "aria-describedby": `${id}-desc ${id}-err`, enterkeyhint: "next",
      value: typeof raw[f.name] === "string" ? (raw[f.name] as string) : undefined }),
    desc, err);
}

function readForm(spec: CalculatorSpec, form: HTMLFormElement): RawForm {
  const raw: RawForm = {};
  for (const f of spec.inputs) {
    if (f.type === "boolean") raw[f.name] = (form.querySelector(`input[name="${f.name}"]`) as HTMLInputElement).checked;
    else if (f.type === "enum") raw[f.name] = (form.querySelector(`input[name="${f.name}"]:checked`) as HTMLInputElement | null)?.value ?? "";
    else raw[f.name] = (form.querySelector(`input[name="${f.name}"]`) as HTMLInputElement).value;
  }
  return raw;
}

const SEVERITY_WORD: Record<Warning["severity"], string> = { danger: "Danger", caution: "Caution", info: "Note" };
const warningEl = (h: H, w: Warning) => h("div", { class: `warn ${w.severity}`, role: w.severity === "danger" ? "alert" : undefined, "data-warning": w.code },
  h("strong", {}, `${SEVERITY_WORD[w.severity]}: `), w.message);

/** `shared` is the input without anything that only came from the Patient strip, so links and copied results carry only what the user typed into this calculator. */
function resultEl(h: H, env: Env, spec: CalculatorSpec, r: Result, input: Record<string, unknown>, shared: Record<string, unknown>): HTMLElement {
  const share = env.baseUrl + encodeShare(spec.id, shared);
  const outs = h("dl", { class: "outputs" }, ...Object.entries(r.outputs).map(([k, o]) =>
    h("div", { class: `out${o.capped ? " capped" : ""}`, "data-output": k },
      h("dt", {}, o.label),
      h("dd", {},
        h("span", { class: "val", "data-value": "" }, o.value === null ? "—" : String(o.value)),
        o.unit ? h("span", { class: "unit" }, ` ${o.unit}`) : null,
        o.capped ? h("span", { class: "badge", "data-capped": "" }, "Capped at maximum") : null,
        o.capped && o.uncapped !== undefined ? h("span", { class: "uncapped" }, `weight-based ${o.uncapped}${o.unit ? " " + o.unit : ""}`) : null))));
  const status = h("p", { class: "copy-status", role: "status" });
  const copy = async (text: string, what: string, btn?: EventTarget | null) => {
    try { await env.copy(text); status.textContent = `${what} copied.`; if (btn instanceof env.doc.defaultView!.HTMLElement) flashDone(btn); }
    catch { status.replaceChildren(h("textarea", { readonly: true, rows: "6", "aria-label": what }, text)); }
  };
  return h("section", { id: "result", class: "result", "aria-label": "Result" },
    outs,
    // Warnings sit directly under the answer, danger first.
    ...[...r.warnings].sort((a, b) => Number(b.severity === "danger") - Number(a.severity === "danger")).map((w) => warningEl(h, w)),
    r.interpretation.length ? h("ul", { class: "interp" }, ...r.interpretation.map((t) => h("li", {}, t))) : null,
    h("div", { class: "actions" },
      h("button", { type: "button", class: "primary", "data-action": "copy-result", onclick: (e) => void copy(resultAsText(spec, r, share), "Result with sources", e.currentTarget) }, "Copy result"),
      h("button", { type: "button", "data-action": "show-working", onclick: () => { const d = env.doc.querySelector<HTMLDetailsElement>("details.working"); if (d) { d.open = true; d.scrollIntoView?.({ block: "start" }); d.querySelector("summary")?.focus(); } } }, "Show working"),
      h("button", { type: "button", "data-action": "ask-ai", onclick: (e) => void copy(aiPrompt(spec, r, input, share), "AI prompt", e.currentTarget).then(() => { if (!status.querySelector("textarea")) status.append(" ", aiAppLinks(h)); }) }, "Ask your AI"),
      h("button", { type: "button", "data-action": "copy-link", onclick: (e) => void copy(share, "Link", e.currentTarget) }, "Copy link")),
    h("p", { class: "hint" }, "Ask your AI copies the result and its sources, ready to paste into ChatGPT, Gemini, Claude or another AI app. The AI then explains these numbers instead of working them out again."),
    status,
    h("p", { class: "meta" }, `Calculator ${r.calculator} ${r.calculatorVersion} · data ${r.dataVersion}`));
}

function errorsEl(h: H, errors: { field: string; message: string }[]): HTMLElement {
  return h("div", { class: "warn danger", role: "alert", id: "form-errors" },
    h("strong", {}, "Check the inputs: "), h("ul", {}, ...errors.map((e) => h("li", {}, e.message))));
}

export function calcPage(ctx: Ctx, id: string, raw: RawForm): HTMLElement {
  const { doc, env, h, prefs } = ctx;
  const spec = CALCULATORS.find((c) => c.id === id)!;
  prefs.touch(id);
  watchNavigation(doc.defaultView as (Window & typeof globalThis) | null);
  // "?from=emergency" is a hint for the screen only (back link, focus, row size); it never reaches a result.
  const fromEmergency = /[?&]from=emergency(?:&|$)/.test(doc.defaultView?.location.hash ?? "");
  const urgent = URGENT_CALCS.has(id);
  const out = h("div", { id: "out", "aria-live": "polite" });
  // Fields that hold a value from the Patient strip and that the user has not typed into themselves.
  const pFields = patientFields(spec);
  const prefilled = new Set<string>();
  const startRaw: RawForm = { ...raw };
  for (const { name, key } of pFields) if (startRaw[name] === undefined && patient.get()[key]) { startRaw[name] = patient.get()[key]; prefilled.add(name); }
  const form = h("form", { id: "calc-form", novalidate: true, autocomplete: "off" },
    ...spec.inputs.map((f) => fieldEl(h, spec, f, startRaw)));
  const typedOnly = (input: Record<string, unknown>) => Object.fromEntries(Object.entries(input).filter(([k]) => !prefilled.has(k)));
  // The bar at the foot of the screen follows the answers: how many are left, then the main result.
  const barText = h("span", { class: "bar-text" });
  const barBtn = h("button", { type: "button", class: "bar-btn", hidden: true }, "View result");
  const barWarn = h("p", { class: "bar-warn", hidden: true });
  const bar = h("div", { id: "calc-bar", class: "calc-bar", "aria-hidden": "true" }, h("div", { class: "bar-main" }, barText, barBtn), barWarn);
  barBtn.addEventListener("click", () => { const r = doc.getElementById("result"); r?.scrollIntoView?.({ block: "start" }); (r as HTMLElement | null)?.focus?.(); });
  const left = (n: number) => `Answer ${n} more item${n === 1 ? "" : "s"}`;
  const setBar = (text: string | Node[], ready: boolean, danger = false, warn: Warning | null = null) => {
    barWarn.hidden = !warn; barWarn.textContent = warn ? `${SEVERITY_WORD[warn.severity]}: ${warn.message}` : "";
    barText.replaceChildren(...(typeof text === "string" ? [text] : text)); barBtn.hidden = !ready; if (ready) bar.removeAttribute("aria-hidden"); else bar.setAttribute("aria-hidden", "true"); bar.classList.toggle("ready", ready); bar.classList.toggle("has-danger", danger);
  };
  const required = spec.inputs.filter((f) => f.type !== "boolean" && !f.optional).length;
  setBar(required ? left(required) : "Tick what applies", false);

  const clearFlags = () => {
    form.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
    form.querySelectorAll("[data-error-for]").forEach((e) => (e.textContent = ""));
  };
  const flag = (field: string, message: string) => {
    form.querySelector(`[name="${field}"]`)?.setAttribute("aria-invalid", "true");
    const slot = form.querySelector(`[data-error-for="${field}"]`); if (slot) slot.textContent = message;
  };
  const showResult = (input: Record<string, unknown>) => {
    const r = run(spec, input);
    out.replaceChildren(resultEl(h, env, spec, r, input, typedOnly(input)));
    env.replaceHash(encodeShare(spec.id, typedOnly(input)));
    const [, main] = Object.entries(r.outputs)[0] ?? [];
    const danger = r.warnings.some((w) => w.severity === "danger");
    setBar(main ? [h("span", { class: "bar-label" }, main.label), h("span", { class: "bar-val" }, `${main.value === null ? "—" : String(main.value)}${main.unit ? " " + main.unit : ""}`),
      main.capped || danger ? h("span", { class: "bar-note" }, `${main.capped ? "Capped at maximum" : ""}${main.capped && danger ? " · " : ""}${danger ? "Read the warning" : ""}`) : null].filter((n): n is HTMLElement => !!n) : "Result ready", true, danger,
      r.warnings.find((w) => w.severity === "danger") ?? r.warnings.find((w) => w.severity === "caution") ?? null);
  };
  const rangeMessage = (e: ValidationError) => `${spec.inputs.find((f) => f.name === e.field)?.label ?? e.field} ${e.message.slice(e.field.length + 2)}`;

  /** Full check, as when a form is sent: every problem is shown, missing answers included. */
  const compute = () => {
    clearFlags();
    const { input, errors } = parseForm(spec, readForm(spec, form));
    if (errors.length) { errors.forEach((e) => flag(e.field, e.message)); out.replaceChildren(errorsEl(h, errors)); setBar("Check the inputs", false); return; }
    try { showResult(input); } catch (e) {
      if (!(e instanceof ValidationError)) throw e;
      const msg = rangeMessage(e);
      flag(e.field, msg); out.replaceChildren(errorsEl(h, [{ field: e.field, message: msg }])); setBar("Check the inputs", false);
    }
  };
  /** Live check while answering: unanswered items are counted, not flagged. A value still being typed
   *  is only flagged once the field is left ("settled"). */
  const live = (settled: boolean) => {
    clearFlags();
    const { input, errors } = parseForm(spec, readForm(spec, form));
    const missing = errors.filter((e) => e.message.endsWith(" is required"));
    const invalid = errors.filter((e) => !missing.includes(e));
    if (invalid.length && settled) { invalid.forEach((e) => flag(e.field, e.message)); out.replaceChildren(errorsEl(h, invalid)); setBar("Check the inputs", false); return; }
    if (errors.length) { out.replaceChildren(); setBar(missing.length ? left(missing.length) : "Check the inputs", false); return; }
    try { showResult(input); } catch (e) {
      if (!(e instanceof ValidationError)) throw e;
      out.replaceChildren();
      if (settled) { const msg = rangeMessage(e); flag(e.field, msg); out.replaceChildren(errorsEl(h, [{ field: e.field, message: msg }])); }
      setBar("Check the inputs", false);
    }
  };
  form.addEventListener("input", (e) => {
    const t = e.target as HTMLInputElement;
    if (prefilled.delete(t.name) || t.type === "text") {
      // Typing into a weight or age field here also sets it for the next calculator.
      const pf = pFields.find((x) => x.name === t.name);
      if (pf) { patient.set(pf.key, t.value); showStrip(); }
    }
    live(t.type === "radio" || t.type === "checkbox"); });
  form.addEventListener("change", () => live(true));
  form.addEventListener("submit", (e) => { e.preventDefault(); compute(); });

  // ---- Patient strip: weight and age held in memory for this session only ----
  const stripIn = (key: "weightKg" | "ageYears", label: string, unit: string) => {
    const inp = h("input", { type: "text", inputmode: "decimal", id: `p-${key}`, name: `patient-${key}`, autocomplete: "off", spellcheck: "false", enterkeyhint: "next", "data-patient": key, value: patient.get()[key] || undefined });
    return { inp, el: h("div", { class: "p-field" }, h("label", { for: `p-${key}` }, label, h("span", { class: "hint" }, ` (${unit})`)), inp) };
  };
  const pw = stripIn("weightKg", "Weight", "kg"), pa = stripIn("ageYears", "Age", "years");
  function showStrip() { for (const x of [pw, pa]) { const k = x.inp.getAttribute("data-patient") as "weightKg" | "ageYears"; if (doc.activeElement !== x.inp) x.inp.value = patient.get()[k]; } }
  /** Puts the strip's values into this calculator's fields: untouched and empty ones follow the strip. */
  const applyStrip = (forced: "weightKg" | "ageYears") => {
    for (const { name, key } of pFields) {
      if (key !== forced) continue;
      const el = form.querySelector(`input[name="${name}"]`) as HTMLInputElement;
      el.value = patient.get()[key];
      if (el.value) prefilled.add(name); else prefilled.delete(name);
    }
    live(false);
  };
  for (const x of [pw, pa]) x.inp.addEventListener("input", () => {
    const k = x.inp.getAttribute("data-patient") as "weightKg" | "ageYears";
    patient.set(k, x.inp.value); applyStrip(k);
  });
  const clearBtn = h("button", { type: "button", class: "p-clear", "data-action": "clear-patient" }, "Clear patient");
  clearBtn.addEventListener("click", () => {
    patient.clear(); showStrip(); foldStrip(true);
    for (const { name } of pFields) if (prefilled.has(name)) { (form.querySelector(`input[name="${name}"]`) as HTMLInputElement).value = ""; prefilled.delete(name); }
    live(false);
  });
  // Once a value is in, the strip folds to one line ("Weight 70 kg · Age 40 years") that opens again on tap.
  const chip = h("button", { type: "button", class: "p-chip", "data-action": "edit-patient", "aria-expanded": "false" });
  const body = h("div", { class: "p-body" },
    h("div", { class: "p-fields" }, pw.el, pa.el, clearBtn),
    h("p", { class: "hint" }, "Kept in memory only and cleared when you reload. Not added to share links or copied results unless you type it into the calculator itself."));
  const strip = pFields.length ? h("section", { class: "patient", "aria-labelledby": "patient-h", "data-patient-strip": "" },
    h("h2", { id: "patient-h" }, "Patient", h("span", { class: "hint" }, " (this session only)")), chip, body) : null;
  const patientLine = () => {
    const v = patient.get(); const parts: string[] = [];
    if (v.weightKg) parts.push(`Weight ${v.weightKg} kg`);
    if (v.ageYears) parts.push(`Age ${v.ageYears} years`);
    return parts.join(" · ");
  };
  const foldStrip = (fold: boolean) => {
    const line = patientLine();
    const folded = fold && line !== "";
    chip.hidden = !folded; body.hidden = folded;
    chip.setAttribute("aria-expanded", String(!folded));
    chip.replaceChildren(h("span", { class: "p-line" }, line), h("span", { class: "p-edit" }, "Edit"));
    chip.setAttribute("aria-label", `Patient: ${line}. Edit`);
  };
  foldStrip(true);
  chip.addEventListener("click", () => { foldStrip(false); pw.inp.focus(); });
  strip?.addEventListener("focusout", (e) => {
    const next = (e as FocusEvent).relatedTarget as Node | null;
    if (next && strip.contains(next)) return;
    if (!next && doc.activeElement && strip.contains(doc.activeElement)) return;
    foldStrip(true);
  });

  const favLabel = (on: boolean) => (on ? "★ Favourite" : "☆ Favourite");
  const fav = h("button", { type: "button", class: "fav", "aria-pressed": String(prefs.isFavourite(id)), "aria-label": `Favourite: ${spec.name}` }, favLabel(prefs.isFavourite(id)));
  fav.addEventListener("click", () => { const on = prefs.toggleFavourite(id); fav.setAttribute("aria-pressed", String(on)); fav.textContent = favLabel(on); });
  const reviewed = spec.review.status === "reviewed";
  const statusChip = h("span", { class: `status-chip ${spec.review.status}`, "data-review-status": spec.review.status },
    h("span", { "aria-hidden": "true" }, reviewed ? "✓ " : "! "), reviewed ? "Reviewed" : "Not reviewed");

  const working = showWorking(spec);
  // Worked examples come from the test suite, which is large: load it only when a calculator page opens.
  const exList = h("ul", {});
  const exSummary = h("summary", {}, "Worked examples from the test suite");
  const exBox = h("details", { class: "examples" }, exSummary, exList);
  ctx.track(import("../../../test/vectors.js").then(({ VECTORS }) => {
    const examples = VECTORS.filter((v) => v.calc === id);
    exSummary.textContent = `Worked examples from the test suite (${examples.length})`;
    exList.replaceChildren(...examples.map((v) => h("li", {}, h("a", { href: encodeShare(id, v.input), class: "tap" }, v.name))));
    if (!examples.length) exBox.remove();
  }));
  const calcInput = h("div", { class: "calc-input" }, strip, form);
  // Enter moves to the next number field; on the last one it works out the answer and closes the keyboard.
  calcInput.addEventListener("keydown", (e) => {
    const k = e as KeyboardEvent; const t = k.target as HTMLInputElement;
    if (k.key !== "Enter" || t.tagName !== "INPUT" || t.type !== "text") return;
    k.preventDefault();
    const all = [...calcInput.querySelectorAll<HTMLInputElement>('input[type="text"]')];
    const next = all[all.indexOf(t) + 1];
    if (next) { next.focus(); next.select?.(); return; }
    compute(); t.blur(); (doc.getElementById("result") as HTMLElement | null)?.scrollIntoView?.({ block: "start" });
  });
  // Back goes to where the user came from (Emergency, the list, a search); a direct visit falls back to the list.
  const backLink = h("a", { href: fromEmergency ? "#/emergency" : "#/calcs", "data-back": "", class: "tap" }, fromEmergency ? "← Emergency" : cameFromApp() ? "← Back" : "← Calculators");
  backLink.addEventListener("click", (e) => { if (cameFromApp() && doc.defaultView) { e.preventDefault(); doc.defaultView.history.back(); } });
  // In an emergency the inputs come first; the explanation moves below the answer (the status chip and review line stay on top).
  const compact = urgent || fromEmergency;
  const explainer = h("div", { class: "explainer" },
    h("p", { class: "summary" }, h("strong", {}, "What it does. "), spec.summary),
    spec.limitations[0] ? h("p", {}, h("strong", {}, "Check before use. "), spec.limitations[0]) : null);
  const view = h("main", { id: "main", class: `calc-page${urgent || fromEmergency ? " urgent" : ""}`, "data-calc": id },
    h("p", { class: "crumb" }, backLink),
    h("div", { class: "title-row" }, h("h1", {}, spec.name), statusChip, fav),
    h("p", { class: `review ${spec.review.status}` }, spec.review.status === "reviewed"
      ? `Clinically reviewed by ${spec.review.reviewer} on ${spec.review.date}.`
      : "Not yet reviewed by a clinician. Every number is cited and tested, but check it against the source and your local protocol."),
    ...(compact ? [] : [explainer]),
    // On wide screens the inputs and the result sit side by side, so the result stays in view while you type.
    h("div", { class: "calc-body" }, calcInput, out),
    ...(compact ? [explainer] : []),
    ...(working.length ? [h("details", { class: "working" }, h("summary", {}, "Constants and sources"),
      h("p", {}, spec.summary),
      h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Constant"), h("th", {}, "Value"), h("th", {}, "Source line"))),
        h("tbody", {}, ...working.map((w) => h("tr", {},
          h("td", {}, h("code", {}, w.path)),
          h("td", {}, `${w.constant.value} ${w.constant.unit}`),
          h("td", {}, h("a", { href: w.citation.url, target: "_blank", rel: "noopener noreferrer" }, w.citation.title), `, ${w.constant.locator}`, w.constant.note ? h("small", {}, ` ${w.constant.note}`) : null))))))] : []),
    ...(spec.pointsTable ? [h("details", { class: "points" }, h("summary", {}, "Show points table"),
      spec.sourceCheck ? h("p", {}, `Checked against ${CITATIONS[spec.sourceCheck.citation]?.title ?? spec.sourceCheck.citation}, ${spec.sourceCheck.locator} (${spec.sourceCheck.check === "read" ? "full source read" : spec.sourceCheck.check === "abstract" ? "abstract only" : "a published reproduction"}).${spec.sourceCheck.note ? " " + spec.sourceCheck.note : ""}`) : null,
      h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Item"), h("th", {}, "Finding"), h("th", {}, "Points"))),
        h("tbody", {}, ...spec.pointsTable.map((r) => h("tr", {},
          h("td", {}, r.item), h("td", {}, r.choice), h("td", {}, r.points === null ? "not added" : String(r.points)))))))] : []),
    exBox,
    h("h2", {}, "Limits of use"), h("ul", {}, ...spec.limitations.map((l) => h("li", {}, l))),
    h("h2", {}, "Sources"), h("ul", { class: "sources" }, ...spec.citations.map((cid) => {
      const c = CITATIONS[cid] ?? null;
      return c ? h("li", {}, h("a", { href: c.url, target: "_blank", rel: "noopener noreferrer" }, c.title), `. ${c.publisher}, ${c.edition}.`) : h("li", {}, cid);
    })),
    h("p", { class: "disclaimer" }, DISCLAIMER),
    bar);

  const texts = [...form.querySelectorAll<HTMLInputElement>('input[type="text"]')];
  texts[texts.length - 1]?.setAttribute("enterkeyhint", "done");
  // A shared link with every required input filled computes straight away.
  if (spec.inputs.some((f) => startRaw[f.name] !== undefined) && parseForm(spec, startRaw).errors.length === 0) compute();
  else if (prefilled.size) live(false);
  // A tick list has nothing to answer first, and "nothing ticked" is a real score: show it at once instead of leaving the page blank.
  else if (required === 0) live(false);
  // Opened from Emergency: put the cursor in the first empty number field once the screen is in place.
  if (fromEmergency) setTimeout(() => {
    const first = [...form.querySelectorAll<HTMLInputElement>('input[type="text"]')].find((i) => i.value === "");
    if (first?.isConnected) first.focus({ preventScroll: false });
  }, 0);
  return view;
}
