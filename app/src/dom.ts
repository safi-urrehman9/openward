import type { Clock, Study } from "./study.js";
import type { Prefs } from "./model.js";

/** Shared types for the app's screens, so page modules loaded on demand use the same element builder. */
export interface Env {
  doc: Document;
  storage: Pick<Storage, "getItem" | "setItem"> | null;
  /** Current page URL without the fragment, for share links. */
  baseUrl: string;
  /** Replace the fragment without adding a history entry or re-rendering. */
  replaceHash: (hash: string) => void;
  copy: (text: string) => Promise<void>;
  /** Clock for the study schedule; the browser's own clock when left out (tests pass a fixed one). */
  clock?: Clock;
}

export type Child = Node | string | null | undefined | false;
export type Attrs = Record<string, string | boolean | ((e: Event) => void) | undefined>;
/** Builds an element; text goes in through text nodes only, never markup. */
export type H = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Attrs, ...kids: Child[]) => HTMLElementTagNameMap[K];
export const APP_NAME = "Wardo"; // chosen by the owner on 2026-12-15
export const APP_VERSION = "0.9.0";
export const SVG_NS = "http://www.w3.org/2000/svg";

/** Everything a screen needs from the shell: the element builder, stores, the icon set and a way to
 *  register work (such as a lazy import) that render() must wait for before it resolves. */
export interface Ctx {
  doc: Document;
  env: Env;
  h: H;
  study: Study;
  prefs: Prefs;
  icon: (name: string, cls?: string) => SVGSVGElement;
  /** Registers a promise the current render waits for. */
  track: (p: Promise<unknown>) => void;
  /** Set by the shell: the Day, Night, Auto control and the Install button, for the Settings section on the About page. */
  look?: () => HTMLElement;
  install?: () => HTMLElement;
}
