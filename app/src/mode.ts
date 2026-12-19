import type { Ctx } from "./dom.js";

/** Ward or Study, kept on this device. Study when nothing is saved. */
export const MODE_KEY = "ow.mode";
export type Mode = "ward" | "study";
const session = new WeakMap<Document, Mode>();
export function getMode(ctx: Ctx): Mode {
  const mem = session.get(ctx.doc);
  if (mem) return mem;
  try { return ctx.env.storage?.getItem(MODE_KEY) === "ward" ? "ward" : "study"; } catch { return "study"; }
}
export function setMode(ctx: Ctx, m: Mode): void {
  session.set(ctx.doc, m);
  try { ctx.env.storage?.setItem(MODE_KEY, m); } catch { /* blocked: the choice lasts this visit */ }
}
