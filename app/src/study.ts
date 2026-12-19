/**
 * Study layer: bookmarks, progress and spaced review, kept on this device only.
 *
 * What is stored: item ids (a case question, an ECG strip), a Leitner box, the day it is next due and
 * right/wrong counts. Never anything typed into a calculator. DOM-free so it is tested in Node exactly
 * as it runs in the browser.
 *
 * Schedule (Leitner boxes): a wrong answer puts an item in box 1 (back tomorrow); a right answer moves it
 * up one box, and a new item answered right starts in box 2. Box n is due again INTERVALS[n-1] days after
 * the answer, so right answers come back after 3, 7, 14 and then 30 days. Box 2 or higher means the last
 * answer was right; box 4 or 5 (three right in a row) counts as "learned".
 */

export const STUDY_KEY = "cc.study.v1";
export const INTERVALS = [1, 3, 7, 14, 30] as const;
export const MAX_BOX = INTERVALS.length;
export const LEARNED_BOX = 4;
const MAX_ITEMS = 2000;
const MAX_IMPORT_CHARS = 200_000;

/** "case:<case id>:<question index>" or "ecg:<strip id>". Bookmarks also take "case:<case id>". */
/** 0.9.0: "drug:<drug id>" for a drug quiz question (also a drug bookmark). */
const ID_RE = /^(case:[a-z0-9-]{1,40}(:\d{1,2})?|ecg:[a-z0-9-]{1,40}|drug:[a-z0-9-]{1,40})$/;
const ANSWER_RE = /^case:.+:\d+$|^ecg:|^drug:/;
const MAX_DAYS = 400;
export const isStudyId = (id: unknown): id is string => typeof id === "string" && ID_RE.test(id);

export interface Card { box: number; due: number; right: number; wrong: number; last: number }
/** days: local day numbers on which at least one answer was given (for the streak), newest last. */
export interface StudyData { v: 1; cards: Record<string, Card>; marks: string[]; days?: number[] }

/** Local calendar day number, so "due today" turns over at the user's midnight, not UTC's. */
export function dayOf(ms: number, tzOffsetMin: number): number {
  return Math.floor((ms - tzOffsetMin * 60_000) / 86_400_000);
}

const empty = (): StudyData => ({ v: 1, cards: {}, marks: [] });
const int = (x: unknown, lo: number, hi: number): number | null =>
  typeof x === "number" && Number.isInteger(x) && x >= lo && x <= hi ? x : null;

/** Accepts only well-formed data; anything else is dropped item by item, never trusted. */
export function sanitize(raw: unknown): StudyData {
  const out = empty();
  if (!raw || typeof raw !== "object" || (raw as { v?: unknown }).v !== 1) return out;
  const r = raw as { cards?: unknown; marks?: unknown };
  if (r.cards && typeof r.cards === "object" && !Array.isArray(r.cards)) {
    for (const [id, c] of Object.entries(r.cards as Record<string, unknown>)) {
      if (Object.keys(out.cards).length >= MAX_ITEMS) break;
      if (!isStudyId(id) || !ANSWER_RE.test(id) || !c || typeof c !== "object") continue;
      const k = c as Record<string, unknown>;
      const box = int(k.box, 1, MAX_BOX), due = int(k.due, 0, 1e6), right = int(k.right, 0, 1e6), wrong = int(k.wrong, 0, 1e6), last = int(k.last, 0, 1e6);
      if (box === null || due === null || right === null || wrong === null || last === null) continue;
      out.cards[id] = { box, due, right, wrong, last };
    }
  }
  if (Array.isArray(r.marks)) out.marks = [...new Set(r.marks.filter(isStudyId))].slice(0, MAX_ITEMS);
  const days = (raw as { days?: unknown }).days;
  if (Array.isArray(days)) { const ok = [...new Set(days.filter((x) => int(x, 0, 1e6) !== null) as number[])].sort((a, b) => a - b).slice(-MAX_DAYS); if (ok.length) out.days = ok; }
  return out;
}

/** The next state of one item after an answer on `today`. */
export function schedule(prev: Card | undefined, correct: boolean, today: number): Card {
  const box = correct ? Math.min(MAX_BOX, (prev?.box ?? 1) + 1) : 1;
  return { box, due: today + INTERVALS[box - 1], right: (prev?.right ?? 0) + (correct ? 1 : 0), wrong: (prev?.wrong ?? 0) + (correct ? 0 : 1), last: today };
}

export interface Clock { now: () => number; tzOffsetMin: () => number }
export const systemClock: Clock = { now: () => Date.now(), tzOffsetMin: () => new Date().getTimezoneOffset() };

export class Study {
  constructor(private store: Pick<Storage, "getItem" | "setItem"> | null, private clock: Clock = systemClock) {}

  today(): number { return dayOf(this.clock.now(), this.clock.tzOffsetMin()); }

  load(): StudyData {
    try { return sanitize(JSON.parse(this.store?.getItem(STUDY_KEY) ?? "null")); } catch { return empty(); }
  }
  private save(d: StudyData): boolean {
    try { this.store?.setItem(STUDY_KEY, JSON.stringify(d)); return !!this.store; } catch { return false; } // full or blocked: study is optional
  }

  /** Records one answer and returns the item's new state. */
  record(id: string, correct: boolean): Card | null {
    if (!isStudyId(id) || !ANSWER_RE.test(id)) return null;
    const d = this.load();
    if (!d.cards[id] && Object.keys(d.cards).length >= MAX_ITEMS) return null;
    const card = schedule(d.cards[id], correct, this.today());
    d.cards[id] = card;
    const t = this.today();
    if (!d.days?.includes(t)) d.days = [...(d.days ?? []), t].slice(-MAX_DAYS);
    this.save(d);
    return card;
  }

