import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { CALCULATORS, CITATIONS, DATA_VERSION, DISCLAIMER, ValidationError, run, ANTIBIOTIC_GUIDE, GUIDE_CITATION, GUIDE_VERSION, CHECKED_NOTE, searchGuide, renderRow, ECG_CASES, getEcgCase, describeStrip, RHYTHMS, NEURO_CASES, getNeuroCase, renderCase, stepAnswer, caseCitations, DRUGS, DRUG_NOTE, HELD_NOTE, getDrug, searchDrugs, renderDrug, drugFamily, factCounts, type CalculatorSpec, type InputField, type Result } from "../index.js";

export const SERVER_NAME = "openward";
export const SERVER_VERSION = "0.5.0";

/** Build a zod shape from the calculator's own field list, so the app and the MCP tools share one schema. */
export function zodShape(fields: InputField[]): Record<string, z.ZodTypeAny> {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of fields) {
    let t: z.ZodTypeAny;
    const desc = `${f.description}${f.unit ? ` Unit: ${f.unit}.` : ""}`;
    if (f.type === "number") {
      let n = z.number();
      if (f.min !== undefined) n = n.min(f.min);
      if (f.max !== undefined) n = n.max(f.max);
      t = n;
    } else if (f.type === "boolean") t = z.boolean();
    else {
      // Accept Greek mu (U+03BC) as well as the micro sign (U+00B5): they look the same and AI clients send either.
      const opts = f.options as string[];
      const alt = opts.map((o) => o.replace(/\u00b5/g, "\u03bc")).filter((o) => !opts.includes(o));
      t = z.enum([...opts, ...alt] as [string, ...string[]]);
    }
    t = t.describe(desc);
    shape[f.name] = f.optional ? t.optional() : t;
  }
  return shape;
}

/** Schemas are built once per process: the specs are immutable and a stateless server is rebuilt per request. */
const SHAPES = new Map<string, Record<string, z.ZodTypeAny>>();
function shapeFor(spec: CalculatorSpec) {
  let s = SHAPES.get(spec.id);
  if (!s) { s = zodShape(spec.inputs); SHAPES.set(spec.id, s); }
  return s;
}

