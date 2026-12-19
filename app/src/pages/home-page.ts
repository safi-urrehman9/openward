/** Home: search, today card, practice cards, favourites and quick calculators. */
import { CALCULATORS, DISCLAIMER, type CalculatorSpec } from "../../../src/calc.js";
import { APP_NAME, SVG_NS, type Ctx } from "../dom.js";
import { search } from "../model.js";
import { calcLink } from "./calc-link.js";
import { weekStrip } from "../study.js";
import { getMode, setMode, type Mode } from "../mode.js";
import { wardHome } from "./ward.js";
import { TOPICS } from "../topics.js";

/** A decorative monitor trace for the greeting card: a fixed shape, not a reading of anything. */
function traceSvg(doc: Document): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 320 48"); svg.setAttribute("class", "trace"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("preserveAspectRatio", "none");
  const beat = (x: number) => `${x},30 ${x + 14},30 ${x + 18},27 ${x + 22},30 ${x + 28},30 ${x + 31},34 ${x + 35},6 ${x + 39},40 ${x + 42},30 ${x + 52},30 ${x + 58},24 ${x + 64},30 ${x + 80},30`;
  const line = doc.createElementNS(SVG_NS, "polyline");
  line.setAttribute("points", [0, 80, 160, 240].map(beat).join(" "));
  svg.append(line);
  return svg;
}

