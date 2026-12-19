/** Study layer: the schedule, what is stored, backups, and the screens that use it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mount } from "../app/src/ui.js";
import { Study, STUDY_KEY, INTERVALS, dayOf, sanitize, schedule, progress, whenText, type Clock } from "../app/src/study.js";
import { studyItems, caseQuestionIds } from "../app/src/study-items.js";
import { CALCULATORS, ECG_CASES, NEURO_CASES, stepAnswer } from "../src/index.js";

const DAY = 86_400_000;
const IST = -330; // getTimezoneOffset() in India
/** A clock the test moves by hand. Starts at 10:00 IST on 15 Dec 2026. */
function fakeClock(start = Date.UTC(2026, 11, 15, 4, 30)) {
  let t = start;
  const clock: Clock = { now: () => t, tzOffsetMin: () => IST };
  return { clock, advance: (days: number) => { t += days * DAY; }, set: (ms: number) => { t = ms; } };
}
function memStore(map = new Map<string, string>()) {
  return { map, store: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) } };
}

test("study: the day turns over at local midnight, not UTC midnight", () => {
  const before = Date.UTC(2026, 11, 15, 18, 29); // 23:59 IST on the 15th
  const after = Date.UTC(2026, 11, 15, 18, 31); // 00:01 IST on the 16th
  assert.equal(dayOf(after, IST) - dayOf(before, IST), 1);
  assert.equal(dayOf(after, 0), dayOf(before, 0), "same UTC day");
});

test("study: Leitner schedule climbs on right answers and restarts on a wrong one", () => {
  let c = schedule(undefined, true, 100);
  assert.deepEqual(c, { box: 2, due: 103, right: 1, wrong: 0, last: 100 }, "a new item answered right starts in box 2");
  const dues: number[] = [c.due - 100];
  for (let i = 0; i < 5; i++) { c = schedule(c, true, c.due); dues.push(c.due - c.last); }
  assert.deepEqual(dues, [3, 7, 14, 30, 30, 30], "3, 7, 14, then 30 days, capped at the top box");
  assert.equal(c.box, 5);
  c = schedule(c, false, c.due);
  assert.equal(c.box, 1); assert.equal(c.due - c.last, 1); assert.equal(c.wrong, 1); assert.equal(c.right, 6);
  c = schedule(c, true, c.due);
  assert.equal(c.box, 2, "back up one box after a miss");
  assert.deepEqual([...INTERVALS], [1, 3, 7, 14, 30]);
});

test("study: a wrong first answer is box 1, due tomorrow", () => {
  const c = schedule(undefined, false, 50);
  assert.deepEqual(c, { box: 1, due: 51, right: 0, wrong: 1, last: 50 });
});

test("study: due list follows the clock, most overdue first", () => {
  const { clock, advance } = fakeClock();
  const { store } = memStore();
  const s = new Study(store, clock);
  s.record("ecg:normal-sinus", true);   // box 2, due in 3 days
  s.record("case:stroke-tnk:0", false); // box 1, due in 1 day
  s.record("case:stroke-tnk:1", true); s.record("case:stroke-tnk:1", true); // box 3, due in 7 days
  assert.equal(s.due().length, 0, "nothing due on the day answered");
  advance(1);
  assert.deepEqual(s.due().map((x) => x.id), ["case:stroke-tnk:0"]);
  advance(6);
  const d = s.due();
  assert.equal(d.length, 3);
  assert.equal(d[d.length - 1].id, "case:stroke-tnk:1", "the item due later comes last");
  assert.equal(s.daysUntil(s.card("case:stroke-tnk:1")!), 0);
  assert.deepEqual(s.due((id) => id.startsWith("ecg:")).map((x) => x.id), ["ecg:normal-sinus"], "filter for known items");
});

