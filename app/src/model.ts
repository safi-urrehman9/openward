/**
 * Pure, DOM-free logic for the offline app: form parsing, share links, search and "show working".
 * Kept separate from the DOM so it is unit-tested in Node exactly as it runs in the browser.
 */
import { CALCULATORS, allConstants, getCitation, type CalculatorSpec, type InputField, type SourcedConstant, type Citation, type Result } from "../../src/calc.js";

export type RawForm = Record<string, string | boolean | undefined>;
export interface ParseError { field: string; message: string }

/**
 * Turn what the user typed into the calculator's input object. Never guesses:
 * an empty required field or a non-number is an error naming the field. A comma decimal ("82,5") is accepted.
 * Range checks are left to the core's validator so there is exactly one validation path.
 */
export function parseForm(spec: CalculatorSpec, raw: RawForm): { input: Record<string, unknown>; errors: ParseError[] } {
  const input: Record<string, unknown> = {};
  const errors: ParseError[] = [];
  for (const f of spec.inputs) {
    const v = raw[f.name];
    if (f.type === "boolean") {
      if (v === true || v === "true") input[f.name] = true;
      else if (!f.optional) input[f.name] = false;
      continue;
    }
    const s = typeof v === "string" ? v.trim() : "";
    if (s === "") {
      if (!f.optional) errors.push({ field: f.name, message: `${f.label} is required` });
      continue;
    }
    if (f.type === "number") {
      const normal = s.replace(",", ".");
      if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(normal)) { errors.push({ field: f.name, message: `${f.label} must be a number` }); continue; }
      input[f.name] = Number(normal);
    } else {
      if (!f.options?.includes(s) && f.options?.includes(s.replace(/\u03bc/g, "\u00b5"))) { input[f.name] = s.replace(/\u03bc/g, "\u00b5"); continue; }
      if (!f.options?.includes(s)) { errors.push({ field: f.name, message: `${f.label}: choose one of ${f.options?.join(", ")}` }); continue; }
      input[f.name] = s;
    }
  }
  return { input, errors };
}

/** Share link: everything after "#", so inputs are never sent to any server. */
export function encodeShare(id: string, input: Record<string, unknown>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(input)) if (v !== undefined) q.set(k, String(v));
  const qs = q.toString();
  return `#/c/${encodeURIComponent(id)}${qs ? "?" + qs : ""}`;
}

export type Route = { view: "world" } | { view: "home"; q?: string } | { view: "calcs" } | { view: "fluids" } | { view: "calc"; id: string; raw: RawForm } | { view: "about" } | { view: "abx"; q: string }
  | { view: "ecg"; id?: string; custom?: EcgForm } | { view: "cases"; id?: string } | { view: "study" } | { view: "topic"; id: string } | { view: "emergency" } | { view: "legal"; doc: "privacy" | "terms" | "disclaimer" }
  | { view: "drugs"; mode: "list"; q: string } | { view: "drugs"; mode: "page"; id: string } | { view: "drugs"; mode: "compare"; ids: string[] } | { view: "drugs"; mode: "quiz"; id?: string };

/** Raw values of the custom-strip form, kept as strings until the generator checks them. */
export type EcgForm = Partial<Record<"rhythm" | "rate" | "atrialRate" | "conduction" | "prMs" | "qrsMs" | "qtMs" | "axisDeg" | "sex", string>>;
export const ECG_FORM_KEYS = ["rhythm", "rate", "atrialRate", "conduction", "prMs", "qrsMs", "qtMs", "axisDeg", "sex"] as const;

/** The MCP connector, served by the Cloudflare Worker (its address is kept so connectors already added keep working). */
export const CONNECTOR_URL = "https://clinicalcalc-mcp.clinicalcalc.workers.dev/mcp";