/** Plain-text rendering the model reads; structuredContent carries the full machine-readable result. */
export function renderText(r: Result): string {
  const lines = [`${r.calculator} v${r.calculatorVersion} (data ${r.dataVersion})`];
  for (const o of Object.values(r.outputs)) lines.push(`- ${o.label}: ${o.value}${o.unit ? " " + o.unit : ""}${o.capped ? ` (capped at published maximum${o.uncapped !== undefined ? `; weight-based ${o.uncapped}${o.unit ? " " + o.unit : ""}` : ""})` : ""}`);
  if (r.interpretation.length) lines.push("", ...r.interpretation);
  if (r.warnings.length) lines.push("", "Warnings:", ...r.warnings.map((w) => `- [${w.severity}] ${w.message}`));
  lines.push("", "Sources:", ...r.citations.map((c) => `- ${c.title}. ${c.publisher}, ${c.edition}. ${c.url}`));
  lines.push("", r.disclaimer);
  return lines.join("\n");
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

function toolName(spec: CalculatorSpec) {
  return `calc_${spec.id.replace(/-/g, "_")}`;
}

export function buildServer(): McpServer {
  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    { instructions: `Deterministic clinical calculators and dose tools (data ${DATA_VERSION}). Each tool computes one published score or dose from the clinical values given, applies the published maximum doses, and returns the numbers with warnings, an interpretation and the sources used. Inputs are clinical values only (weight, age, laboratory results); no names or identifiers are needed or stored. ${DISCLAIMER}` },
  );

  for (const spec of CALCULATORS) {
    server.registerTool(toolName(spec), {
      title: spec.name,
      description: `${spec.summary} Limitations: ${spec.limitations.join(" ")}`,
      inputSchema: shapeFor(spec),
      annotations: { title: spec.name, ...READ_ONLY },
    }, async (args: Record<string, unknown>) => {
      // Drop keys the client sent as undefined so optional fields behave.
      const input = Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined));
      try {
        const result = run(spec, input);
        return { content: [{ type: "text" as const, text: renderText(result) }], structuredContent: result as unknown as Record<string, unknown> };
      } catch (e) {
        const msg = e instanceof ValidationError ? `Invalid input. ${e.message}` : `Calculation failed: ${(e as Error).message}`;
        return { isError: true, content: [{ type: "text" as const, text: msg }] };
      }
    });
  }

  server.registerTool("list_calculators", {
    title: "List clinical calculators",
    description: "Lists every calculator with its id, tool name, category, inputs, limitations, sources and clinical review status.",
    inputSchema: {},
    annotations: { title: "List clinical calculators", ...READ_ONLY },
  }, async () => {
    const list = CALCULATORS.map((s) => ({
      id: s.id, tool: toolName(s), name: s.name, version: s.version, category: s.category, summary: s.summary,
      inputs: s.inputs, limitations: s.limitations, citations: s.citations, review: s.review,
    }));
    return { content: [{ type: "text" as const, text: JSON.stringify({ dataVersion: DATA_VERSION, calculators: list }, null, 2) }], structuredContent: { dataVersion: DATA_VERSION, calculators: list } };
  });

  server.registerTool("antibiotic_guide", {
    title: "Empirical antibiotic guide (India NTG 2025)",
    description: `Looks up empirical antimicrobial choices by syndrome or drug in India's National Treatment Guidelines for Antimicrobial Use (NCDC/ICMR, ${GUIDE_VERSION}). Returns the guideline's own printed first-line and alternative regimens, durations and notes, with our flags where the printed table is ambiguous. Leave query empty to list all syndromes covered. Adult doses unless printed per kg.`,
    inputSchema: { query: z.string().max(100).optional().describe("Words to match, e.g. 'pyelonephritis', 'meningitis', 'nitrofurantoin'. Empty lists every syndrome.") },
    annotations: { title: "Empirical antibiotic guide", ...READ_ONLY },
  }, async ({ query }: { query?: string }) => {
    const rows = searchGuide(query ?? "");
    const src = CITATIONS[GUIDE_CITATION];
    if (!query) {
      const text = [`${ANTIBIOTIC_GUIDE.length} syndromes from ${src.title} (${GUIDE_VERSION}):`, ...rows.map((r) => `- ${r.id}: ${r.section}, ${r.condition}`), "", DISCLAIMER].join("\n");
      return { content: [{ type: "text" as const, text }], structuredContent: { dataVersion: DATA_VERSION, rows: rows.map((r) => ({ id: r.id, section: r.section, condition: r.condition })) } };
    }
    if (!rows.length) return { content: [{ type: "text" as const, text: `No syndrome or drug matches '${query}'. Call with no query to list what is covered.` }] };
    const checkNote = rows.every((r) => r.verification === "checked") ? [CHECKED_NOTE] : [];
    const text = [...rows.map(renderRow), ...checkNote, `Source: ${src.title}. ${src.publisher}, ${src.edition}. ${src.url}`, DISCLAIMER].join("\n\n");
    return { content: [{ type: "text" as const, text }], structuredContent: { dataVersion: DATA_VERSION, source: src, rows } as unknown as Record<string, unknown> };
  });

  server.registerTool("ecg_strip", {
    title: "ECG rhythm simulator",
    description: "Generates a simulated six-limb-lead ECG strip for teaching and returns what it shows, measured from the waveform: rates, PR by beat, QRS, QT and QTc, net QRS polarity in each lead, the rhythm reading and guideline-based teaching points. Pick a ready-made case (list them with no arguments) or set the rhythm and intervals yourself. Use quiz true to withhold the answer so the user can try first.",
    inputSchema: {
      case: z.enum(ECG_CASES.map((c) => c.id) as [string, ...string[]]).optional().describe("A teaching case id. Leave empty, with no rhythm, to list the cases."),
      quiz: z.boolean().optional().describe("Withhold the reading and teaching points."),
      rhythm: z.enum(RHYTHMS as unknown as [string, ...string[]]).optional().describe("For a custom strip instead of a case."),
      rate: z.number().min(20).max(250).optional().describe("Ventricular rate, or the escape rate in complete block, bpm. Default 72."),
      atrialRate: z.number().min(30).max(350).optional().describe("P-wave or flutter rate for blocks, complete block, VT and flutter."),
      conduction: z.number().int().min(2).max(6).optional().describe("Flutter n:1, or Mobitz n:(n-1)."),
      prMs: z.number().min(80).max(400).optional().describe("PR interval, ms. Default 160."),
      qrsMs: z.number().min(60).max(200).optional().describe("QRS duration, ms. Default 90 (160 for VT)."),
      qtMs: z.number().min(200).max(700).optional().describe("QT interval, ms. Default 400 (300 for fast rhythms)."),
      axisDeg: z.number().min(-180).max(180).optional().describe("Mean frontal QRS axis, degrees. Default 60."),
      sex: z.enum(["female", "male"]).optional().describe("Reads the long-QT limit for this sex."),
    },
    annotations: { title: "ECG rhythm simulator", ...READ_ONLY },
  }, async (a: { case?: string; quiz?: boolean; rhythm?: string; rate?: number; atrialRate?: number; conduction?: number; prMs?: number; qrsMs?: number; qtMs?: number; axisDeg?: number; sex?: "female" | "male" }) => {
    try {
      if (!a.case && !a.rhythm) {
        const text = [`${ECG_CASES.length} teaching strips:`, ...ECG_CASES.map((c) => `- ${c.id}: ${c.title} (${c.level})`), "", "Or give a rhythm and intervals for a custom strip.", "", DISCLAIMER].join("\n");
        return { content: [{ type: "text" as const, text }], structuredContent: { dataVersion: DATA_VERSION, cases: ECG_CASES.map((c) => ({ id: c.id, title: c.title, level: c.level })) } };
      }
      const c = a.case ? getEcgCase(a.case) : undefined;
      const rhythm = (a.rhythm ?? c!.params.rhythm) as (typeof RHYTHMS)[number];
      const fast = rhythm === "vt" || rhythm === "af" || (a.rate ?? 72) > 110;
      const params = c && !a.rhythm ? c.params : {
        rhythm, rate: a.rate ?? 72, atrialRate: a.atrialRate, conduction: a.conduction, prMs: a.prMs ?? 160,
        qrsMs: a.qrsMs ?? (rhythm === "vt" ? 160 : 90), qtMs: a.qtMs ?? (fast ? 300 : 400), axisDeg: a.axisDeg ?? 60,
      };
      const rep = describeStrip(params, { c, quiz: a.quiz, sex: a.sex });
      const text = [rep.text, "", DISCLAIMER].join("\n");
      const r = rep.reading;
      return { content: [{ type: "text" as const, text }], structuredContent: {
        dataVersion: DATA_VERSION, case: c?.id ?? null, params,
        measured: { ventricularRate: r.ventricularRate, atrialRate: r.atrialRate, prMs: r.prMs, qrsMs: r.qrsMs, qtMs: r.qtMs, qtcFraminghamMs: r.qtcFraminghamMs, qtcBazettMs: r.qtcBazettMs, axisDeg: r.axisDeg, polarities: rep.polarities },
        ...(a.quiz ? {} : { rhythm: r.rhythm, reading: r.rhythmName, findings: r.findings }),
      } as unknown as Record<string, unknown> };
    } catch (e) {
      const msg = e instanceof ValidationError || e instanceof Error ? e.message : String(e);
      return { isError: true, content: [{ type: "text" as const, text: `Could not make that strip: ${msg}` }] };
    }
  });

  server.registerTool("neuro_case", {
    title: "Neurology practice cases",
    description: "Fictional neurology teaching cases (stroke, haemorrhage, TIA, head injury, status epilepticus, Guillain-Barre, coma) worked through the app's own cited calculators. Every answer is computed by those calculators, and every scored finding is quoted from the case text. List cases with no arguments; use quiz true to give the case and questions without answers, then call again without quiz to mark them.",
    inputSchema: {
      case: z.enum(NEURO_CASES.map((c) => c.id) as [string, ...string[]]).optional().describe("Case id. Leave empty to list the cases."),
      quiz: z.boolean().optional().describe("Withhold the answers and teaching points."),
    },
    annotations: { title: "Neurology practice cases", ...READ_ONLY },
  }, async (a: { case?: string; quiz?: boolean }) => {
    if (!a.case) {
      const text = [`${NEURO_CASES.length} neurology cases:`, ...NEURO_CASES.map((c) => `- ${c.id}: ${c.title} (${c.level})`), "", DISCLAIMER].join("\n");
      return { content: [{ type: "text" as const, text }], structuredContent: { dataVersion: DATA_VERSION, cases: NEURO_CASES.map((c) => ({ id: c.id, title: c.title, level: c.level })) } };
    }
    const c = getNeuroCase(a.case);
    const cites = caseCitations(CALCULATORS, c).map((id) => CITATIONS[id]).filter(Boolean);
    const text = [renderCase(CALCULATORS, c, { quiz: a.quiz }), "", "Sources:", ...cites.map((x) => `- ${x.title}. ${x.publisher}, ${x.edition}. ${x.url}`), "", "This patient is fictional.", DISCLAIMER].join("\n");
    const steps = c.steps.map((s) => {
      const ans = stepAnswer(CALCULATORS, c, s);
      return { question: s.question, kind: s.kind, calculator: s.calc, ...(ans.options && ans.options.length <= 8 ? { options: ans.options } : {}), ...(a.quiz ? {} : { answer: ans.answer, evidence: ans.evidence ?? null }) };
    });
    return { content: [{ type: "text" as const, text }], structuredContent: { dataVersion: DATA_VERSION, case: c.id, title: c.title, stem: c.stem, steps, sources: cites.map((x) => x.id) } as unknown as Record<string, unknown> };
  });

  server.registerTool("drug_info", {
    title: "Antibacterial drug pages",
    description: `Unreviewed educational drug pages for ${DRUGS.length} antibacterials, written from US labels, a second label (UK SmPC or Health Canada) and India's NTG 2025. Each page gives class, routes, boxed warning, a dose check, our summary of adult, child, kidney and liver dosing, contraindications, key warnings and sources. In the dose check, a number that independent sources agree on is given once; a number they disagree on, that one source gives in more detail than the others, or that only one source gives, is HELD: every source's number is listed with its name and no value is chosen. Give a drug name or id; leave it empty to list the drugs.`,
    inputSchema: { drug: z.string().max(60).optional().describe("Drug name or id, e.g. 'vancomycin', 'piperacillin-tazobactam'. Empty lists every drug.") },
    annotations: { title: "Antibacterial drug pages", ...READ_ONLY },
  }, async ({ drug }: { drug?: string }) => {
    if (!drug?.trim()) {
      const list = DRUGS.map((d) => { const c = factCounts(d); return { id: d.id, name: d.name, class: d.class, group: drugFamily(d), routes: d.routes, doseFacts: c, review: d.review.status }; });
      const text = [`${DRUGS.length} drug pages (${DRUG_NOTE}):`, ...list.map((d) => `- ${d.id}: ${d.name}, ${d.class}; doses ${d.doseFacts.agree} agree, ${d.doseFacts.disagree + d.doseFacts["single-source"] + d.doseFacts.partial} held`), "", DISCLAIMER].join("\n");
      return { content: [{ type: "text" as const, text }], structuredContent: { dataVersion: DATA_VERSION, drugs: list } as unknown as Record<string, unknown> };
    }
    const d = getDrug(drug.trim().toLowerCase().replace(/\s+/g, "-")) ?? searchDrugs(drug)[0];
    if (!d) return { isError: true, content: [{ type: "text" as const, text: `No drug page matches '${drug}'. Call with no drug to list the ${DRUGS.length} pages.` }] };
    const text = [renderDrug(d), "", HELD_NOTE, DISCLAIMER].join("\n");
    return { content: [{ type: "text" as const, text }], structuredContent: { dataVersion: DATA_VERSION, heldNote: HELD_NOTE, drug: d } as unknown as Record<string, unknown> };
  });

  server.registerTool("get_source", {
    title: "Get a cited source",
    description: "Returns the full citation (title, publisher, edition, URL, DOI, date accessed) for a source id returned by a calculator.",
    inputSchema: { id: z.string().describe("Citation id, e.g. lim-2003-curb65.") },
    annotations: { title: "Get a cited source", ...READ_ONLY },
  }, async ({ id }: { id: string }) => {
    const c = CITATIONS[id];
    if (!c) return { isError: true, content: [{ type: "text" as const, text: `Unknown source id: ${id}` }] };
    return { content: [{ type: "text" as const, text: JSON.stringify(c, null, 2) }], structuredContent: c as unknown as Record<string, unknown> };
  });

  return server;
}