test("study: only ids and counts are stored; bad ids are refused", () => {
  const { clock } = fakeClock();
  const { store, map } = memStore();
  const s = new Study(store, clock);
  assert.equal(s.record("<img src=x>", true), null);
  assert.equal(s.record("case:stroke-tnk", true), null, "a whole case is a bookmark, not a review item");
  assert.equal(s.record("calc:tenecteplase-stroke?weightKg=82", true), null);
  s.record("case:ich:2", true);
  s.toggleMark("case:ich");
  assert.equal(s.toggleMark("javascript:alert(1)"), false);
  const saved = JSON.parse(map.get(STUDY_KEY)!);
  assert.deepEqual(Object.keys(saved).sort(), ["cards", "days", "marks", "v"]);
  assert.ok(saved.days.every((d: unknown) => Number.isInteger(d)), "days are day numbers only");
  assert.deepEqual(Object.keys(saved.cards), ["case:ich:2"]);
  assert.deepEqual(Object.keys(saved.cards["case:ich:2"]).sort(), ["box", "due", "last", "right", "wrong"]);
  assert.deepEqual(saved.marks, ["case:ich"]);
  assert.equal(s.toggleMark("case:ich"), false);
  assert.deepEqual(s.load().marks, []);
});

test("study: corrupt or hostile storage is dropped item by item, never trusted", () => {
  assert.deepEqual(sanitize(null), { v: 1, cards: {}, marks: [] });
  assert.deepEqual(sanitize({ v: 2, cards: { "ecg:a": { box: 1, due: 1, right: 0, wrong: 0, last: 0 } } }).cards, {});
  const d = sanitize({ v: 1, cards: {
    "ecg:ok": { box: 3, due: 10, right: 2, wrong: 0, last: 3 },
    "ecg:boxbig": { box: 9, due: 10, right: 0, wrong: 0, last: 0 },
    "ecg:frac": { box: 1.5, due: 10, right: 0, wrong: 0, last: 0 },
    "ecg:str": { box: "1", due: 10, right: 0, wrong: 0, last: 0 },
    "__proto__": { box: 1, due: 1, right: 0, wrong: 0, last: 0 },
    "case:x": { box: 1, due: 1, right: 0, wrong: 0, last: 0 },
  }, marks: ["case:x", "case:x", 5, "<b>", "ecg:ok"] });
  assert.deepEqual(Object.keys(d.cards), ["ecg:ok"]);
  assert.deepEqual(d.marks, ["case:x", "ecg:ok"]);
  const { store, map } = memStore();
  map.set(STUDY_KEY, "{not json");
  const s = new Study(store, fakeClock().clock);
  assert.deepEqual(s.load(), { v: 1, cards: {}, marks: [] });
  s.record("ecg:a", true);
  assert.ok(s.card("ecg:a"), "recovers by starting fresh");
});

test("study: no storage (private mode) or a full store never throws", () => {
  const s = new Study(null, fakeClock().clock);
  assert.ok(s.record("ecg:a", true));
  assert.deepEqual(s.due(), []);
  const full = new Study({ getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } }, fakeClock().clock);
  assert.doesNotThrow(() => full.record("ecg:a", true));
  assert.deepEqual(full.importText(JSON.stringify({ v: 1, cards: {}, marks: [] })), { ok: false, error: "Could not save. This browser is blocking storage." });
});

test("study: backup round trip, and a restore keeps the newer answer per item", () => {
  const a = fakeClock(); const b = fakeClock();
  const sa = new Study(memStore().store, a.clock), sb = new Study(memStore().store, b.clock);
  sa.record("ecg:x", false); sa.toggleMark("case:ich"); sa.record("case:ich:0", true);
  b.advance(2);
  sb.record("ecg:x", true); sb.record("ecg:x", true); // newer on device B
  sb.toggleMark("ecg:x");
  const r = sb.importText(sa.exportText());
  assert.deepEqual(r, { ok: true, items: 2, marks: 1 });
  const merged = sb.load();
  assert.equal(merged.cards["ecg:x"].box, 3, "B's newer answer kept");
  assert.ok(merged.cards["case:ich:0"], "A's item added");
  assert.deepEqual(merged.marks.sort(), ["case:ich", "ecg:x"]);
  assert.equal(sb.importText("hello").ok, false);
  assert.equal(sb.importText(JSON.stringify({ v: 9 })).ok, false);
  assert.equal(sb.importText("x".repeat(200_001)).ok, false);
});

