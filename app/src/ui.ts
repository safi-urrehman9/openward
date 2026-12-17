/**
 * The app's screens. All text goes in through textContent (never innerHTML), so nothing typed or shared
 * can inject markup. mount() takes its environment as arguments so the same code runs in the browser
 * and under jsdom in the release test that pushes every cited vector through this UI.
 */
import { CALCULATORS, CITATIONS, DATA_VERSION, DISCLAIMER, ValidationError, run, type CalculatorSpec, type InputField, type Result, type Warning } from "../../src/calc.js";
import type { Env, H, Ctx } from "./dom.js";
export type { Env } from "./dom.js";
import { Study } from "./study.js";
import { CATEGORY_LABELS, CONNECTOR_URL, Prefs, aiPrompt, decodeRoute, encodeShare, fieldHint, parseForm, resultAsText, search, showWorking, type RawForm } from "./model.js";

export const APP_NAME = "OpenWard"; // chosen by the owner on 2026-12-15
export const APP_VERSION = "0.9.0";

/** Indian units by default; the user can switch, and a share link keeps whatever they chose. */
const UNIT_DEFAULTS: Record<string, string> = { ureaUnit: "mg/dL urea", creatinineUnit: "mg/dL" };



/** Score options are written "4 Spontaneous"; the number becomes a badge at the end of the row.
 *  Age ranges such as "1 to 4 years" are not points, so they stay as written. */
export function optionPoints(option: string): { points: string; text: string } | null {
  const m = /^(-?\d+|NT)\s+(?!to\b|or\b)(.+)$/.exec(option);
  return m ? { points: m[1], text: m[2] } : null;
}

