/**
 * Plain REST + OpenAPI 3.1 facade over the same calculators the MCP server uses, for AI platforms
 * and tools that speak HTTP/OpenAPI but not MCP (ChatGPT custom GPT Actions, Gemini/Grok function calling,
 * scripts). Read-only, no auth, no storage. Every route is a thin wrapper: the maths lives in core.
 * Limits follow ChatGPT Actions: operation descriptions <= 300 chars, parameter descriptions <= 700,
 * response text < 100,000 chars, one request well inside 45 s.
 */
import {
  CALCULATORS, CITATIONS, DATA_VERSION, DISCLAIMER, ValidationError, run, ANTIBIOTIC_GUIDE, GUIDE_CITATION, GUIDE_VERSION,
  searchGuide, DRUGS, DRUG_NOTE, HELD_NOTE, getDrug, searchDrugs, factCounts, drugFamily,
} from "../index.js";
import { SERVER_VERSION, renderText } from "../mcp/server.js";
import type { Result } from "../core/types.js";

/** Decimal only: rejects hex/octal/binary literals, Infinity and unit suffixes that Number() would accept or mangle. */
const DECIMAL = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;

export const API_PREFIX = "/api/v1";
export const MAX_API_BODY = 16 * 1024;
const MAX_RESPONSE_CHARS = 95_000;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8" } });
const err = (status: number, code: string, message: string, extra: Record<string, unknown> = {}) =>
  json({ error: { code, message, ...extra } }, status);

const calcSummary = (s: (typeof CALCULATORS)[number]) => ({
  id: s.id, name: s.name, version: s.version, category: s.category, summary: s.summary,
  inputs: s.inputs, limitations: s.limitations, sources: s.citations, review: s.review,
});

/** Responses stay under the ChatGPT Actions 100k-character limit; a drug page that would exceed it is trimmed to its text form. */
function sized(data: unknown): Response {
  const body = JSON.stringify(data);
  if (body.length > MAX_RESPONSE_CHARS) return err(502, "response_too_large", "This answer is too large for one response. Ask for a narrower query.");
  return new Response(body, { headers: { "content-type": "application/json; charset=utf-8" } });
}

async function readJson(req: Request): Promise<{ ok: true; value: unknown } | { ok: false; res: Response }> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_API_BODY) return { ok: false, res: err(413, "body_too_large", `Request body over ${MAX_API_BODY} bytes.`) };
  const buf = await req.arrayBuffer();
  if (buf.byteLength > MAX_API_BODY) return { ok: false, res: err(413, "body_too_large", `Request body over ${MAX_API_BODY} bytes.`) };
  try { return { ok: true, value: JSON.parse(new TextDecoder().decode(buf)) }; }
  catch { return { ok: false, res: err(400, "bad_json", "Body is not valid JSON.") }; }
}