test("study: item list covers every answerable case question and every strip", () => {
  const items = studyItems();
  const caseQs = NEURO_CASES.reduce((n, c) => n + c.steps.filter((s) => s.kind !== "reveal").length, 0);
  assert.equal(items.filter((x) => x.group === "case").length, caseQs);
  assert.equal(items.filter((x) => x.group === "ecg").length, ECG_CASES.length);
  assert.equal(new Set(items.map((x) => x.id)).size, items.length, "ids unique");
  for (const it of items) assert.match(it.id, /^(case:[a-z0-9-]+:\d+|ecg:[a-z0-9-]+|drug:[a-z0-9-]+)$/);
  const p = progress({ [items[0].id]: { box: 4, due: 0, right: 3, wrong: 0, last: 0 }, [items[1].id]: { box: 1, due: 0, right: 0, wrong: 1, last: 0 } }, items.map((x) => x.id));
  assert.deepEqual(p, { total: items.length, tried: 2, right: 1, learned: 1 });
  const s3 = [true, true, true].reduce<ReturnType<typeof schedule> | undefined>((c, ok) => schedule(c, ok, 0), undefined)!;
  assert.equal(s3.box, 4, "three right in a row = learned box");
  assert.deepEqual([0, 1, 7].map(whenText), ["today", "tomorrow", "in 7 days"]);
});

// ---------------- screens ----------------
function setup() {
  const dom = new JSDOM(`<!doctype html><html><body><div id="app"></div></body></html>`, { url: "https://calc.example/" });
  const doc = dom.window.document;
  const { store, map } = memStore();
  const fc = fakeClock();
  const copied: string[] = [];
  const app = mount(doc.getElementById("app")!, {
    doc, baseUrl: "https://calc.example/", storage: store, clock: fc.clock,
    replaceHash: () => undefined, copy: async (t) => { copied.push(t); },
  });
  return { doc, app, map, fc, copied };
}

test("app: answering case questions saves progress, sets the next review and lists the case when due", async () => {
  const { doc, app, map, fc } = setup();
  const c = NEURO_CASES.find((x) => x.id === "stroke-tnk")!;
  await app.render(`#/cases/${c.id}`);
  const qs = c.steps.map((s, i) => ({ s, i })).filter(({ s }) => s.kind !== "reveal");
  // First question right, second wrong, the rest left alone.
  const [q0, q1] = qs;
  const ans0 = String(stepAnswer(CALCULATORS, c, q0.s).answer);
  if (q0.s.kind === "pick") (doc.querySelector(`input[name="step-${q0.i}"][value="${ans0}"]`) as HTMLInputElement).checked = true;
  else (doc.getElementById(`step-${q0.i}`) as HTMLInputElement).value = ans0;
  (doc.querySelector(`button[data-step="${q0.i}"]`) as HTMLButtonElement).click();
  assert.match(doc.querySelector(`#step-${q0.i}-fb [data-next-review]`)!.textContent!, /Next review in 3 days/);
  (doc.querySelector(`button[data-step="${q1.i}"]`) as HTMLButtonElement).click(); // blank = wrong
  assert.match(doc.getElementById(`step-${q1.i}-fb`)!.textContent!, /Answer: /);
  const saved = JSON.parse(map.get(STUDY_KEY)!);
  assert.equal(saved.cards[`case:${c.id}:${q0.i}`].right, 1);
  assert.equal(saved.cards[`case:${c.id}:${q1.i}`].wrong, 1);
  assert.equal(Object.keys(saved.cards).length, 2);

  // The case list shows progress.
  await app.render("#/cases");
  assert.match(doc.querySelector(`[data-case-progress="${c.id}"]`)!.textContent!, new RegExp(`^1 of ${caseQuestionIds(c).length} questions right last time`));

  // Today: nothing due. Tomorrow: the case is due once, with 2 questions.
  await app.render("#/study");
  assert.ok(doc.getElementById("study-due-none"));
  assert.match(doc.getElementById("study-next")!.textContent!, /tomorrow/);
  assert.match(doc.querySelector('[data-progress="cases"]')!.textContent!, /2 of \d+/);
  fc.advance(1);
  await app.render("#/study");
  const due = [...doc.querySelectorAll("[data-due]")];
  assert.equal(due.length, 1, "one link per case");
  assert.equal(due[0].getAttribute("href"), `#/cases/${c.id}`);
  assert.match(due[0].textContent!, /1 question to answer again/);
  fc.advance(2);
  await app.render("#/study");
  assert.match(doc.querySelector("[data-due]")!.textContent!, /2 questions to answer again/, "the right one comes back on day 3");
});