export function decodeRoute(hash: string): Route {
  const h = hash.replace(/^#/, "");
  // 0.8.0: a fresh visit opens Home (the six-tab app); the 3D tour moved to its own address.
  if (h === "" || h === "/") return { view: "home" };
  if (h === "/world") return { view: "world" };
  if (h === "/calcs") return { view: "calcs" };
  if (h === "/fluids") return { view: "fluids" };
  if (h === "/about") return { view: "about" };
  if (h === "/study") return { view: "study" };
  const tp = /^\/learn\/([a-z0-9-]+)$/.exec(h);
  if (tp) return CALCULATORS.some((c) => c.id === tp[1]) ? { view: "topic", id: tp[1] } : { view: "study" };
  if (h === "/emergency") return { view: "emergency" };
  if (h === "/privacy" || h === "/terms" || h === "/disclaimer") return { view: "legal", doc: h.slice(1) as "privacy" | "terms" | "disclaimer" };
  const ab = /^\/abx(?:\?q=(.*))?$/.exec(h);
  if (ab) { let q = ""; try { q = decodeURIComponent(ab[1] ?? ""); } catch { q = ""; } return { view: "abx", q: q.slice(0, 100) }; }
  const ecg = /^\/ecg(?:\/([a-z0-9-]+))?(?:\?(.*))?$/.exec(h);
  if (ecg) {
    if (ecg[1] === "custom") {
      const custom: EcgForm = {};
      for (const [k, v] of new URLSearchParams(ecg[2] ?? "")) if ((ECG_FORM_KEYS as readonly string[]).includes(k)) custom[k as keyof EcgForm] = v.slice(0, 12);
      return { view: "ecg", custom };
    }
    return ecg[1] ? { view: "ecg", id: ecg[1] } : { view: "ecg" }; // the page shows the list for an unknown id
  }
  // 0.9.0 drug pages. Ids are checked against the data by the page itself (an unknown id shows the list).
  const dr = /^\/drugs(?:\/([a-z0-9-]{1,40}))?(?:\?(.*))?$/.exec(h);
  if (dr) {
    const qs = new URLSearchParams(dr[2] ?? "");
    const clean = (x: string | null) => (x ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
    if (dr[1] === "compare") return { view: "drugs", mode: "compare", ids: (qs.get("ids") ?? "").split(",").map(clean).filter(Boolean).slice(0, 3) };
    if (dr[1] === "quiz") { const id = clean(qs.get("id")); return id ? { view: "drugs", mode: "quiz", id } : { view: "drugs", mode: "quiz" }; }
    if (dr[1]) return { view: "drugs", mode: "page", id: dr[1] };
    return { view: "drugs", mode: "list", q: (qs.get("q") ?? "").slice(0, 100) };
  }
  const cs = /^\/cases(?:\/([a-z0-9-]{1,40}))?$/.exec(h);
  if (cs) return cs[1] ? { view: "cases", id: cs[1] } : { view: "cases" }; // the page shows the list for an unknown id
  const m = /^\/c\/([^?]+)(?:\?(.*))?$/.exec(h);
  if (!m) return { view: "home" };
  let id = "";
  try { id = decodeURIComponent(m[1]); } catch { return { view: "home" }; } // a broken link (bad % escape) opens Home, not a crash
  if (!CALCULATORS.some((c) => c.id === id)) return { view: "home" };
  const raw: RawForm = {};
  const spec = CALCULATORS.find((c) => c.id === id)!;
  const names = new Set(spec.inputs.map((f) => f.name));
  for (const [k, v] of new URLSearchParams(m[2] ?? "")) if (names.has(k)) raw[k] = v; // ignore unknown keys
  for (const f of spec.inputs) if (f.type === "boolean" && raw[f.name] !== undefined) raw[f.name] = raw[f.name] === "true";
  for (const f of spec.inputs) if (f.type === "enum" && typeof raw[f.name] === "string") raw[f.name] = (raw[f.name] as string).replace(/\u03bc/g, "\u00b5"); // Greek mu typed for the micro sign
  return { view: "calc", id, raw };
}

/** Extra words people search for that are not in a calculator's own text. */
const SYNONYMS: Record<string, string[]> = {
  "thrombolysis-checklist": ["tpa", "rtpa", "alteplase", "tenecteplase", "tnk", "thrombolysis", "contraindications", "ivt", "stroke"],
  "icp-osmotherapy": ["mannitol", "hypertonic saline", "hts", "3% saline", "icp", "raised icp", "cerebral oedema", "cerebral edema", "osmotherapy"],
  egris: ["gbs", "guillain barre", "guillain-barre", "ventilation", "respiratory failure", "erasmus"],
  megos: ["gbs", "guillain barre", "guillain-barre", "walking", "prognosis", "erasmus", "egos"],
  "maintenance-fluids": ["holliday segar", "ivf", "iv fluids", "maintenance", "4-2-1", "neonate fluids"],
  "burns-fluids": ["parkland", "burn", "burns", "resuscitation", "ringer lactate", "rl"],
  "lund-browder": ["tbsa", "bsa", "burn area", "rule of nines", "burns"],
  "sodium-correction": ["hyponatremia", "hyponatraemia", "hypernatremia", "3% saline", "hypertonic", "adrogue", "madias", "sodium"],
  "free-water-deficit": ["hypernatremia", "hypernatraemia", "water deficit", "fwd", "sodium"],
  "potassium-infusion": ["kcl", "potassium chloride", "hypokalemia", "hypokalaemia", "potassium"],
  curb65: ["pneumonia", "cap", "curb"],
  "alteplase-stroke": ["tpa", "rtpa", "thrombolysis", "stroke", "actilyse", "activase"],
  "tenecteplase-stroke": ["tnk", "tnkase", "thrombolysis", "stroke", "elaxim"],
  "cockcroft-gault": ["crcl", "creatinine clearance", "renal dose", "kidney"],
  "ckd-epi-2021": ["egfr", "gfr", "kidney", "ckd", "renal"],
  qtc: ["qt", "ecg", "bazett", "fridericia"],
  abg: ["blood gas", "acidosis", "alkalosis", "anion gap", "winters"],
  "status-epilepticus": ["seizure", "fits", "convulsion", "lorazepam", "midazolam", "phenytoin", "levetiracetam", "valproate", "phenobarbital", "fosphenytoin", "diazepam"],
  "snakebite-asv": ["snake", "asv", "antivenom", "krait", "viper", "cobra", "neostigmine", "20wbct"],
  gcs: ["glasgow", "coma", "consciousness", "head injury", "gcs p", "pupils"],
  "four-score": ["coma", "four", "intubated", "brainstem"],
  nihss: ["stroke scale", "nih", "nihss", "stroke severity"],
  "ich-score": ["intracerebral", "haemorrhage", "hemorrhage", "bleed", "ich"],
  "hunt-hess": ["sah", "subarachnoid", "aneurysm"],
  wfns: ["sah", "subarachnoid", "aneurysm"],
  "modified-fisher": ["sah", "subarachnoid", "vasospasm", "fisher"],
  abcd2: ["tia", "transient ischaemic attack", "transient ischemic attack"],
  mrs: ["rankin", "disability", "stroke outcome"],
  "canadian-ct-head": ["head injury", "ct head", "head trauma", "cchr"],
  "cha2ds2-vasc": ["af", "atrial fibrillation", "anticoagulation", "stroke risk", "chads", "chads vasc"],
  "has-bled": ["bleeding risk", "af", "anticoagulation", "warfarin"],
  "timi-nstemi": ["acs", "nstemi", "unstable angina", "chest pain"],
  "heart-score": ["chest pain", "acs", "mace", "troponin"],
  "wells-pe": ["pulmonary embolism", "pe", "dvt", "d dimer"],
  "wells-dvt": ["deep vein thrombosis", "dvt", "leg swelling"],
  perc: ["pulmonary embolism", "pe", "rule out"],
  qsofa: ["sepsis", "sofa", "infection"],
  news2: ["early warning", "news", "deterioration", "vitals", "observations"],
  "qrs-axis": ["axis", "ecg", "lad", "rad", "axis deviation"],
  "cha2ds2-va": ["af", "atrial fibrillation", "stroke risk", "anticoagulation", "esc 2024", "chads"],
  centor: ["sore throat", "pharyngitis", "strep", "tonsillitis", "antibiotic"],
  feverpain: ["sore throat", "pharyngitis", "strep", "tonsillitis", "antibiotic", "nice"],
  sofa: ["sepsis", "organ failure", "icu", "organ dysfunction"],
  aspects: ["stroke", "ct", "mca", "thrombectomy", "early ischaemic change"],
  "child-pugh": ["cirrhosis", "liver", "child", "cpt"],
  "meld-na": ["meld", "liver", "transplant", "cirrhosis"],
  "meld-3": ["meld", "liver", "transplant", "cirrhosis"],
  "glasgow-blatchford": ["upper gi bleed", "gbs", "haematemesis", "hematemesis", "melaena", "melena"],
  alvarado: ["appendicitis", "mantrels", "appendix"],
  bisap: ["pancreatitis"],
  "corrected-sodium": ["hyponatraemia", "hyponatremia", "hyperglycaemia", "hyperglycemia", "dka", "sodium"],
  "corrected-calcium": ["calcium", "albumin", "hypocalcaemia", "hypercalcaemia"],
  "osmolal-gap": ["osmolality", "toxic alcohol", "methanol", "ethylene glycol", "osm gap"],
  "aa-gradient": ["a a gradient", "alveolar", "pf ratio", "p f ratio", "ards", "hypoxia"],
  bmi: ["body mass index", "obesity", "weight", "waist"],
  bsa: ["body surface area", "chemotherapy", "mosteller"],
};

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();

/** Rank calculators for a query: name and synonyms count most, then summary and input labels. */
export function search(query: string, calcs: readonly CalculatorSpec[] = CALCULATORS): CalculatorSpec[] {
  const q = norm(query);
  if (!q) return [...calcs];
  const terms = q.split(" ");
  const scored = calcs.map((c) => {
    const name = norm(`${c.name} ${c.id}`);
    const syn = norm((SYNONYMS[c.id] ?? []).join(" "));
    const body = norm(`${c.summary} ${c.category} ${c.inputs.map((i) => i.label).join(" ")}`);
    let score = 0;
    for (const t of terms) {
      if (name.includes(t)) score += 5;
      else if (syn.includes(t)) score += 4;
      else if (body.includes(t)) score += 1;
      else return { c, score: -1 }; // every term must match somewhere
    }
    return { c, score };
  });
  return scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score).map((x) => x.c);
}

export interface WorkingLine { path: string; constant: SourcedConstant; citation: Citation }

/** "Show working": every constant this calculator reads, with the line of the source it came from. */
export function showWorking(spec: CalculatorSpec): WorkingLine[] {
  return allConstants()
    .filter(({ path }) => spec.knowledgeBase.some((kb) => path === kb || path.startsWith(kb + ".")))
    .map(({ path, constant }) => ({ path, constant, citation: getCitation(constant.citation) }));
}

/** Text for "copy result": numbers, warnings and sources, so a pasted result keeps its provenance. */
export function resultAsText(spec: CalculatorSpec, r: Result, shareUrl?: string): string {
  const lines = [spec.name];
  for (const o of Object.values(r.outputs)) lines.push(`${o.label}: ${o.value ?? "-"}${o.unit ? " " + o.unit : ""}${o.capped ? ` (capped at maximum${o.uncapped !== undefined ? `; weight-based ${o.uncapped}` : ""})` : ""}`);
  for (const w of r.warnings) lines.push(`${w.severity.toUpperCase()}: ${w.message}`);
  for (const i of r.interpretation) lines.push(i);
  lines.push("Sources:");
  for (const c of r.citations) lines.push(`- ${c.title}, ${c.publisher}, ${c.edition}. ${c.url}`);
  lines.push(`Calculator ${r.calculator} ${r.calculatorVersion}, data ${r.dataVersion}. ${r.disclaimer}`);
  if (shareUrl) lines.push(shareUrl);
  return lines.join("\n");
}

export function fieldHint(f: InputField): string {
  const parts: string[] = [];
  if (f.unit) parts.push(f.unit);
  if (f.min !== undefined && f.max !== undefined) parts.push(`${f.min} to ${f.max}`);
  if (f.optional) parts.push("optional");
  return parts.join(" · ");
}

export const CATEGORY_LABELS: Record<CalculatorSpec["category"], string> = {
  stroke: "Stroke", neurology: "Neurology", toxicology: "Toxicology and envenoming", renal: "Kidney",
  cardiology: "Cardiology", respiratory: "Respiratory", "acid-base": "Acid-base", "critical-care": "Critical care and sepsis",
  hepatology: "Liver", gastroenterology: "Gastroenterology and surgery", electrolytes: "Fluids and electrolytes", "infectious-disease": "Infections", general: "General and anthropometry",
};

/** Favourites and recently opened calculators. Only calculator ids are stored, never patient values. */
export class Prefs {
  constructor(private store: Pick<Storage, "getItem" | "setItem"> | null) {}
  private read(key: string): string[] {
    try { const v = JSON.parse(this.store?.getItem(key) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string" && CALCULATORS.some((c) => c.id === x)) : []; }
    catch { return []; }
  }
  private write(key: string, ids: string[]) { try { this.store?.setItem(key, JSON.stringify(ids)); } catch { /* storage full or blocked: preferences are optional */ } }
  favourites(): string[] { return this.read("cc.favourites"); }
  isFavourite(id: string) { return this.favourites().includes(id); }
  toggleFavourite(id: string): boolean {
    const f = this.favourites(); const on = !f.includes(id);
    this.write("cc.favourites", on ? [...f, id] : f.filter((x) => x !== id)); return on;
  }
  recent(): string[] { return this.read("cc.recent"); }
  clearRecent() { this.write("cc.recent", []); }
  touch(id: string) { this.write("cc.recent", [id, ...this.recent().filter((x) => x !== id)].slice(0, 6)); }
}

/**
 * "Ask your AI": a prompt the user pastes into whatever AI app they already use. It carries the inputs,
 * the computed numbers, the warnings and the source lines, and tells the AI to explain them, not recompute
 * them, so the arithmetic always comes from this tested code. Clinical values only; no identifiers.
 */
export function aiPrompt(spec: CalculatorSpec, r: Result, input: Record<string, unknown>, shareUrl?: string): string {
  const fmtIn = spec.inputs.filter((f) => input[f.name] !== undefined)
    .map((f) => `- ${f.label}: ${String(input[f.name])}${f.unit && f.type === "number" ? " " + f.unit : ""}`);
  const outs = Object.values(r.outputs).map((o) =>
    `- ${o.label}: ${o.value ?? "not given"}${o.unit ? " " + o.unit : ""}${o.capped ? ` (capped at the published maximum${o.uncapped !== undefined ? `; weight-based ${o.uncapped}` : ""})` : ""}`);
  const lines = [
    `I used a tested clinical calculator (${spec.name}, version ${r.calculatorVersion}, data ${r.dataVersion}). Its numbers are below.`,
    "Please explain the result for a medical student: what the score or dose means, how it was worked out, what the warnings mean and what to check before acting.",
    "Do not recalculate or change any number. If something looks wrong to you, say which number and why, and point me back to the cited source.",
    "",
    "Inputs:", ...fmtIn,
    "", "Result:", ...outs,
  ];
  if (r.warnings.length) lines.push("", "Warnings:", ...r.warnings.map((w) => `- ${w.severity}: ${w.message}`));
  if (r.interpretation.length) lines.push("", "Interpretation:", ...r.interpretation.map((t) => `- ${t}`));
  lines.push("", "Method:", spec.summary, "", "Sources:", ...r.citations.map((c) => `- ${c.title}, ${c.publisher}, ${c.edition}. ${c.url}`));
  lines.push("", "Limits of use:", ...spec.limitations.map((l) => `- ${l}`));
  lines.push("", `This is educational reference material, not a medical device. ${shareUrl ? "Calculator link: " + shareUrl : ""}`.trimEnd());
  return lines.join("\n");
}
