/**
 * Module registry. Results look up their module here for its data version and citations, so the engine
 * has no clinical content of its own and a new domain plugs in by registering a manifest.
 */
import type { Citation, ModuleManifest, SourcedConstant } from "./types.js";

const modules = new Map<string, ModuleManifest>();
const byCalculator = new Map<string, ModuleManifest>();

export function registerModule(m: ModuleManifest): void {
  if (modules.has(m.id)) throw new Error(`Module ${m.id} is already registered`);
  checkManifest(m, [...byCalculator.keys()]);
  modules.set(m.id, m);
  for (const c of m.calculators) byCalculator.set(c.id, m);
}

export function moduleOf(calculatorId: string): ModuleManifest {
  const m = byCalculator.get(calculatorId);
  if (!m) throw new Error(`No registered module has calculator ${calculatorId}`);
  return m;
}

export function listModules(): ModuleManifest[] { return [...modules.values()]; }

export function citationIn(m: ModuleManifest, id: string): Citation {
  const c = m.citations[id];
  if (!c) throw new Error(`Unknown citation in ${m.id}: ${id}`);
  return c;
}

/** Every SourcedConstant in a knowledge base, with its dotted path (array items as [i]). */
export function constantsOf(kb: object): Array<{ path: string; constant: SourcedConstant }> {
  const out: Array<{ path: string; constant: SourcedConstant }> = [];
  const walk = (o: unknown, p: string) => {
    if (Array.isArray(o)) { o.forEach((v, i) => walk(v, `${p}[${i}]`)); return; }
    if (o && typeof o === "object") {
      const r = o as Record<string, unknown>;
      if (typeof r.value === "number" && typeof r.citation === "string") out.push({ path: p, constant: r as unknown as SourcedConstant });
      else for (const [k, v] of Object.entries(r)) walk(v, p ? `${p}.${k}` : k);
    }
  };
  walk(kb, "");
  return out;
}

/** Checks a manifest without registering it: unique calculator ids, and every citation inside the module's own sources. */
export function checkManifest(m: ModuleManifest, takenCalculatorIds: Iterable<string> = []): void {
  const ids = new Set(takenCalculatorIds);
  for (const c of m.calculators) {
    if (ids.has(c.id)) throw new Error(`Calculator id ${c.id} in ${m.id} is already used`);
    for (const cid of c.citations) if (!m.citations[cid]) throw new Error(`${m.id}/${c.id} cites ${cid}, which is not in ${m.id}'s sources`);
    const extra = [c.sourceCheck?.citation, ...(c.pointsTable ?? []).map((r) => r.citation)].filter((x): x is string => !!x);
    for (const cid of extra) {
      if (!m.citations[cid]) throw new Error(`${m.id}/${c.id} cites ${cid}, which is not in ${m.id}'s sources`);
      if (!c.citations.includes(cid)) throw new Error(`${m.id}/${c.id}: ${cid} is used but not listed in its citations`);
    }
  }
  for (const { path, constant } of constantsOf(m.knowledgeBase))
    if (!m.citations[constant.citation]) throw new Error(`${m.id}: ${path} cites ${constant.citation}, which is not in ${m.id}'s sources`);
}