export async function handleApi(req: Request, url: URL): Promise<Response> {
  const path = url.pathname.slice(API_PREFIX.length).replace(/\/+$/, "") || "/";
  let seg: string[];
  try { seg = path.split("/").filter(Boolean).map(decodeURIComponent); }
  catch { return err(400, "bad_path", "The address has a malformed %-escape."); }
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  const get = req.method === "GET" || req.method === "HEAD";

  if (seg.length === 0 && get) return json({ name: "Wardo API", version: SERVER_VERSION, dataVersion: DATA_VERSION, openapi: `${url.origin}/openapi.json`, disclaimer: DISCLAIMER });

  if (seg[0] === "calculators") {
    if (seg.length === 1) {
      if (!get) return err(405, "method_not_allowed", "Use GET.");
      return sized({ dataVersion: DATA_VERSION, calculators: CALCULATORS.map(calcSummary) });
    }
    const spec = CALCULATORS.find((c) => c.id === seg[1]);
    if (!spec) return err(404, "unknown_calculator", `No calculator '${seg[1]}'. GET ${API_PREFIX}/calculators lists the ids.`);
    if (seg.length === 2 && get) return sized(calcSummary(spec));
    // GET run ("link mode"): lets an assistant with only web browsing (no connector) compute by opening a URL.
    // Same validation and code path as POST. Strict parsing: decimal numbers only, each field once, `format` reserved.
    if (seg.length === 3 && seg[2] === "run" && get) {
      const inputs: Record<string, unknown> = {};
      let format = "json";
      for (const [k, raw] of url.searchParams) {
        if (k === "format") {
          if (raw !== "json" && raw !== "text") return err(422, "invalid_input", "format: must be json or text", { field: k });
          format = raw; continue;
        }
        if (k in inputs) return err(422, "invalid_input", `${k}: given more than once`, { field: k });
        const f = spec.inputs.find((i) => i.name === k);
        if (f?.type === "number") {
          const t = raw.trim();
          if (!DECIMAL.test(t)) return err(422, "invalid_input", `${k}: must be a plain decimal number, e.g. 82 or 1.2`, { field: k });
          inputs[k] = Number(t);
        } else if (f?.type === "boolean") {
          if (raw !== "true" && raw !== "false") return err(422, "invalid_input", `${k}: must be true or false`, { field: k });
          inputs[k] = raw === "true";
        } else if (f?.type === "enum" && !f.options?.includes(raw) && f.options?.includes(raw.replace(/umol/g, "\u00b5mol"))) {
          inputs[k] = raw.replace(/umol/g, "\u00b5mol"); // ASCII alias, so a typed URL needs no µ
        } else inputs[k] = raw;
      }
      let result: Result;
      try { result = run(spec, inputs); }
      catch (e) {
        if (e instanceof ValidationError) return err(422, "invalid_input", e.message, { field: e.field });
        return err(500, "calculation_failed", "The calculation failed. No input was stored.");
      }
      if (format === "text") return new Response(renderText(result), { headers: { "content-type": "text/plain; charset=utf-8" } });
      return sized(result);
    }
    if (seg.length === 3 && seg[2] === "run" && req.method === "POST") {
      const body = await readJson(req);
      if (!body.ok) return body.res;
      const inputs = (body.value as { inputs?: unknown })?.inputs ?? body.value;
      if (!inputs || typeof inputs !== "object" || Array.isArray(inputs)) return err(400, "bad_inputs", "Send a JSON object of inputs, or {\"inputs\": {...}}.");
      try {
        return sized(run(spec, Object.fromEntries(Object.entries(inputs as Record<string, unknown>).filter(([, v]) => v !== undefined && v !== null))));
      } catch (e) {
        if (e instanceof ValidationError) return err(422, "invalid_input", e.message, { field: e.field });
        return err(500, "calculation_failed", "The calculation failed. No input was stored.");
      }
    }
    return err(405, "method_not_allowed", "Use GET to read a calculator; GET or POST /run to compute.");
  }

  if (seg[0] === "sources" && seg.length === 2 && get) {
    const c = CITATIONS[seg[1]];
    return c ? sized(c) : err(404, "unknown_source", `No source '${seg[1]}'.`);
  }

  if (seg[0] === "drugs" && get) {
    if (seg.length === 1) {
      const q = url.searchParams.get("q")?.trim().slice(0, 60);
      const list = (q ? searchDrugs(q) : DRUGS).map((d) => ({ id: d.id, name: d.name, class: d.class, group: drugFamily(d), routes: d.routes, doseFacts: factCounts(d), review: d.review.status }));
      return sized({ dataVersion: DATA_VERSION, note: DRUG_NOTE, count: list.length, drugs: list });
    }
    const d = getDrug(seg[1].toLowerCase()) ?? searchDrugs(seg[1])[0];
    return d ? sized({ dataVersion: DATA_VERSION, heldNote: HELD_NOTE, disclaimer: DISCLAIMER, drug: d }) : err(404, "unknown_drug", `No drug page matches '${seg[1]}'.`);
  }

  if (seg[0] === "antibiotic-guide" && seg.length === 1 && get) {
    const q = url.searchParams.get("q")?.trim().slice(0, 100) ?? "";
    const rows = searchGuide(q);
    return sized({ dataVersion: DATA_VERSION, guideVersion: GUIDE_VERSION, source: CITATIONS[GUIDE_CITATION], total: ANTIBIOTIC_GUIDE.length, query: q, rows: q ? rows : rows.map((r) => ({ id: r.id, section: r.section, condition: r.condition })), disclaimer: DISCLAIMER });
  }

  return err(404, "not_found", `No route ${req.method} ${url.pathname}. See /openapi.json.`);
}

