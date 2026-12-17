import type { Clock, Study } from "./study.js";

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
export interface Ctx { doc: Document; env: Env; h: H; study: Study }