test("app: ECG strips are self-marked after the answer, and bookmarks show on the study page", async () => {
  const { doc, app, map, fc } = setup();
  const strip = ECG_CASES[2];
  await app.render(`#/ecg/${strip.id}`);
  assert.equal(doc.getElementById("ecg-grade"), null, "no marking before the answer is shown");
  (doc.getElementById("ecg-reveal") as HTMLButtonElement).click();
  (doc.querySelector('[data-grade="missed"]') as HTMLButtonElement).click();
  assert.equal(doc.getElementById("ecg-grade"), null, "marked once only");
  assert.match(doc.getElementById("ecg-grade-status")!.textContent!, /as missed\. Next review tomorrow/);
  assert.equal(JSON.parse(map.get(STUDY_KEY)!).cards[`ecg:${strip.id}`].box, 1);

  (doc.getElementById("bookmark") as HTMLButtonElement).click();
  assert.equal(doc.getElementById("bookmark")!.getAttribute("aria-pressed"), "true");
  await app.render("#/cases/ich");
  (doc.getElementById("bookmark") as HTMLButtonElement).click();

  await app.render("#/ecg");
  assert.match(doc.querySelector(`[data-ecg-state="${strip.id}"]`)!.textContent!, /missed last time, bookmarked/);

  fc.advance(1);
  await app.render("#/study");
  assert.deepEqual([...doc.querySelectorAll("[data-due]")].map((a) => a.getAttribute("href")), [`#/ecg/${strip.id}`]);
  assert.deepEqual([...doc.querySelectorAll("[data-mark]")].map((a) => a.getAttribute("data-mark")), ["case:ich", `ecg:${strip.id}`]);
  assert.match(doc.querySelector('[data-progress="ecg"]')!.textContent!, new RegExp(`1 of ${ECG_CASES.length}`));

  // Marking right tomorrow moves it up: due in 3 days.
  await app.render(`#/ecg/${strip.id}`);
  (doc.getElementById("ecg-reveal") as HTMLButtonElement).click();
  (doc.querySelector('[data-grade="right"]') as HTMLButtonElement).click();
  assert.match(doc.getElementById("ecg-grade-status")!.textContent!, /Next review in 3 days/, "a right answer from box 1 goes to box 2");
});

test("app: study backup copies, restores elsewhere, and clearing needs two presses", async () => {
  const one = setup();
  await one.app.render(`#/ecg/${ECG_CASES[0].id}`);
  (one.doc.getElementById("ecg-reveal") as HTMLButtonElement).click();
  (one.doc.querySelector('[data-grade="right"]') as HTMLButtonElement).click();
  await one.app.render("#/study");
  (one.doc.getElementById("study-export") as HTMLButtonElement).click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(one.copied.length, 1);
  assert.match(one.doc.getElementById("study-status")!.textContent!, /Backup copied/);

  const two = setup();
  await two.app.render("#/study");
  (two.doc.getElementById("study-import") as HTMLTextAreaElement).value = one.copied[0];
  (two.doc.getElementById("study-restore") as HTMLButtonElement).click();
  assert.match(two.doc.getElementById("study-status")!.textContent!, /Restored 1 item and 0 bookmarks/);
  assert.ok(JSON.parse(two.map.get(STUDY_KEY)!).cards[`ecg:${ECG_CASES[0].id}`]);
  (two.doc.getElementById("study-import") as HTMLTextAreaElement).value = "<script>alert(1)</script>";
  (two.doc.getElementById("study-restore") as HTMLButtonElement).click();
  assert.match(two.doc.getElementById("study-status")!.textContent!, /not a backup/);
  assert.equal(two.doc.querySelector("script"), null);

  const reset = two.doc.getElementById("study-reset") as HTMLButtonElement;
  reset.click();
  assert.ok(JSON.parse(two.map.get(STUDY_KEY)!).cards[`ecg:${ECG_CASES[0].id}`], "first press only asks");
  assert.match(reset.textContent!, /Press again/);
  reset.click();
  assert.deepEqual(JSON.parse(two.map.get(STUDY_KEY)!), { v: 1, cards: {}, marks: [] });
  assert.ok(two.doc.querySelector('nav a[href="#/study"]'));
});