/** OpenAPI 3.1 description. Short generic operations (not one per calculator) keep it inside ChatGPT Actions limits. */
export function openapi(origin: string): unknown {
  const idParam = (name: string, description: string) => ({ name, in: "path", required: true, description, schema: { type: "string" } });
  const q = (description: string) => ({ name: "q", in: "query", required: false, description, schema: { type: "string", maxLength: 100 } });
  const ok = (description: string) => ({ "200": { description, content: { "application/json": { schema: { type: "object", additionalProperties: true } } } } });
  return {
    openapi: "3.1.0",
    info: {
      title: "Wardo clinical calculators",
      version: SERVER_VERSION,
      description: "Free, read-only clinical calculators and unreviewed educational drug pages, each result with its sources. Educational reference only; not a medical device. No account, nothing stored.",
      license: { name: "MIT (code), CC BY-SA 4.0 (content)", url: "https://github.com/safi-urrehman9/openward" },
    },
    servers: [{ url: origin }],
    paths: {
      [`${API_PREFIX}/calculators`]: { get: { operationId: "listCalculators", summary: "List calculators and their inputs",
        description: "Lists every calculator with id, input fields (name, type, unit, limits), limitations and sources. Call this first to learn the exact inputs.", responses: ok("Calculator list") } },
      [`${API_PREFIX}/calculators/{id}`]: { get: { operationId: "getCalculator", summary: "One calculator's inputs and sources",
        description: "Returns one calculator's input fields, limitations, sources and review status.", parameters: [idParam("id", "Calculator id from listCalculators, for example curb65 or ckd-epi-2021.")], responses: ok("Calculator") } },
      [`${API_PREFIX}/calculators/{id}/run`]: { post: { operationId: "runCalculator", summary: "Compute a score or dose",
        description: "Computes one published score or dose. Returns values, warnings, interpretation and sources. Send clinical values only, never names or identifiers.",
        parameters: [idParam("id", "Calculator id from listCalculators.")],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", description: "Input values keyed by the field names from getCalculator, for example {\"weightKg\": 82}. May be wrapped as {\"inputs\": {...}}.", additionalProperties: true } } } },
        responses: { ...ok("Result with outputs, warnings, interpretation, citations"), "422": { description: "Invalid input; the message names the field and the reason." } } } },
      [`${API_PREFIX}/sources/{id}`]: { get: { operationId: "getSource", summary: "Full citation for a source id",
        description: "Returns title, publisher, edition, URL and date accessed for a source id returned in a result.", parameters: [idParam("id", "Source id, for example lim-2003-curb65.")], responses: ok("Citation") } },
      [`${API_PREFIX}/drugs`]: { get: { operationId: "listDrugs", summary: "List or search antibacterial drug pages",
        description: "Unreviewed educational antibacterial pages. Optional q filters by name or class. Returns ids and dose-check counts.", parameters: [q("Drug name or class to match, for example vancomycin or carbapenem.")], responses: ok("Drug list") } },
      [`${API_PREFIX}/drugs/{id}`]: { get: { operationId: "getDrug", summary: "One antibacterial drug page",
        description: "Class, routes, boxed warning, dose check with sources, dosing summaries, contraindications and warnings. Held doses list every source's number and choose none.", parameters: [idParam("id", "Drug id from listDrugs, for example meropenem.")], responses: ok("Drug page") } },
      [`${API_PREFIX}/antibiotic-guide`]: { get: { operationId: "searchAntibioticGuide", summary: "Empirical antibiotic choices, India NTG 2025",
        description: "Searches India's National Treatment Guidelines for Antimicrobial Use by syndrome or drug. With no q, lists the syndromes covered.", parameters: [q("Words to match, for example pyelonephritis or meningitis.")], responses: ok("Guideline rows") } },
    },
  };
}
