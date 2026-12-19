/**
 * The Wardo landing world, loaded when first opened. A scroll story in the style of a product page:
 * one big idea per screen, large type, and every chapter leads straight into a working tool.
 *
 * Behind the text, a WebGL2 point-cloud world flies past as you scroll (../world/engine.ts). It is skipped
 * when the device asks for reduced motion, saves data, looks low-powered, has no WebGL2, or the user has
 * turned it off; the same chapters then show as calm, flat panels. Nothing here is needed to use a tool.
 */
import { CALCULATORS, DISCLAIMER, calculate, getCitation } from "../../../src/calc.js";
import { copyWithFeel } from "../feel.js";
import { generate as generateEcg, type Rhythm } from "../../../src/modules/clinical/ecg/generator.js";
import { RHYTHM_NAMES } from "../../../src/modules/clinical/ecg/reader.js";
import { ECG_CASES, type EcgCase } from "../../../src/modules/clinical/ecg/cases.js";
import type { Ctx } from "../dom.js";
import { CONNECTOR_URL, search } from "../model.js";

export const MOTION_KEY = "ow.motion";

/** Counts shown on the landing page. A test checks them against the real data, so they cannot drift. */
export const FIGURES = { calculators: CALCULATORS.length, rhythms: 9, ecgStrips: 16, neuroCases: 9, antibioticRows: 184 };

/** Calculators the landing page links to by name; a test checks every id exists. */
export const FEATURED = ["tenecteplase-stroke", "status-epilepticus", "ckd-epi-2021", "abg", "curb65", "snakebite-asv"];
/** A real result shown on the first screen, computed by the engine itself (a test pins it to the label's Table 1). */
export const HERO_EXAMPLE = { calc: "tenecteplase-stroke", input: { weightKg: 82 }, output: "doseMg" } as const;
export const FLUIDS = ["maintenance-fluids", "burns-fluids", "sodium-correction", "potassium-infusion"];
/** Rhythms offered as chips in the ECG chapter; each uses the first ECG strip with that rhythm. */
export const CHIP_RHYTHMS: Rhythm[] = ["sinus", "af", "flutter", "chb", "vt", "bigeminy"];

export interface Device {
  reducedMotion: boolean; saveData: boolean; webgl2: boolean; cores: number; memoryGb: number; userOff: boolean;
}

/** Whether to draw the 3D world. Kept apart from the DOM so the rule can be tested. */
export function use3D(d: Device): boolean {
  if (d.userOff || d.reducedMotion || d.saveData || !d.webgl2) return false;
  if (d.cores > 0 && d.cores <= 2) return false;
  if (d.memoryGb > 0 && d.memoryGb < 2) return false;
  return true;
}

/** How the page lays out at a given window size, in CSS pixels. Wide screens (laptops, desktops, landscape
 *  tablets) put the text on the left and shift the 3D world right so it isn't hidden behind the text, and
 *  show a chapter list down the side for mouse and keyboard. Phones and portrait tablets centre everything. */
export function layoutFor(width: number, height: number): { wide: boolean; shift: number } {
  const wide = width >= 1024 && width / Math.max(height, 1) >= 1.2;
  return { wide, shift: wide ? 0.42 : 0 };
}

/** Canvas pixel ratio: sharp on phones and laptops, but capped at about 5 million pixels so a 4K or 5K
 *  monitor doesn't draw four times the work. */
export function pixelRatio(dpr: number, width: number, height: number): number {
  const cap = width < 700 ? 1.5 : 1.75;
  const budget = Math.sqrt(5_000_000 / Math.max(width * height, 1));
  return Math.max(0.6, Math.min(dpr || 1, cap, budget));
}

/** Chapter names for the side list on wide screens. */
export const CHAPTERS: [string, string][] = [["hero", "Start"], ["ecg", "ECG"], ["calculators", "Calculators"], ["cases", "Cases"], ["antibiotics", "Antibiotics"], ["fluids", "Fluids"], ["study", "Study"], ["ai", "Your AI"], ["faq", "Questions"]];