export function mount(root: HTMLElement, env: Env) {
  const { doc } = env;
  const prefs = new Prefs(env.storage);
  const study = new Study(env.storage, env.clock);

  // Keyboard: "/" jumps to the search box on any page that has one, as on most search-led sites.
  doc.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    const box = doc.querySelector<HTMLInputElement>("#search, #w-search, #abx-search");
    if (!box) return;
    e.preventDefault();
    box.focus();
  });

  const h: H = (tag, attrs = {}, ...kids) => {
    const el = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === false) continue;
      if (typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    }
    for (const c of kids) if (c !== null && c !== undefined && c !== false) el.append(typeof c === "string" ? doc.createTextNode(c) : c);
    return el;
  }

  // ---------------- Shell: top bar, side menu and the six tabs ----------------
  const SVG_NS = "http://www.w3.org/2000/svg";
  /** Inline line icons. Paths are fixed strings in this file, never anything typed or shared. */
  const ICONS: Record<string, string> = {
    home: "M3.5 11 12 4l8.5 7v8.5a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z",
    cases: "M12 3.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7z M5 20.5c0-4 3-6.5 7-6.5s7 2.5 7 6.5",
    ecg: "M2 12h4l2-5 4 10 3-8 2 3h5",
    abx: "M4.9 12.1l7.2-7.2a4.6 4.6 0 0 1 6.5 6.5l-7.2 7.2a4.6 4.6 0 0 1-6.5-6.5z M8.5 8.5l7 7",
    fluids: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
    calcs: "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M8 7h8v3H8z M8 14h1 M11.5 14h1 M15 14h1 M8 17.5h1 M11.5 17.5h1 M15 17.5h1",
    menu: "M4 7h16M4 12h16M4 17h16",
    plus: "M12 6.5v11M6.5 12h11",
  };
  function icon(name: string, cls = "icon"): SVGSVGElement {
    const svg = doc.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("class", cls); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
    const path = doc.createElementNS(SVG_NS, "path");
    path.setAttribute("d", ICONS[name]);
    svg.append(path);
    return svg;
  }

  /** Light screens (Daylight) is a choice kept on this device; the default is the Monitor look. */
  const THEME_KEY = "ow.theme";
  let themeNow: boolean | null = null; // this visit's choice, used when storage is blocked
  const lightOn = () => { if (themeNow !== null) return themeNow; try { return env.storage?.getItem(THEME_KEY) === "day"; } catch { return false; } };
  const applyTheme = () => { if (lightOn()) doc.documentElement.setAttribute("data-theme", "day"); else doc.documentElement.removeAttribute("data-theme"); };
  applyTheme();

  function header(): HTMLElement {
    const menu = h("div", { id: "menu", class: "menu", hidden: true },
      h("nav", { "aria-label": "More" },
        h("a", { href: "#/study" }, "Study and review"),
        h("a", { href: "#/world" }, "Take the tour"),
        h("a", { href: "#/about" }, "About, privacy and versions"),
        h("a", { href: "#/about" }, "Use with your AI assistant")));
    const theme = h("button", { type: "button", id: "theme-toggle", "aria-pressed": String(lightOn()) }, lightOn() ? "Light screens: on" : "Light screens: off");
    theme.addEventListener("click", () => {
      const on = !lightOn();
      themeNow = on;
      try { env.storage?.setItem(THEME_KEY, on ? "day" : "monitor"); } catch { /* blocked: the choice lasts this visit */ }
      applyTheme();
      theme.setAttribute("aria-pressed", String(on)); theme.textContent = on ? "Light screens: on" : "Light screens: off";
    });
    menu.append(theme, h("p", { class: "menu-note" }, "Free for everyone. Nothing you type leaves this device."));
    const btn = h("button", { type: "button", class: "menu-btn", "aria-label": "Menu", "aria-expanded": "false", "aria-controls": "menu" }, icon("menu"));
    const setOpen = (open: boolean) => { menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
    btn.addEventListener("click", () => setOpen(menu.hasAttribute("hidden")));
    menu.addEventListener("click", (e) => { if ((e.target as HTMLElement).tagName === "A") setOpen(false); });
    menu.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Escape") { setOpen(false); btn.focus(); } });
    return h("header", { class: "top" },
      h("a", { href: "#/", class: "brand-link", "aria-label": `${APP_NAME} home` },
        h("span", { class: "mark" }, icon("plus")),
        h("span", { class: "brand-text" }, h("span", { class: "brand" }, APP_NAME), h("span", { class: "tagline" }, "Free clinical tools, offline"))),
      btn, menu);
  }

  const TABS: Array<[string, string, string]> = [["home", "#/", "Home"], ["cases", "#/cases", "Cases"], ["ecg", "#/ecg", "ECG"], ["abx", "#/abx", "Antibiotics"], ["fluids", "#/fluids", "Fluids"], ["calcs", "#/calcs", "Calculators"]];
  function tabBar(view: string): HTMLElement {
    const active = view === "calc" ? "calcs" : view === "drugs" ? "abx" : view;
    return h("nav", { class: "tabs", "aria-label": "Sections" }, ...TABS.map(([key, href, label]) =>
      h("a", { href, class: "tab", "data-tab": key, "aria-current": key === active ? "page" : undefined }, icon(key), h("span", {}, label))));
  }

  function calcLink(c: CalculatorSpec): HTMLElement {
    return h("li", {}, h("a", { href: `#/c/${c.id}`, class: "calc-link", "data-calc-link": c.id, "data-cat": c.category },
      h("span", { class: "name" }, c.name), h("span", { class: "sub" }, c.summary)));
  }

  // ---------------- Calculators tab ----------------
  function calcsPage(): HTMLElement {
    const list = h("div", { id: "calcs-list" });
    const fill = (q: string) => {
      list.replaceChildren();
      if (q.trim()) {
        const found = search(q);
        list.append(h("h2", { class: "group-label" }, found.length ? `${found.length} match${found.length === 1 ? "" : "es"}` : "No matches"),
          found.length ? h("ul", { class: "calcs" }, ...found.map(calcLink)) : h("p", {}, "Try a drug, a score or an organ, for example phenytoin, eGFR or snake."));
        return;
      }
      const byId = (ids: string[]) => ids.map((id) => CALCULATORS.find((c) => c.id === id)!).filter(Boolean);
      const favs = byId(prefs.favourites()), recent = byId(prefs.recent()).filter((c) => !prefs.isFavourite(c.id));
      if (favs.length) list.append(h("h2", { class: "group-label" }, "Favourites"), h("ul", { class: "calcs" }, ...favs.map(calcLink)));
      if (recent.length) list.append(h("h2", { class: "group-label" }, "Recent"), h("ul", { class: "calcs" }, ...recent.map(calcLink)));
      for (const [cat, label] of Object.entries(CATEGORY_LABELS)) {
        const cs = CALCULATORS.filter((c) => c.category === cat);
        if (cs.length) list.append(h("h2", { class: "group-label", "data-cat": cat }, label), h("ul", { class: "calcs" }, ...cs.map(calcLink)));
      }
    };
    const box = h("input", { type: "search", id: "search", placeholder: "Search: phenytoin, eGFR, snake…", "aria-label": "Search calculators", autocomplete: "off",
      oninput: (e) => fill((e.target as HTMLInputElement).value) });
    fill("");
    return h("main", { id: "main", class: "tools" },
      h("h1", {}, "Calculators"),
      h("p", { class: "lede" }, `${CALCULATORS.length} scores and doses, grouped by system. Each one lists the source behind its numbers.`),
      box, h("p", { class: "keyhint" }, "Press / to search"), list);
  }

  // ---------------- Fluids tab ----------------
  const FLUID_GROUPS: Array<[string, string[]]> = [
    ["How much to give", ["maintenance-fluids", "burns-fluids", "lund-browder"]],
    ["Sodium and water", ["corrected-sodium", "sodium-correction", "free-water-deficit", "osmolal-gap"]],
    ["Potassium, calcium and acid-base", ["potassium-infusion", "corrected-calcium", "abg"]],
  ];
  function fluidsPage(): HTMLElement {
    const byId = (id: string) => CALCULATORS.find((c) => c.id === id);
    const infusates = byId("sodium-correction")?.inputs.find((f) => f.name === "infusate")?.options ?? [];
    const rows = infusates.map((o) => /^(.*) \((\d+)\)$/.exec(o)).filter((m): m is RegExpExecArray => m !== null);
    return h("main", { id: "main", class: "fluids-page" },
      h("h1", {}, "Fluids"),
      h("p", { class: "review" }, "Not yet reviewed by a clinician. Each tool cites NICE, MSF or the drug label it comes from; check the result against your local protocol."),
      ...FLUID_GROUPS.flatMap(([label, ids]) => [h("h2", { class: "group-label" }, label), h("ul", { class: "calcs" }, ...ids.map(byId).filter((c): c is CalculatorSpec => !!c).map(calcLink))]),
      ...(rows.length ? [h("h2", { class: "group-label" }, "Sodium in common fluids"),
        h("p", { class: "lede" }, "Sodium plus potassium per litre, as used by the sodium correction calculator."),
        h("table", { class: "fluid-table" }, h("thead", {}, h("tr", {}, h("th", {}, "Fluid"), h("th", {}, "mmol/L"))),
          h("tbody", {}, ...rows.map((m) => h("tr", {}, h("td", {}, m[1]), h("td", {}, m[2])))))] : []),
      h("p", {}, h("a", { href: "#/calcs" }, `All ${CALCULATORS.length} calculators`)),
      h("p", { class: "disclaimer" }, DISCLAIMER));
  }

  // ---------------- Home ----------------
  /** A decorative monitor trace for the greeting card: a fixed shape, not a reading of anything. */
  function traceSvg(): SVGSVGElement {
    const svg = doc.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 320 48"); svg.setAttribute("class", "trace"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("preserveAspectRatio", "none");
    const beat = (x: number) => `${x},30 ${x + 14},30 ${x + 18},27 ${x + 22},30 ${x + 28},30 ${x + 31},34 ${x + 35},6 ${x + 39},40 ${x + 42},30 ${x + 52},30 ${x + 58},24 ${x + 64},30 ${x + 80},30`;
    const line = doc.createElementNS(SVG_NS, "polyline");
    line.setAttribute("points", [0, 80, 160, 240].map(beat).join(" "));
    svg.append(line);
    return svg;
  }

  function home(): HTMLElement {
    const now = new Date(env.clock?.now() ?? Date.now());
    const hour = now.getHours();
    const greeting = hour < 5 ? "Good evening" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const dueCount = study.due().length;
    const st = study.stats();
    const byId = (ids: string[]) => ids.map((id) => CALCULATORS.find((c) => c.id === id)!).filter(Boolean);

    const practice = h("ul", { class: "practice", id: "practice" });
    let more: ((q: string) => HTMLElement[]) | null = null;
    pending.push(import("./pages/home.js").then((m) => {
      practice.replaceChildren(...m.practiceCards(ctx));
      more = (q) => m.searchMore(ctx, q);
      if (box.value.trim()) fill(box.value);
    }));

    const dashboard = (): HTMLElement[] => {
      const favs = byId(prefs.favourites()), recent = byId(prefs.recent()).filter((c) => !prefs.isFavourite(c.id));
      return [
        h("section", { class: "today", "aria-label": "Today" },
          h("p", { class: "greet" }, greeting),
          h("p", { class: "date" }, now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })),
          traceSvg(),
          h("dl", { class: "stats" },
            h("div", {}, h("dt", {}, "day streak"), h("dd", { id: "stat-streak" }, String(st.streak))),
            h("div", {}, h("dt", {}, "answered"), h("dd", { id: "stat-answers" }, String(st.answers))),
            h("div", {}, h("dt", {}, "accuracy"), h("dd", { id: "stat-accuracy" }, st.accuracy === null ? "–" : `${st.accuracy}%`)),
            h("div", {}, h("dt", {}, "due today"), h("dd", { id: "stat-due" }, String(dueCount))))),
        h("div", { class: "section-head" }, h("h2", {}, "Today's practice"), h("span", { class: "hint" }, "New at midnight")),
        practice,
        ...(favs.length ? [h("h2", {}, "Favourites"), h("ul", { class: "calcs" }, ...favs.map(calcLink))] : []),
        ...(recent.length ? [h("h2", {}, favs.length ? "Recent" : "Continue"), h("ul", { class: "calcs" }, ...recent.slice(0, 4).map(calcLink))] : []),
        h("h2", {}, "Quick calculators"),
        h("ul", { class: "chips" }, ...byId(["gcs", "nihss", "curb65", "cockcroft-gault", "qsofa", "news2"]).map((c) =>
          h("li", {}, h("a", { href: `#/c/${c.id}`, class: "chip" }, c.name.replace(/ \(.*\)$/, "")))),
          h("li", {}, h("a", { href: "#/calcs", class: "chip all" }, `All ${CALCULATORS.length}`))),
        h("p", { class: "disclaimer" }, DISCLAIMER),
      ];
    };

    const list = h("div", { id: "home-list" });
    const fill = (q: string) => {
      if (!q.trim()) { list.replaceChildren(...dashboard()); return; }
      const found = search(q);
      const others = more ? more(q) : [];
      list.replaceChildren(
        h("h2", {}, found.length || others.length ? `${found.length} calculator${found.length === 1 ? "" : "s"}` : "No matches"),
        found.length ? h("ul", { class: "calcs" }, ...found.map(calcLink)) : h("p", {}, "Try a drug, a score or an organ, for example phenytoin, eGFR or snake."),
        ...others);
    };
    const box = h("input", { type: "search", id: "search", placeholder: "Search tools, drugs, antibiotics, cases", "aria-label": "Search everything", autocomplete: "off",
      oninput: (e) => fill((e.target as HTMLInputElement).value) });
    fill("");
    return h("main", { id: "main", class: "home" }, h("h1", { class: "visually-hidden" }, `${APP_NAME} home`), box, h("p", { class: "keyhint" }, "Press / to search"), list);
  }

  // ---------------- Calculator ----------------
  function fieldEl(spec: CalculatorSpec, f: InputField, raw: RawForm): HTMLElement {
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
      h("input", { type: "text", inputmode: "decimal", id, name: f.name, autocomplete: "off", spellcheck: "false", "aria-describedby": `${id}-desc ${id}-err`,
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
  const warningEl = (w: Warning) => h("div", { class: `warn ${w.severity}`, role: w.severity === "danger" ? "alert" : undefined, "data-warning": w.code },
    h("strong", {}, `${SEVERITY_WORD[w.severity]}: `), w.message);

  function resultEl(spec: CalculatorSpec, r: Result, input: Record<string, unknown>): HTMLElement {
    const share = env.baseUrl + encodeShare(spec.id, input);
    const outs = h("dl", { class: "outputs" }, ...Object.entries(r.outputs).map(([k, o]) =>
      h("div", { class: `out${o.capped ? " capped" : ""}`, "data-output": k },
        h("dt", {}, o.label),
        h("dd", {},
          h("span", { class: "val", "data-value": "" }, o.value === null ? "—" : String(o.value)),
          o.unit ? h("span", { class: "unit" }, ` ${o.unit}`) : null,
          o.capped ? h("span", { class: "badge", "data-capped": "" }, "Capped at maximum") : null,
          o.capped && o.uncapped !== undefined ? h("span", { class: "uncapped" }, `weight-based ${o.uncapped}${o.unit ? " " + o.unit : ""}`) : null))));
    const status = h("p", { class: "copy-status", role: "status" });
    const copy = async (text: string, what: string) => {
      try { await env.copy(text); status.textContent = `${what} copied.`; }
      catch { status.replaceChildren(h("textarea", { readonly: true, rows: "6", "aria-label": what }, text)); }
    };
    return h("section", { id: "result", class: "result", "aria-label": "Result" },
      ...r.warnings.filter((w) => w.severity === "danger").map(warningEl),
      outs,
      ...r.warnings.filter((w) => w.severity !== "danger").map(warningEl),
      r.interpretation.length ? h("ul", { class: "interp" }, ...r.interpretation.map((t) => h("li", {}, t))) : null,
      h("div", { class: "actions" },
        h("button", { type: "button", "data-action": "ask-ai", onclick: () => void copy(aiPrompt(spec, r, input, share), "Prompt for your AI app") }, "Ask your AI"),
        h("button", { type: "button", "data-action": "copy-result", onclick: () => void copy(resultAsText(spec, r, share), "Result with sources") }, "Copy result"),
        h("button", { type: "button", "data-action": "copy-link", onclick: () => void copy(share, "Share link") }, "Copy share link")),
      h("p", { class: "hint" }, "Ask your AI copies the result and its sources, ready to paste into ChatGPT, Gemini, Claude or any AI app, so it explains these numbers instead of working them out again."),
      status,
      h("p", { class: "meta" }, `Calculator ${r.calculator} ${r.calculatorVersion} · data ${r.dataVersion}`));
  }

  function errorsEl(errors: { field: string; message: string }[]): HTMLElement {
    return h("div", { class: "warn danger", role: "alert", id: "form-errors" },
      h("strong", {}, "Check the inputs: "), h("ul", {}, ...errors.map((e) => h("li", {}, e.message))));
  }

  function calc(id: string, raw: RawForm): HTMLElement {
    const spec = CALCULATORS.find((c) => c.id === id)!;
    prefs.touch(id);
    const out = h("div", { id: "out", "aria-live": "polite" });
    const form = h("form", { id: "calc-form", novalidate: true, autocomplete: "off" },
      ...spec.inputs.map((f) => fieldEl(spec, f, raw)));
    // The bar at the foot of the screen follows the answers: how many are left, then the main result.
    const barText = h("span", { class: "bar-text" });
    const barBtn = h("button", { type: "button", class: "bar-btn", hidden: true }, "See result");
    const bar = h("div", { id: "calc-bar", class: "calc-bar", "aria-hidden": "true" }, barText, barBtn);
    barBtn.addEventListener("click", () => { const r = doc.getElementById("result"); r?.scrollIntoView?.({ block: "start" }); (r as HTMLElement | null)?.focus?.(); });
    const left = (n: number) => `Answer ${n} more item${n === 1 ? "" : "s"}`;
    const setBar = (text: string, ready: boolean, danger = false) => {
      barText.textContent = text; barBtn.hidden = !ready; bar.classList.toggle("ready", ready); bar.classList.toggle("has-danger", danger);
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
      out.replaceChildren(resultEl(spec, r, input));
      env.replaceHash(encodeShare(spec.id, input));
      const [, main] = Object.entries(r.outputs)[0] ?? [];
      const danger = r.warnings.some((w) => w.severity === "danger");
      setBar(main ? `${main.label}: ${main.value === null ? "—" : String(main.value)}${main.unit ? " " + main.unit : ""}${danger ? " · read the warning" : ""}` : "Result ready", true, danger);
    };
    const rangeMessage = (e: ValidationError) => `${spec.inputs.find((f) => f.name === e.field)?.label ?? e.field} ${e.message.slice(e.field.length + 2)}`;

    /** Full check, as when a form is sent: every problem is shown, missing answers included. */
    const compute = () => {
      clearFlags();
      const { input, errors } = parseForm(spec, readForm(spec, form));
      if (errors.length) { errors.forEach((e) => flag(e.field, e.message)); out.replaceChildren(errorsEl(errors)); setBar("Check the inputs", false); return; }
      try { showResult(input); } catch (e) {
        if (!(e instanceof ValidationError)) throw e;
        const msg = rangeMessage(e);
        flag(e.field, msg); out.replaceChildren(errorsEl([{ field: e.field, message: msg }])); setBar("Check the inputs", false);
      }
    };
    /** Live check while answering: unanswered items are counted, not flagged. A value still being typed
     *  is only flagged once the field is left ("settled"). */
    const live = (settled: boolean) => {
      clearFlags();
      const { input, errors } = parseForm(spec, readForm(spec, form));
      const missing = errors.filter((e) => e.message.endsWith(" is required"));
      const invalid = errors.filter((e) => !missing.includes(e));
      if (invalid.length && settled) { invalid.forEach((e) => flag(e.field, e.message)); out.replaceChildren(errorsEl(invalid)); setBar("Check the inputs", false); return; }
      if (errors.length) { out.replaceChildren(); setBar(missing.length ? left(missing.length) : "Check the inputs", false); return; }
      try { showResult(input); } catch (e) {
        if (!(e instanceof ValidationError)) throw e;
        out.replaceChildren();
        if (settled) { const msg = rangeMessage(e); flag(e.field, msg); out.replaceChildren(errorsEl([{ field: e.field, message: msg }])); }
        setBar("Check the inputs", false);
      }
    };
    form.addEventListener("input", (e) => { const t = e.target as HTMLInputElement; live(t.type === "radio" || t.type === "checkbox"); });
    form.addEventListener("change", () => live(true));
    form.addEventListener("submit", (e) => { e.preventDefault(); compute(); });

    const fav = h("button", { type: "button", class: "fav", "aria-pressed": String(prefs.isFavourite(id)) }, prefs.isFavourite(id) ? "★ Favourite" : "☆ Add to favourites");
    fav.addEventListener("click", () => { const on = prefs.toggleFavourite(id); fav.setAttribute("aria-pressed", String(on)); fav.textContent = on ? "★ Favourite" : "☆ Add to favourites"; });

    const working = showWorking(spec);
    // Worked examples come from the test suite, which is large: load it only when a calculator page opens.
    const exList = h("ul", {});
    const exSummary = h("summary", {}, "Worked examples from the test suite");
    const exBox = h("details", { class: "examples" }, exSummary, exList);
    pending.push(import("../../test/vectors.js").then(({ VECTORS }) => {
      const examples = VECTORS.filter((v) => v.calc === id);
      exSummary.textContent = `Worked examples from the test suite (${examples.length})`;
      exList.replaceChildren(...examples.map((v) => h("li", {}, h("a", { href: encodeShare(id, v.input) }, v.name))));
      if (!examples.length) exBox.remove();
    }));
    const view = h("main", { id: "main", class: "calc-page", "data-calc": id },
      h("p", { class: "crumb" }, h("a", { href: "#/calcs" }, "← Calculators")),
      h("h1", {}, spec.name),
      h("p", { class: `review ${spec.review.status}` }, spec.review.status === "reviewed"
        ? `Clinically reviewed by ${spec.review.reviewer} on ${spec.review.date}.`
        : "Not yet reviewed by a clinician. Every number is cited and tested, but check it against the source and your local protocol."),
      h("div", { class: "explainer" },
        h("p", { class: "summary" }, h("strong", {}, "What it does. "), spec.summary),
        spec.limitations[0] ? h("p", {}, h("strong", {}, "Check before use. "), spec.limitations[0]) : null),
      // On wide screens the inputs and the result sit side by side, so the result stays in view while you type.
      h("div", { class: "calc-body" }, h("div", { class: "calc-input" }, fav, form), out),
      ...(working.length ? [h("details", { class: "working" }, h("summary", {}, "Show working"),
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

    // A shared link with every required input filled computes straight away.
    if (spec.inputs.some((f) => raw[f.name] !== undefined) && parseForm(spec, raw).errors.length === 0) compute();
    return view;
  }

  // ---------------- About ----------------
  function about(): HTMLElement {
    const reviewed = CALCULATORS.filter((c) => c.review.status === "reviewed").length;
    return h("main", { id: "main" },
      h("h1", {}, `About ${APP_NAME}`),
      h("p", {}, "Free, open clinical calculators and dose tools. Every number comes from a named guideline, drug label or original paper, and every calculator has a public test suite built from those sources."),
      h("h2", {}, "Use it from your AI assistant"),
      h("p", {}, "The same calculators work inside Claude and other assistants that take custom connectors. Add this address as a custom connector; no sign-in is needed:"),
      h("p", {}, h("code", {}, CONNECTOR_URL)),
      h("h2", {}, "Privacy"),
      h("p", {}, "Everything runs on this device. Nothing you type is sent anywhere: there are no accounts, no analytics and no cookies. Favourites, recently opened calculators, bookmarks and study progress are kept on this device only, and patient values are never stored. A share link keeps the inputs after the # sign, which browsers do not send to servers."),
      h("h2", {}, "Clinical review"),
      h("p", {}, `${reviewed} of ${CALCULATORS.length} calculators have been signed off by a clinician. The rest are marked unreviewed on their page.`),
      h("p", {}, h("a", { href: "#/privacy" }, "Privacy"), " · ", h("a", { href: "#/terms" }, "Terms"), " · ", h("a", { href: "#/disclaimer" }, "Medical disclaimer")),
      h("h2", {}, "Versions"),
      h("p", {}, `App ${APP_VERSION} · data ${DATA_VERSION}`),
      h("p", { class: "disclaimer" }, DISCLAIMER));
  }

  let pending: Promise<unknown>[] = [];
  let renderCount = 0;
  const ctx: Ctx = { doc, env, h, study };

  /** Draws the screen for a hash. Screens other than the calculators load their code on first use;
   *  the promise resolves once the screen, and anything it loads, is in place. */
  async function render(hash: string): Promise<void> {
    const route = decodeRoute(hash);
    const mine = ++renderCount;
    pending = [];
    const TITLES: Record<string, string> = { home: "", calcs: "Calculators", fluids: "Fluids", about: "About", abx: "Antibiotic guide", ecg: "ECG simulator", cases: "Neurology cases", study: "Study", world: "Tour", drugs: "Drugs", legal: "" };
    const title = route.view === "legal" ? ({ privacy: "Privacy policy", terms: "Terms of use", disclaimer: "Medical disclaimer" })[route.doc] : route.view === "calc" ? CALCULATORS.find((c) => c.id === route.id)!.name : route.view === "drugs" && route.mode === "page" ? route.id.replace(/-/g, " ").replace(/^./, (x) => x.toUpperCase()) : TITLES[route.view] ?? "";
    doc.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
    root.setAttribute("data-view", route.view);
    const frame = (view: HTMLElement) => root.replaceChildren(header(), view, tabBar(route.view));
    if (route.view === "abx" || route.view === "ecg" || route.view === "cases" || route.view === "study" || route.view === "world" || route.view === "drugs" || route.view === "legal") {
      frame(h("main", { id: "main", "aria-busy": "true" }, h("p", { class: "lede" }, "Loading…")));
      let view: HTMLElement;
      try {
        view = route.view === "legal" ? (await import("./pages/legal.js")).legalPage(ctx, route.doc) : route.view === "drugs" ? (await import("./pages/drugs.js")).drugsPage(ctx, route) : route.view === "world" ? (await import("./pages/world.js")).worldPage(ctx) : route.view === "abx" ? (await import("./pages/abx.js")).abxPage(ctx, route.q) : route.view === "cases" ? (await import("./pages/cases.js")).casesPage(ctx, route.id) : route.view === "study" ? (await import("./pages/study.js")).studyPage(ctx) : (await import("./pages/ecg.js")).ecgPage(ctx, route);
      } catch {
        view = h("main", { id: "main" }, h("p", { class: "warn caution", role: "alert" }, "This page could not load. Check your connection once, then it works offline."));
      }
      if (mine === renderCount) frame(view);
      return;
    }
    const view = route.view === "calc" ? calc(route.id, route.raw) : route.view === "about" ? about() : route.view === "calcs" ? calcsPage() : route.view === "fluids" ? fluidsPage() : home();
    frame(view);
    await Promise.all(pending.map((p) => p.catch(() => undefined)));
  }

  return { render };
}