export function homePage(ctx: Ctx): HTMLElement {
  const { doc, env, h, study, prefs } = ctx;
  const lnk = (c: CalculatorSpec) => calcLink(h, c);
  const now = new Date(env.clock?.now() ?? Date.now());
  const hour = now.getHours();
  const greeting = hour < 5 ? "Good evening" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const dueCount = study.due().length;
  const st = study.stats();
  const byId = (ids: string[]) => ids.map((id) => CALCULATORS.find((c) => c.id === id)!).filter(Boolean);

  const practice = h("ul", { class: "practice", id: "practice", "data-tour": "practice" });
  const resume = h("div", { id: "continue" });
  const progressBox = h("section", { class: "learn-progress", id: "learn-progress", "aria-labelledby": "learn-progress-h" });
  let more: ((q: string) => HTMLElement[]) | null = null;
  ctx.track(import("./home.js").then((m) => {
    practice.replaceChildren(...m.practiceCards(ctx));
    resume.replaceChildren(...m.continueCard(ctx));
    progressBox.replaceChildren(...m.progressRows(ctx));
    more = (q) => m.searchMore(ctx, q);
    if (box.value.trim()) fill(box.value);
  }));

  const weekSection = (): HTMLElement => {
    const week = weekStrip(study.load().days, study.today());
    const n = week.filter((d) => d.active).length;
    return h("section", { class: "week", "aria-labelledby": "week-h" },
      h("div", { class: "section-head" }, h("h2", { id: "week-h" }, "This week"), h("span", { class: "hint", id: "week-count" }, n ? `${n} day${n === 1 ? "" : "s"} with answers` : "No answers yet")),
      h("ol", { class: "week-strip" }, ...week.map((d) =>
        h("li", { class: d.active ? "on" : "", "data-day": d.label, ...(d.today ? { "aria-current": "date" } : {}) },
          h("span", { class: "dow", "aria-hidden": "true" }, d.label[0]),
          h("span", { class: "tick", "aria-hidden": "true" }, d.active ? "\u2713" : ""),
          h("span", { class: "visually-hidden" }, `${d.name}${d.today ? ", today" : ""}: ${d.active ? "answered questions" : "no answers"}`)))));
  };

  const wardView = (): HTMLElement[] => {
    const toStudy = h("button", { type: "button", class: "em-study-link", id: "em-to-study" }, "Go to today's practice");
    toStudy.addEventListener("click", () => switchMode("study"));
    return [wardHome(ctx), toStudy, h("p", { class: "disclaimer" }, DISCLAIMER)];
  };

  const dashboard = (): HTMLElement[] => {
    if (getMode(ctx) === "ward") return wardView();
    const favs = byId(prefs.favourites()), recent = byId(prefs.recent()).filter((c) => !prefs.isFavourite(c.id));
    const tile = (cap: string, big: string, small?: string) => h("div", { class: "duo-tile" }, h("span", { class: "cap" }, cap), h("strong", {}, big, small ? h("em", {}, ` ${small}`) : null));
    const explore: Array<[string, string, string]> = [["#/cases", "Cases", "Neurology, one at a time"], ["#/ecg", "ECG", "Read a rhythm"], ["#/abx", "Antibiotics", "Regimens by condition"], ["#/drugs", "Drugs", "Doses, labels and sources"], ["#/fluids", "Fluids", "Maintenance, deficit, infusates"], ["#/calcs", "Calculators", `All ${CALCULATORS.length} scores and doses`]];
    return [
      h("h2", { class: "hl", id: "study-hl" }, h("span", {}, "Learn one "), h("b", {}, "thing today")),
      h("a", { href: "#/learn/curb65", class: "home-hero", id: "study-hero" },
        h("span", { class: "cap" }, "Continue"), h("strong", {}, "CURB-65"), h("span", { class: "s" }, "Read, try it, then a 3-question quiz"), h("span", { class: "open" }, "Open \u203a")),
      h("div", { class: "duo" }, tile("Answered", String(st.answers)), tile("Topics", String(TOPICS.length), "ready")),
      h("section", { class: "explore", "aria-labelledby": "explore-h" }, h("h2", { id: "explore-h" }, "Explore"),
        h("ul", { class: "explore-list" }, ...explore.map(([href, name, sub]) => h("li", {}, h("a", { href, class: "row-b" }, h("span", {}, h("b", {}, name), h("small", {}, sub)), h("span", { "aria-hidden": "true" }, "\u203a")))),
          h("li", {}, h("a", { href: "#/about", class: "row-b" }, h("span", {}, h("b", {}, "Settings and about"), h("small", {}, "Day or Night, tour, privacy, your AI assistant")), h("span", { "aria-hidden": "true" }, "\u203a"))))),
      h("section", { class: "today", "aria-label": "Today", "data-tour": "today" },
        h("p", { class: "greet" }, greeting),
        h("p", { class: "date" }, now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })),
        h("p", { class: "today-line", id: "today-line" }, st.answers === 0 && !dueCount ? "Nothing answered yet. Open a card below to start. Progress stays in this browser." : dueCount ? `${dueCount} to review today.` : "Nothing due. Practise one more card."),
        traceSvg(doc),
        h("dl", { class: "stats" },
          h("div", {}, h("dt", {}, "day streak"), h("dd", { id: "stat-streak" }, String(st.streak))),
          h("div", {}, h("dt", {}, "answered"), h("dd", { id: "stat-answers" }, String(st.answers))),
          h("div", {}, h("dt", {}, "accuracy"), h("dd", { id: "stat-accuracy" }, st.accuracy === null ? "–" : `${st.accuracy}%`)),
          h("div", {}, h("dt", {}, "due today"), h("dd", { id: "stat-due" }, String(dueCount))))),
      resume,
      h("div", { class: "section-head" }, h("h2", {}, "Today's practice"), h("span", { class: "hint" }, "Changes at midnight")),
      practice,
      progressBox,
      weekSection(),
      ...(favs.length ? [h("h2", {}, "Favourites"), h("ul", { class: "calcs" }, ...favs.map(lnk))] : []),
      ...(recent.length ? [h("h2", {}, "Recent"), h("ul", { class: "calcs" }, ...recent.slice(0, 4).map(lnk))] : []),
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
      found.length ? h("ul", { class: "calcs" }, ...found.map(lnk)) : h("p", {}, "Try a drug, a score or a condition, for example phenytoin, eGFR or snake."),
      ...others);
  };
  const modeBtns = new Map<Mode, HTMLButtonElement>();
  const syncMode = () => { const m = getMode(ctx); for (const [k, b] of modeBtns) b.setAttribute("aria-pressed", String(k === m)); };
  const switchMode = (m: Mode) => { setMode(ctx, m); ctx.doc.getElementById("app")?.setAttribute("data-wmode", m); const t = ctx.doc.querySelector(".top .tagline"); if (t) t.textContent = m === "ward" ? "Ward round" : "Daily practice"; syncMode(); fill(box.value); ctx.doc.querySelectorAll(".tabs .tab[data-tab]").forEach((el) => { if (el.getAttribute("data-tab") !== "search") { if (el.getAttribute("data-tab") === m) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current"); } }); };
  const modeSwitch = h("div", { class: "mode-switch", role: "group", "aria-label": "Home view" },
    ...([["ward", "On the ward"], ["study", "Study"]] as Array<[Mode, string]>).map(([m, label]) => {
      const b = h("button", { type: "button", class: "mode-btn", "data-mode": m, "aria-pressed": "false" }, label);
      b.addEventListener("click", () => switchMode(m));
      modeBtns.set(m, b); return b;
    }));
  const box = h("input", { type: "search", id: "search", "data-tour": "search", placeholder: "Search calculators, drugs, regimens, cases", enterkeyhint: "search", "aria-label": "Search everything", autocomplete: "off",
    oninput: (e) => fill((e.target as HTMLInputElement).value) });
  fill(""); syncMode();
  return h("main", { id: "main", class: "home" }, h("h1", { class: "visually-hidden" }, `${APP_NAME} home`), modeSwitch, box, h("p", { class: "keyhint" }, "Press / to search"), list);
}