function deviceOf(win: Window & typeof globalThis, storage: Ctx["env"]["storage"]): Device {
  const nav = win.navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  let off = false;
  try { off = storage?.getItem(MOTION_KEY) === "off"; } catch { off = false; }
  return {
    reducedMotion: !!win.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    saveData: !!nav.connection?.saveData,
    webgl2: typeof (win as unknown as { WebGL2RenderingContext?: unknown }).WebGL2RenderingContext === "function",
    cores: nav.hardwareConcurrency ?? 0,
    memoryGb: nav.deviceMemory ?? 0,
    userOff: off,
  };
}

const caseFor = (r: Rhythm): EcgCase | undefined => ECG_CASES.find((c) => c.params.rhythm === r);
function traceFor(c: EcgCase): { mv: Float64Array; bpm: number } {
  const t = generateEcg({ ...c.params, durationS: 6 });
  return { mv: t.leads.II, bpm: c.params.rate };
}

export function worldPage(ctx: Ctx): HTMLElement {
  const { h, env, study } = ctx;
  const doc = env.doc;
  const win = doc.defaultView as (Window & typeof globalThis) | null;
  const device = win ? deviceOf(win, env.storage) : null;
  const want3D = !!device && use3D(device);

  // ---------- chapter builders ----------
  // A worked result from the real engine, laid out like the app's own result card, with its source.
  function exampleCard(): HTMLElement {
    const spec = CALCULATORS.find((c) => c.id === HERO_EXAMPLE.calc)!;
    const res = calculate(HERO_EXAMPLE.calc, HERO_EXAMPLE.input);
    const out = res.outputs[HERO_EXAMPLE.output];
    const src = getCitation(out.citations[0] ?? spec.citations[0]);
    return h("figure", { class: "w-example" },
      h("figcaption", {}, `Example: ${spec.name}, ${HERO_EXAMPLE.input.weightKg} kg`),
      h("p", { class: "w-example-val" }, `${out.value} ${out.unit ?? ""}`.trim()),
      h("p", { class: "w-example-src" }, `${src.title}. ${src.publisher}${src.edition ? `, ${src.edition}` : ""}.`),
      h("a", { href: `#/c/${spec.id}`, class: "tap" }, "Open this calculator"));
  }

  const pill = (href: string, label: string, primary = false) => h("a", { href, class: primary ? "pill primary" : "pill" }, label);
  const chapter = (id: string, ...kids: (Node | string)[]) =>
    h("section", { class: "chap", id: `w-${id}`, "data-station": id }, h("div", { class: "panel" }, ...kids));

  // Hero: search works from the first screen.
  const results = h("ul", { class: "w-results", id: "w-results", "aria-live": "polite" });
  const box = h("input", { type: "search", id: "w-search", placeholder: `Search ${FIGURES.calculators} tools: phenytoin, eGFR, snake…`, "aria-label": "Search the tools", autocomplete: "off",
    oninput: () => {
      const q = box.value.trim();
      results.replaceChildren(...(q ? search(q).slice(0, 6).map((c) => h("li", {}, h("a", { href: `#/c/${c.id}`, "data-calc-link": c.id }, c.name))) : []));
      if (q && !results.childElementCount) results.append(h("li", { class: "none" }, "No matches. Try a drug, a score or a condition."));
    } });
  const hero = chapter("hero",
    h("h1", { class: "display" }, "Wardo"),
    h("p", { class: "lead" }, `Free clinical calculators that show the source behind every number. ${FIGURES.calculators} calculators, ${FIGURES.ecgStrips} ECG strips, ${FIGURES.neuroCases} neurology cases and ${FIGURES.antibioticRows} regimens from India's national antibiotic guideline. Works offline, no account.`),
    h("div", { class: "w-search" }, box, results),
    exampleCard(),
    h("div", { class: "cta" }, pill("#/", "All tools", true), pill("#/ecg", "ECG simulator")));

  // ECG: chips switch the live trace, drawn by the app's own tested generator.
  const now = h("p", { class: "w-now", id: "w-ecg-now", "aria-live": "polite" });
  const open = h("a", { href: "#/ecg", class: "pill primary", id: "w-ecg-open" }, "Open this strip");
  const flat = h("div", { class: "w-strip", id: "w-strip" }); // the 2D strip, used when the 3D world is off
  let pick: (r: Rhythm) => void = () => undefined;
  const chips = h("div", { class: "chips", role: "group", "aria-label": "Rhythm" },
    ...CHIP_RHYTHMS.map((r) => h("button", { type: "button", class: "chip", "data-rhythm": r, "aria-pressed": "false", onclick: () => pick(r) }, RHYTHM_NAMES[r] ?? r)));
  const ecg = chapter("ecg",
    h("h2", { class: "display" }, "ECG simulator"),
    h("p", { class: "lead" }, `${FIGURES.rhythms} rhythms and ${FIGURES.ecgStrips} practice strips on standard 25 mm/s paper. Each strip is generated from the rhythm\'s rate, axis and intervals, and the PR, QRS and QT are measured back from the trace.`),
    chips, now, flat, h("div", { class: "cta" }, open));

  const calcs = chapter("calculators",
    h("h2", { class: "display" }, `${FIGURES.calculators} calculators`),
    h("p", { class: "lead" }, "Scores, renal function, acid-base and weight-based doses. Maximum doses are applied and marked when they change the result. A value in the wrong unit is refused rather than guessed. Each result lists the guideline, drug label or paper it comes from."),
    h("ul", { class: "w-index" }, ...FEATURED.map((id) => {
      const c = CALCULATORS.find((x) => x.id === id)!;
      return h("li", {}, h("a", { href: `#/c/${id}`, "data-calc-link": id }, h("span", { class: "name" }, c.name)));
    })),
    h("div", { class: "cta" }, pill("#/", `All ${FIGURES.calculators} calculators`, true)));

  const cases = chapter("cases",
    h("h2", { class: "display" }, "Neurology cases"),
    h("p", { class: "lead" }, `${FIGURES.neuroCases} fictional patients, from acute stroke to Guillain-Barré syndrome. You score each one step by step; the answer key is computed by the same calculators, with the finding from the case that sets each point.`),
    h("div", { class: "cta" }, pill("#/cases", "Start a case", true)));

  const abxBox = h("input", { type: "search", id: "w-abx", placeholder: "Search a condition or drug", "aria-label": "Search the antibiotic guide", autocomplete: "off" });
  const abx = chapter("antibiotics",
    h("h2", { class: "display" }, "Antibiotic guide"),
    h("p", { class: "lead" }, `All ${FIGURES.antibioticRows} regimens from the NCDC/ICMR National Treatment Guidelines (November 2025), each checked against the printed page, with print errors flagged.`),
    h("form", { class: "w-search", role: "search", onsubmit: (e: Event) => { e.preventDefault(); const q = abxBox.value.trim(); win?.location.assign(`#/abx${q ? `?q=${encodeURIComponent(q.slice(0, 100))}` : ""}`); } },
      abxBox, h("button", { type: "submit", class: "pill primary" }, "Search")));

  const fluids = chapter("fluids",
    h("h2", { class: "display" }, "Fluids and electrolytes"),
    h("p", { class: "lead" }, "Maintenance, burns, sodium and potassium, each with the working shown step by step and the safety limits from the source."),
    h("ul", { class: "w-index" }, ...FLUIDS.map((id) => {
      const c = CALCULATORS.find((x) => x.id === id)!;
      return h("li", {}, h("a", { href: `#/c/${id}`, "data-calc-link": id }, h("span", { class: "name" }, c.name)));
    })));

  const due = study.due().length;
  const studyCh = chapter("study",
    h("h2", { class: "display" }, "Study"),
    h("p", { class: "lead" }, "Five Leitner boxes. A case or strip you get wrong comes back the next day; each right answer moves it to a longer gap, up to 30 days. Progress stays on this device, and you can save a backup file."),
    h("p", { class: "w-now", id: "w-due" }, due ? `${due} item${due === 1 ? "" : "s"} due for review today.` : "Nothing due today. Try a case or a strip to start."),
    h("div", { class: "cta" }, pill("#/study", "Open Study", true)));

  const copied = h("span", { class: "w-now", "aria-live": "polite" });
  const ai = chapter("ai",
    h("h2", { class: "display" }, "Use it from your AI assistant"),
    h("p", { class: "lead" }, "Add this address as a custom connector in Claude, or another assistant that accepts MCP connectors. The assistant then calls these calculators for the numbers instead of working them out itself. No sign-in; inputs are not stored."),
    h("p", {}, h("code", { id: "w-connector" }, CONNECTOR_URL)),
    h("div", { class: "cta" },
      h("button", { type: "button", class: "pill primary", id: "w-copy", onclick: (e) => { void copyWithFeel(e.currentTarget as HTMLElement, env.copy, CONNECTOR_URL, () => { copied.textContent = "Address copied."; }, () => { copied.textContent = "Could not copy. Select the address and copy it."; }); } }, "Copy address"),
      copied));

  const qa = (q: string, a: string) => h("details", {}, h("summary", {}, q), h("p", {}, a));
  const faq = h("section", { class: "chap faq", id: "w-faq" }, h("div", { class: "panel" },
    h("h2", { class: "display small" }, "Questions"),
    qa("Is it really free?", "Yes. Every tool is free, with no account and no paid tier. The app runs on your device, so there is no server bill to pass on."),
    qa("Has a doctor checked it?", "Not yet. Every calculator is marked unreviewed until a named clinician signs it off. Each number is cross-checked against a second source where one can be found, and the disagreements are listed openly. Use it to learn, and check your local protocol."),
    qa("Does it work offline?", "Yes. After the first visit, everything is kept on your phone. Add it to your home screen to open it like an app."),
    qa("Where do the numbers come from?", "From named guidelines, drug labels and original papers. Every result lists them, and every calculator has a public test built from those sources."),
    qa("Which AI apps can use it?", "Any assistant that accepts a custom MCP connector, such as Claude. Paste the connector address above.")));

  const motionBtn = h("button", { type: "button", class: "motion", id: "w-motion" }, want3D ? "Turn off 3D" : "Turn on 3D");
  motionBtn.addEventListener("click", () => {
    try { env.storage?.setItem(MOTION_KEY, want3D ? "off" : "on"); } catch { /* storage blocked: the choice lasts this visit */ }
    win?.location.reload();
  });
  if (device && !use3D({ ...device, userOff: false })) motionBtn.hidden = true; // this device can't show it anyway

  const why = !device ? "" : device.userOff ? "3D is off because you turned it off." : device.reducedMotion ? "3D is off because your device asks for less motion."
    : device.saveData ? "3D is off because data saver is on." : !device.webgl2 ? "3D is off because this browser has no WebGL2." : !want3D ? "3D is off because this device looks low-powered." : "";
  const foot = h("footer", { class: "w-foot" },
    why ? h("p", { class: "w-mode", id: "w-mode", role: "status" }, `${why} Every chapter works the same without it.`) : null,
    h("p", { class: "disclaimer" }, DISCLAIMER),
    h("p", {}, h("a", { href: "#/about" }, "About and privacy"), " · ", h("a", { href: "#/" }, "All tools")));

  // Side list of chapters (wide screens): buttons, not links, because the address after # picks the page.
  const rail = h("nav", { class: "w-rail", "aria-label": "Chapters" },
    ...CHAPTERS.map(([id, label]) => h("button", { type: "button", "data-go": id, onclick: () => {
      const target = doc.getElementById(`w-${id}`);
      if (typeof target?.scrollIntoView === "function") target.scrollIntoView({ behavior: device?.reducedMotion ? "auto" : "smooth", block: "start" });
      (target?.querySelector("h1, h2") as HTMLElement | null)?.focus({ preventScroll: true });
    } }, h("span", { class: "dot", "aria-hidden": "true" }), h("span", { class: "label" }, label))));

  const canvas = h("canvas", { class: "w-canvas", "aria-hidden": "true" });
  const main = h("main", { id: "main", class: `world ${want3D ? "is-3d" : "is-flat"}` },
    ...(want3D ? [canvas] : []), rail, hero, ecg, calcs, cases, abx, fluids, studyCh, ai, faq, foot, motionBtn);
  for (const t of main.querySelectorAll(".panel h1, .panel h2")) t.setAttribute("tabindex", "-1");
  const markWide = () => { if (win) main.classList.toggle("is-wide", layoutFor(win.innerWidth, win.innerHeight).wide); };
  markWide();

  // ---------- ECG chips ----------
  let engine: { setTrace(mv: ArrayLike<number>, bpm: number): void } | null = null;
  let current: Rhythm = "sinus";
  pick = (r: Rhythm) => {
    const c = caseFor(r);
    if (!c) return;
    current = r;
    for (const b of chips.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.getAttribute("data-rhythm") === r));
    now.textContent = `${RHYTHM_NAMES[r] ?? r} · ${c.params.rate} bpm · ${c.title}`;
    open.setAttribute("href", `#/ecg/${c.id}`);
    const { mv, bpm } = traceFor(c);
    if (engine) engine.setTrace(mv, bpm);
    else drawFlat(mv);
  };
  function drawFlat(mv: Float64Array) {
    const W = 600, H = 120, step = Math.max(1, Math.floor(mv.length / W));
    const pts: string[] = [];
    for (let i = 0, x = 0; i < mv.length; i += step, x++) pts.push(`${((x / (mv.length / step)) * W).toFixed(1)},${(H / 2 - mv[i] * 40).toFixed(1)}`);
    const ns = "http://www.w3.org/2000/svg";
    const svg = doc.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", now.textContent ?? "ECG strip");
    const line = doc.createElementNS(ns, "polyline");
    line.setAttribute("points", pts.join(" ")); line.setAttribute("fill", "none"); line.setAttribute("stroke", "currentColor"); line.setAttribute("stroke-width", "2");
    svg.append(line);
    flat.replaceChildren(svg);
  }

  // ---------- the 3D world ----------
  if (want3D && win) {
    const small = win.innerWidth < 700;
    const dpr = pixelRatio(win.devicePixelRatio || 1, win.innerWidth, win.innerHeight);
    void Promise.all([import("../world/engine.js"), import("../world/scene.js")]).then(([{ startWorld }, { progressAt }]) => {
      if (!main.isConnected) return;
      const first = traceFor(caseFor("sinus")!);
      const goFlat = () => { engine = null; main.classList.replace("is-3d", "is-flat"); canvas.remove(); pick(current); };
      const w = startWorld(canvas, { detail: small ? 0.5 : 1, dpr, calculators: FIGURES.calculators, trace: new Float32Array(first.mv), bpm: first.bpm }, goFlat);
      if (!w) { goFlat(); return; }
      engine = w;
      pick("sinus");
      // The camera follows the chapters themselves, so each scene is on screen while its chapter is read.
      const stations = [...main.querySelectorAll<HTMLElement>("section.chap[data-station]")];
      let tops: number[] = [];
      const measure = () => { tops = stations.map((s) => s.getBoundingClientRect().top + win.scrollY); };
      const progress = () => {
        if (!main.isConnected) { cleanup(); return; }
        if (tops.length !== stations.length) measure();
        w.setProgress(progressAt(tops, win.scrollY, win.innerHeight));
      };
      const pointer = (e: PointerEvent) => w.setPointer((e.clientX / win.innerWidth) * 2 - 1, (e.clientY / win.innerHeight) * 2 - 1);
      const left = () => { if (!main.isConnected) cleanup(); };
      const resize = () => { if (!main.isConnected) { cleanup(); return; } w.setShift(layoutFor(win.innerWidth, win.innerHeight).shift); measure(); progress(); };
      const cleanup = () => { win.removeEventListener("scroll", progress); win.removeEventListener("pointermove", pointer); win.removeEventListener("hashchange", left); win.removeEventListener("resize", resize); w.stop(); };
      win.addEventListener("scroll", progress, { passive: true });
      win.addEventListener("resize", resize, { passive: true });
      win.addEventListener("pointermove", pointer, { passive: true });
      win.addEventListener("hashchange", left);
      resize();
      win.setTimeout(resize, 600); // again once fonts and the chapters' own layout have settled
    }, () => { main.classList.replace("is-3d", "is-flat"); canvas.remove(); pick("sinus"); });
  } else {
    pick("sinus");
  }

  // Wide/narrow layout follows rotation and window resizing, in 3D and flat mode alike.
  if (win) {
    const onResize = () => { if (!main.isConnected) { win.removeEventListener("resize", onResize); return; } markWide(); };
    win.addEventListener("resize", onResize, { passive: true });
  }

  // The side list marks the chapter in the middle of the screen.
  if (win && "IntersectionObserver" in win) {
    const seen = new win.IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) {
        const id = (e.target as HTMLElement).id.slice(2);
        for (const b of rail.querySelectorAll("button")) {
          if (b.getAttribute("data-go") === id) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
        }
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    for (const c of main.querySelectorAll("section.chap")) seen.observe(c);
  }

  return main;
}
