/**
 * First-visit tour: four coach marks on Home. Each points at an element with data-tour="search|today|practice|menu";
 * a step whose element is missing is skipped. Finishing or skipping sets ow.tour, so it never shows again.
 */
import type { Ctx } from "./dom.js";

export const TOUR_KEY = "ow.tour";
const STEPS: Array<{ key: string; title: string; text: string }> = [
  { key: "search", title: "Search", text: "Find a calculator, drug, regimen, case or rhythm. Press / or Ctrl+K from any page." },
  { key: "today", title: "Today", text: "Your streak, answers and what is due for review." },
  { key: "practice", title: "Today's practice", text: "A case, a rhythm, a regimen and a drug, new each day." },
  { key: "menu", title: "Menu", text: "Study, the tour, privacy, the AI connector and the light screen option." },
];

export const tourSeen = (ctx: Ctx): boolean => { try { return (ctx.env.storage?.getItem(TOUR_KEY) ?? null) !== null; } catch { return true; } };
const markSeen = (ctx: Ctx) => { try { ctx.env.storage?.setItem(TOUR_KEY, "done"); } catch { /* blocked: it may show again next visit */ } };

/** The visible element for a step (the rail and the top bar both carry some marks; one of them is hidden). */
function target(doc: Document, key: string): HTMLElement | null {
  const all = [...doc.querySelectorAll<HTMLElement>(`[data-tour="${key}"]`)];
  return all.find((el) => el.getClientRects().length > 0) ?? all[0] ?? null;
}

/** Starts the tour if this is a first visit and Home is showing. Returns true when it started. */
export function startTour(ctx: Ctx): boolean {
  const { doc, h } = ctx;
  if (tourSeen(ctx) || doc.getElementById("tour")) return false;
  const steps = STEPS.map((s) => ({ ...s, el: target(doc, s.key) })).filter((s): s is typeof s & { el: HTMLElement } => !!s.el);
  if (!steps.length) return false;
  let i = 0;
  const opener = doc.activeElement as HTMLElement | null;
  const title = h("p", { class: "tour-title", id: "tour-title" });
  const text = h("p", { class: "tour-text", id: "tour-text" });
  const count = h("span", { class: "tour-count" });
  const skip = h("button", { type: "button", class: "tour-skip" }, "Skip");
  const next = h("button", { type: "button", class: "primary tour-next" }, "Next");
  const card = h("div", { id: "tour", class: "tour", role: "dialog", "aria-labelledby": "tour-title", "aria-describedby": "tour-text" }, count, title, text, h("div", { class: "tour-actions" }, skip, next));
  let lit: HTMLElement | null = null;

  const place = () => {
    const el = steps[i].el;
    lit?.classList.remove("tour-target"); el.classList.add("tour-target"); lit = el;
    el.scrollIntoView?.({ block: "center" });
    const r = el.getBoundingClientRect(), w = doc.defaultView!.innerWidth, vh = doc.defaultView!.innerHeight;
    const cw = Math.min(320, w - 24);
    card.style.width = `${cw}px`;
    card.style.left = `${Math.max(12, Math.min(r.left, w - cw - 12))}px`;
    const below = r.bottom + 12 + 170 < vh;
    card.style.top = below ? `${Math.max(12, r.bottom + 12)}px` : `${Math.max(12, r.top - 12 - 170)}px`;
  };
  const show = () => {
    count.textContent = `${i + 1} of ${steps.length}`;
    title.textContent = steps[i].title; text.textContent = steps[i].text;
    next.textContent = i === steps.length - 1 ? "Done" : "Next";
    place();
  };
  const end = () => {
    markSeen(ctx); lit?.classList.remove("tour-target"); card.remove(); doc.removeEventListener("keydown", onKey, true);
    if (opener && opener.isConnected) opener.focus();
  };
  function onKey(e: KeyboardEvent) { if (e.key === "Escape") { e.preventDefault(); end(); } }
  skip.addEventListener("click", end);
  next.addEventListener("click", () => { if (i === steps.length - 1) end(); else { i++; show(); next.focus(); } });
  doc.addEventListener("keydown", onKey, true);
  doc.body.append(card);
  show();
  next.focus();
  return true;
}