  card(id: string): Card | undefined { return this.load().cards[id]; }
  /** Day streak (days in a row with an answer, ending today or yesterday) and accuracy of every answer given. */
  stats(): { streak: number; answers: number; accuracy: number | null } {
    const d = this.load();
    const days = new Set(d.days ?? []);
    let t = this.today();
    if (!days.has(t)) t -= 1;
    let streak = 0;
    while (days.has(t)) { streak++; t--; }
    let right = 0, wrong = 0;
    for (const c of Object.values(d.cards)) { right += c.right; wrong += c.wrong; }
    return { streak, answers: right + wrong, accuracy: right + wrong ? Math.round((100 * right) / (right + wrong)) : null };
  }

  isMarked(id: string): boolean { return this.load().marks.includes(id); }
  toggleMark(id: string): boolean {
    if (!isStudyId(id)) return false;
    const d = this.load();
    const on = !d.marks.includes(id);
    d.marks = on ? [...d.marks, id].slice(0, MAX_ITEMS) : d.marks.filter((x) => x !== id);
    this.save(d);
    return on;
  }

  /** Items due on or before today, most overdue first, then lowest box. */
  due(known?: (id: string) => boolean): Array<{ id: string; card: Card }> {
    const t = this.today();
    return Object.entries(this.load().cards)
      .filter(([id, c]) => c.due <= t && (!known || known(id)))
      .sort(([a, x], [b, y]) => x.due - y.due || x.box - y.box || (a < b ? -1 : 1))
      .map(([id, card]) => ({ id, card }));
  }

  /** Days from today until an item is due (0 = due today). */
  daysUntil(card: Card): number { return Math.max(0, card.due - this.today()); }

  exportText(): string { return JSON.stringify(this.load()); }

  /** Merges a backup: for each item the more recent answer wins; bookmarks are joined. */
  importText(text: string): { ok: true; items: number; marks: number } | { ok: false; error: string } {
    if (text.length > MAX_IMPORT_CHARS) return { ok: false, error: "That backup is too large." };
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { return { ok: false, error: "That is not a backup from this app." }; }
    if (!parsed || typeof parsed !== "object" || (parsed as { v?: unknown }).v !== 1) return { ok: false, error: "That is not a backup from this app." };
    const inc = sanitize(parsed);
    const d = this.load();
    for (const [id, c] of Object.entries(inc.cards)) {
      const cur = d.cards[id];
      if (!cur && Object.keys(d.cards).length >= MAX_ITEMS) continue;
      if (!cur || c.last > cur.last || (c.last === cur.last && c.right + c.wrong > cur.right + cur.wrong)) d.cards[id] = c;
    }
    d.marks = [...new Set([...d.marks, ...inc.marks])].slice(0, MAX_ITEMS);
    if (inc.days?.length) d.days = [...new Set([...(d.days ?? []), ...inc.days])].sort((a, b) => a - b).slice(-MAX_DAYS);
    if (!this.save(d)) return { ok: false, error: "Could not save. This browser is blocking storage." };
    return { ok: true, items: Object.keys(inc.cards).length, marks: inc.marks.length };
  }

  reset(): void { this.save(empty()); }
}

/** Progress over a set of item ids: how many were ever answered, are right now (box 2+), and learned. */
export function progress(cards: Record<string, Card>, ids: readonly string[]): { total: number; tried: number; right: number; learned: number } {
  let tried = 0, right = 0, learned = 0;
  for (const id of ids) {
    const c = cards[id];
    if (!c) continue;
    tried++;
    if (c.box >= 2) right++;
    if (c.box >= LEARNED_BOX) learned++;
  }
  return { total: ids.length, tried, right, learned };
}

export function whenText(days: number): string {
  return days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
}

/** Key for the last opened page. Holds a route path only, never anything typed into a calculator. */
export const LAST_KEY = "ow.last";
const LAST_RE = /^#\/(c\/[a-z0-9-]{1,40}|cases\/[a-z0-9-]{1,40}|ecg\/[a-z0-9-]{1,40}|drugs\/[a-z0-9-]{1,40}|drugs|abx|ecg|cases|calcs|fluids|study)$/;

/** The part of a route that is safe to keep: the path without its query (a calculator's inputs live there). */
export function lastPath(hash: string): string | null {
  const path = hash.split("?")[0];
  return LAST_RE.test(path) ? path : null;
}
export function recordLast(store: Pick<Storage, "getItem" | "setItem"> | null, hash: string): void {
  const p = lastPath(hash);
  if (!p) return;
  try { store?.setItem(LAST_KEY, p); } catch { /* optional */ }
}
export function readLast(store: Pick<Storage, "getItem"> | null): string | null {
  try { const v = store?.getItem(LAST_KEY) ?? null; return v && lastPath(v) === v ? v : null; } catch { return null; }
}

/** Monday to Sunday of the week holding `today` (local day numbers), and whether each day had an answer. */
export function weekStrip(days: readonly number[] | undefined, today: number): Array<{ day: number; label: string; name: string; active: boolean; today: boolean }> {
  const set = new Set(days ?? []);
  const monday = today - ((today + 3) % 7); // day 0 (1 Jan 1970) was a Thursday
  const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  return names.map((name, i) => ({ day: monday + i, label: name.slice(0, 3), name, active: set.has(monday + i), today: monday + i === today }));
}
