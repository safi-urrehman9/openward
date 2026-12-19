/** Button feel, from the owner's reference video (19 Dec 2026), in three small behaviours:
 *  1. "Copied" in place: the button that copied says so, with a tick, for a moment, without changing size.
 *  2. A disabled button says why: it stays focusable (aria-disabled) and its reason is printed under it.
 *  3. Slide to confirm: a destructive step asks for a deliberate drag to the end of a track. Keyboard and screen
 *     reader users press the handle twice instead (the first press says what will happen).
 *  Styles: app/static/css/components.css, section 7. Motion follows the Astryx rule: a press paints; only the slide
 *  handle travels, because travel is the point of it, and under reduced motion it jumps instead of springing back. */
import { SVG_NS } from "./dom.js";

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

function tick(doc: Document): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("class", "icon feel-tick"); svg.setAttribute("aria-hidden", "true");
  const p = doc.createElementNS(SVG_NS, "path");
  p.setAttribute("d", "M5 12.5l4.5 4.5L19 7.5");
  svg.append(p);
  return svg;
}

/** Shows `word` (default "Copied") with a tick inside the button, then puts the label back after `ms`. */
export function flashDone(btn: HTMLElement, word = "Copied", ms = 1800): void {
  const doc = btn.ownerDocument;
  if (btn.dataset.feelLabel === undefined) btn.dataset.feelLabel = btn.textContent ?? "";
  const label = btn.dataset.feelLabel;
  const w = btn.getBoundingClientRect?.().width;
  if (w) btn.style.minWidth = `${Math.ceil(w)}px`; // keeps the button the same size, so nothing beside it moves
  btn.replaceChildren(tick(doc), doc.createTextNode(word));
  btn.classList.add("feel-done");
  const old = timers.get(btn); if (old) clearTimeout(old);
  timers.set(btn, setTimeout(() => {
    btn.textContent = label; btn.classList.remove("feel-done"); btn.style.minWidth = ""; delete btn.dataset.feelLabel; timers.delete(btn);
  }, ms));
}

/** Copies `text` with `copy`; on success the button flashes "Copied", on failure `onFail` runs. */
export function copyWithFeel(btn: HTMLElement, copy: (t: string) => Promise<void>, text: string, onOk?: () => void, onFail?: () => void): Promise<void> {
  return copy(text).then(() => { flashDone(btn); onOk?.(); }, () => { onFail?.(); });
}

/** Turns the disabled state on or off with a reason the user can read. The button stays in the tab order, and a press
 *  while it is off does nothing (callers check isOff). The reason sits in a .feel-why line right after the button. */
export function setOff(btn: HTMLButtonElement, why: string | null): void {
  const doc = btn.ownerDocument;
  btn.disabled = false;
  const id = `${btn.id || btn.dataset.feelId || (btn.dataset.feelId = `feel-${Math.random().toString(36).slice(2, 8)}`)}-why`;
  let note = btn.nextElementSibling?.id === id ? btn.nextElementSibling as HTMLElement : doc.getElementById(id);
  if (!note) { note = doc.createElement("span"); note.id = id; note.className = "feel-why"; btn.after(note); }
  if (why) { btn.setAttribute("aria-disabled", "true"); btn.setAttribute("aria-describedby", id); note.textContent = why; }
  else { btn.removeAttribute("aria-disabled"); btn.removeAttribute("aria-describedby"); note.textContent = ""; }
}
export const isOff = (btn: Element): boolean => btn.getAttribute("aria-disabled") === "true";

export interface SlideOptions {
  /** id for the handle button (tests and the keyboard use it) */
  id: string;
  /** what the track says, e.g. "Slide to clear study data" */
  label: string;
  /** the handle's name before the first keyboard press, e.g. "Clear study data" */
  name: string;
  /** the handle's name after the first keyboard press, e.g. "Press again to clear all progress and bookmarks" */
  armed: string;
  /** what the track says once done */
  done: string;
  onConfirm: () => void;
}

/** A slide-to-confirm control. Dragging the handle at least 90% of the way confirms; letting go earlier springs it back.
 *  A keyboard press (Enter or Space) arms it and a second press confirms; a tap without a drag shows how to use it. */
export function slideToConfirm(doc: Document, o: SlideOptions): HTMLElement {
  const wrap = doc.createElement("div"); wrap.className = "slide-confirm";
  const fill = doc.createElement("span"); fill.className = "slide-fill"; fill.setAttribute("aria-hidden", "true");
  const text = doc.createElement("span"); text.className = "slide-label"; text.setAttribute("aria-hidden", "true"); text.textContent = o.label;
  const handle = doc.createElement("button"); handle.type = "button"; handle.id = o.id; handle.className = "slide-handle";
  const name = doc.createElement("span"); name.className = "visually-hidden"; name.textContent = o.name;
  const arrow = doc.createElementNS(SVG_NS, "svg"); arrow.setAttribute("viewBox", "0 0 24 24"); arrow.setAttribute("class", "icon"); arrow.setAttribute("aria-hidden", "true");
  const ap = doc.createElementNS(SVG_NS, "path"); ap.setAttribute("d", "M9 6l6 6-6 6"); arrow.append(ap);
  handle.append(arrow, name);
  wrap.append(fill, text, handle);

  let x = 0, max = 0, startX = 0, dragging = false, moved = false, armed = false, done = false;
  const measure = () => {
    const track = wrap.getBoundingClientRect(), knob = handle.getBoundingClientRect();
    max = Math.max(0, track.width - knob.width - 2 * (knob.left - track.left - x));
  };
  const set = (px: number) => {
    x = Math.max(0, Math.min(max, px));
    wrap.style.setProperty("--x", String(Math.round(x)));
    wrap.style.setProperty("--p", String(max ? Math.round((x / max) * 100) : 0));
  };
  const reset = () => {
    done = false; armed = false; wrap.classList.remove("is-done"); wrap.classList.add("is-sprung");
    text.textContent = o.label; name.textContent = o.name; set(0);
  };
  const confirm = () => {
    done = true; armed = false; wrap.classList.add("is-done");
    measure(); set(max);
    text.textContent = o.done; name.textContent = o.done;
    o.onConfirm();
    setTimeout(reset, 2400);
  };
  handle.addEventListener("pointerdown", (e: PointerEvent) => {
    if (done) return;
    measure();
    dragging = true; moved = false; startX = e.clientX - x;
    wrap.classList.remove("is-sprung");
    handle.setPointerCapture?.(e.pointerId);
  });
  handle.addEventListener("pointermove", (e: PointerEvent) => {
    if (!dragging) return;
    if (Math.abs(e.clientX - startX - x) > 2) moved = true;
    set(e.clientX - startX);
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    if (max > 0 && x >= max * 0.9) confirm();
    else { wrap.classList.add("is-sprung"); set(0); }
  };
  handle.addEventListener("pointerup", release);
  handle.addEventListener("pointercancel", release);
  handle.addEventListener("click", (e: MouseEvent) => {
    if (done) return;
    if (e.detail > 0) { // a pointer tap that did not slide: say how it works
      if (!moved) { text.textContent = "Drag the handle to the end"; setTimeout(() => { if (!done) text.textContent = o.label; }, 1600); }
      return;
    }
    if (!armed) { armed = true; name.textContent = o.armed; text.textContent = o.armed; return; }
    confirm();
  });
  handle.addEventListener("blur", () => { if (armed && !done) { armed = false; name.textContent = o.name; text.textContent = o.label; } });
  return wrap;
}
