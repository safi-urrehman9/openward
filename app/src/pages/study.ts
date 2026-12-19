/** Study page: what is due for review, progress, bookmarks and a backup, all from this device. */
import { CALCULATORS, DISCLAIMER } from "../../../src/calc.js";
import { TOPICS } from "../topics.js";
import { Prefs } from "../model.js";
import type { Ctx } from "../dom.js";
import { INTERVALS, LEARNED_BOX, progress, whenText } from "../study.js";
import { studyItems, caseMarkId, ecgItemId, drugItemId, type StudyItem } from "../study-items.js";
import { DRUGS } from "../../../src/modules/clinical/drugs/data.js";
import { NEURO_CASES } from "../../../src/modules/clinical/cases/neuro.js";
import { ECG_CASES } from "../../../src/modules/clinical/ecg/cases.js";

export function studyPage({ h, env, study }: Ctx): HTMLElement {
  const items = studyItems();
  const byId = new Map(items.map((x) => [x.id, x]));
  const data = study.load();

  // ---- due today, grouped so a case with three due questions is one link ----
  const due = study.due((id) => byId.has(id));
  const groups = new Map<string, { item: StudyItem; n: number; overdue: number }>();
  for (const { id, card } of due) {
    const it = byId.get(id)!;
    const key = `${it.group}:${it.parent}`;
    const g = groups.get(key);
    if (g) g.n++; else groups.set(key, { item: it, n: 1, overdue: study.today() - card.due });
  }
  const dueList = groups.size
    ? h("ol", { class: "calcs", id: "study-due" }, ...[...groups.values()].map(({ item, n, overdue }) =>
      h("li", {}, h("a", { href: item.href, class: "calc-link", "data-due": item.id },
        h("span", { class: "name" }, item.group === "ecg" ? `ECG ${item.title}` : item.title),
        h("span", { class: "sub" }, item.group === "case" ? `${n} question${n === 1 ? "" : "s"} to answer again` : item.group === "drug" ? "Name its drug group again (drug quiz)" : "Name the rhythm again",
          overdue > 0 ? `, due ${overdue} day${overdue === 1 ? "" : "s"} ago` : "")))))
    : h("p", { id: "study-due-none" }, Object.keys(data.cards).length
      ? "Nothing is due today. Missed items come back the next day. Right ones come back after 3, 7, 14 and then 30 days."
      : "Nothing yet. Answer a case question or mark an ECG strip, and it will come back here when it is due.");

  // ---- progress ----
  const caseIds = items.filter((x) => x.group === "case").map((x) => x.id);
  const ecgIds = items.filter((x) => x.group === "ecg").map((x) => x.id);
  const drugIds = items.filter((x) => x.group === "drug").map((x) => x.id);
  const row = (label: string, ids: string[], key: string) => {
    const p = progress(data.cards, ids);
    return h("tr", { "data-progress": key }, h("th", { scope: "row" }, label),
      h("td", {}, `${p.tried} of ${p.total}`), h("td", {}, String(p.right)), h("td", {}, String(p.learned)));
  };
  const progressTable = h("table", { id: "study-progress" },
    h("thead", {}, h("tr", {}, h("th", {}, ""), h("th", {}, "Tried"), h("th", {}, "Right last time"), h("th", {}, "Learned"))),
    h("tbody", {}, row("Neurology case questions", caseIds, "cases"), row("ECG strips", ecgIds, "ecg"), row("Drug quiz", drugIds, "drugs")));

  const nextUp = Object.entries(data.cards).filter(([id, c]) => byId.has(id) && c.due > study.today()).sort(([, a], [, b]) => a.due - b.due)[0];

  // ---- bookmarks ----
  const marks: HTMLElement[] = [];
  for (const c of NEURO_CASES) if (data.marks.includes(caseMarkId(c.id))) marks.push(h("li", {}, h("a", { href: `#/cases/${c.id}`, class: "tap", "data-mark": caseMarkId(c.id) }, c.title)));
  ECG_CASES.forEach((c, i) => { if (data.marks.includes(ecgItemId(c.id))) marks.push(h("li", {}, h("a", { href: `#/ecg/${c.id}`, class: "tap", "data-mark": ecgItemId(c.id) }, `ECG strip ${i + 1} (${c.level})`))); });
  for (const d of DRUGS) if (data.marks.includes(drugItemId(d.id))) marks.push(h("li", {}, h("a", { href: `#/drugs/${d.id}`, class: "tap", "data-mark": drugItemId(d.id) }, `${d.name} (drug page)`)));
  const favCount = new Prefs(env.storage).favourites().length;

  // ---- backup ----
  const status = h("p", { class: "copy-status", role: "status", id: "study-status" });
  const box = h("textarea", { id: "study-import", rows: "4", "aria-label": "Paste a backup here", placeholder: "Paste a backup here", spellcheck: "false" });
  const copyBackup = h("button", { type: "button", id: "study-export" }, "Copy backup");
  copyBackup.addEventListener("click", async () => {
    const text = study.exportText();
    try { await env.copy(text); status.textContent = "Backup copied. Keep it somewhere safe; it holds only your progress and bookmarks."; }
    catch { box.value = text; status.textContent = "Copy did not work here, so the backup is in the box above. Select it and copy it yourself."; }
  });
  const restore = h("button", { type: "button", id: "study-restore" }, "Restore from backup");
  restore.addEventListener("click", () => {
    const r = study.importText(box.value.trim());
    status.textContent = r.ok ? `Restored ${r.items} item${r.items === 1 ? "" : "s"} and ${r.marks} bookmark${r.marks === 1 ? "" : "s"}. Reopen this page to see them.` : r.error;
  });
  let armed = false;
  const clear = h("button", { type: "button", id: "study-reset", class: "danger" }, "Clear study data");
  clear.addEventListener("click", () => {
    if (!armed) { armed = true; clear.textContent = "Press again to clear all progress and bookmarks"; return; }
    study.reset(); armed = false; clear.textContent = "Clear study data"; status.textContent = "Study data cleared on this device.";
  });

  const st = study.stats();
  const first = [...groups.values()][0];
  const everTried = Object.keys(data.cards).length > 0;
  const hero = h("section", { class: "study-hero", "aria-label": "Due today" },
    h("p", { class: "due-big" }, h("span", { class: "n", id: "study-due-count" }, String(due.length)), h("span", { class: "l" }, due.length === 1 ? " item due today" : " items due today")),
    first ? null : h("p", { class: "hint", id: "study-start-none" }, everTried ? "Review is done for today." : "Review starts after your first answer."));
  const startBar = first
    ? h("div", { class: "case-bar study-bar" }, h("a", { href: first.item.href, class: "btn-primary big", id: "study-start" }, `Start review (${due.length})`))
    : null;
  const quiet = h("section", { class: "study-quiet", "aria-label": "Your progress" },
    h("dl", { class: "stats quiet" },
      h("div", {}, h("dt", {}, "day streak"), h("dd", { id: "study-streak" }, String(st.streak))),
      h("div", {}, h("dt", {}, "answered"), h("dd", {}, String(st.answers))),
      h("div", {}, h("dt", {}, "accuracy"), h("dd", {}, st.accuracy === null ? "\u2013" : `${st.accuracy}%`))),
    h("ul", { class: "area-progress", id: "study-areas" }, ...([["Neurology cases", caseIds], ["ECG strips", ecgIds], ["Drug quiz", drugIds]] as Array<[string, string[]]>).map(([label, ids]) => {
      const p = progress(data.cards, ids);
      return h("li", {}, h("span", { class: "label" }, label), h("progress", { max: String(p.total || 1), value: String(p.tried), "aria-label": `${label}: ${p.tried} of ${p.total} tried` }), h("span", { class: "count" }, `${p.tried} of ${p.total}`));
    })));

  return h("main", { id: "main" },
    h("h1", {}, "Study"),
    hero,
    h("h2", {}, "Due for review"),
    dueList,
    startBar,
    nextUp ? h("p", { class: "hint", id: "study-next" }, `Next item comes back ${whenText(study.daysUntil(nextUp[1]))}.`) : null,
    h("h2", {}, "Learn a score"),
    h("ul", { class: "calcs", id: "study-topics" }, ...TOPICS.flatMap((id) => { const c = CALCULATORS.find((x) => x.id === id); return c ? [h("li", {}, h("a", { href: `#/learn/${id}`, class: "calc-link", "data-topic": id }, h("span", { class: "name" }, c.name.replace(/ \(.*\)$/, "")), h("span", { class: "sub" }, id === "curb65" ? "Learn, try it, 3-question quiz" : "Learn")))] : []; })),
    h("h2", {}, "Your progress"),
    quiet,
    progressTable,
    h("p", { class: "hint" }, `"Learned" means answered right ${LEARNED_BOX - 1} times in a row across widening gaps.`),
    h("h2", {}, "Bookmarks"),
    marks.length ? h("ul", { id: "study-marks" }, ...marks) : h("p", { id: "study-marks-none" }, "No bookmarked cases, strips or drugs yet."),
    h("p", {}, favCount ? `Your ${favCount} favourite calculator${favCount === 1 ? " is" : "s are"} on the ` : "Favourite calculators go on the ", h("a", { href: "#/" }, "home page"), "."),
    h("h2", {}, "How review works"),
    h("p", {}, `A missed item comes back the next day. Each right answer in a row pushes it further out: after ${INTERVALS.slice(1, -1).join(", ")} and then ${INTERVALS[INTERVALS.length - 1]} days. A miss starts it again at ${INTERVALS[0]} day. Leaving a question blank and checking it counts as a miss.`),
    h("h2", {}, "Backup"),
    h("p", {}, "Progress is saved in this browser only. Copy a backup to move it to another device, then paste it there and restore. A restore keeps whichever answer is newer for each item."),
    h("div", { class: "actions" }, copyBackup), box, h("div", { class: "actions" }, restore, clear), status,
    h("p", { class: "disclaimer" }, DISCLAIMER));
}
