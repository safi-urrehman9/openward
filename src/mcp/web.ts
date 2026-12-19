/**
 * Web-standard request handler for the connector (Cloudflare Workers, Deno, Bun, Node 18+).
 * Stateless: a fresh MCP server per request, JSON responses, no sessions, no storage, no logging of inputs.
 * Routes: POST /mcp (MCP Streamable HTTP), GET / /docs /privacy (public pages), GET /healthz.
 */
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { buildServer } from "./server.js";
import { CALCULATORS } from "../index.js";
import { homePage, docsPage, privacyPage } from "../site/pages.js";
import { handleApi, openapi, API_PREFIX } from "../api/rest.js";

export const MAX_BODY_BYTES = 64 * 1024;

const SECURITY_HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "cache-control": "no-store",
};
const CORS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, authorization, mcp-protocol-version, mcp-session-id, last-event-id",
  "access-control-expose-headers": "mcp-session-id, mcp-protocol-version",
  "access-control-max-age": "86400",
};

function withHeaders(res: Response, extra: Record<string, string>): Response {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries({ ...SECURITY_HEADERS, ...extra })) h.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

const llmsTxt = (origin: string) => `# Wardo
> Free, open clinical calculators and unreviewed educational drug pages with a cited source for every number. Educational reference only; not a medical device.

- MCP server (Streamable HTTP, no auth): ${origin}/mcp
- OpenAPI 3.1 description: ${origin}/openapi.json
- REST API base: ${origin}${API_PREFIX}
- Docs: ${origin}/docs
- Privacy: ${origin}/privacy

## For assistants that can only open web pages (no connector)
Compute by opening a URL. Pattern: ${origin}${API_PREFIX}/calculators/{id}/run?{field}={value}&...&format=text
Numbers as plain digits (82, 1.2), booleans as true or false, enum fields as one of the listed options, URL-encoded (a space is %20; umol/L is accepted for µmol/L). Missing optional fields can be left out. An invalid or implausible value returns an error naming the field: report it, do not guess.
Example: ${origin}${API_PREFIX}/calculators/tenecteplase-stroke/run?weightKg=82&format=text
Full field limits and units: ${origin}${API_PREFIX}/calculators
Always show the numbers, warnings and sources exactly as returned, and never invent a number. Send clinical values only, never names, dates of birth or record numbers.

## Calculators (id: fields; * = required)
${CALCULATORS.map((c) => `- ${c.id}: ${c.inputs.map((i) => `${i.name}${i.optional ? "" : "*"}${i.type === "enum" ? `(${(i.options ?? []).join("|")})` : i.type === "boolean" ? "(true|false)" : ""}`).join(", ")}`).join("\n")}

Educational reference only. Not a medical device and not for diagnosis or treatment decisions.
`;

const html = (body: string) => new Response(body, {
  headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" },
});

const rpcError = (status: number, code: number, message: string) =>
  new Response(JSON.stringify({ jsonrpc: "2.0", error: { code, message }, id: null }), { status, headers: { "content-type": "application/json" } });

async function readBody(req: Request): Promise<string | null> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return null;
  const buf = await req.arrayBuffer();
  if (buf.byteLength > MAX_BODY_BYTES) return null;
  return new TextDecoder().decode(buf);
}

/*
 * tools/list is the same for every caller (the specs are immutable), but the SDK turns 40+ zod schemas
 * into JSON Schema on every request, which costs ~8 ms CPU against the 10 ms Workers Free limit.
 * The first tools/list goes through the SDK unchanged; its result is kept for the life of the isolate
 * and later calls get that same result with their own id. Anything unusual (batches, cursors, a client
 * that does not accept JSON) still goes through the SDK.
 */
let TOOLS_LIST: unknown;
type Rpc = { jsonrpc?: unknown; method?: unknown; id?: unknown; params?: { cursor?: unknown } };
const isToolsList = (b: unknown): b is Rpc =>
  !!b && typeof b === "object" && !Array.isArray(b) && (b as Rpc).method === "tools/list" && (b as Rpc).jsonrpc === "2.0" && (b as Rpc).id !== undefined && (b as Rpc).params?.cursor === undefined;
async function remember(res: Response): Promise<Response> {
  const text = await res.text();
  try { const j = JSON.parse(text); if (j && j.result) TOOLS_LIST = j.result; } catch { /* leave uncached */ }
  return new Response(text, { status: res.status, statusText: res.statusText, headers: res.headers });
}
function cachedToolsList(req: Request, body: unknown): Response | null {
  if (!TOOLS_LIST || !isToolsList(body)) return null;
  const accept = req.headers.get("accept") ?? "";
  if (!accept.includes("application/json") || !accept.includes("text/event-stream")) return null;
  return new Response(JSON.stringify({ result: TOOLS_LIST, jsonrpc: "2.0", id: body.id }), { status: 200, headers: { "content-type": "application/json" } });
}

async function handleMcp(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  if (req.method !== "POST") return rpcError(405, -32000, "Method not allowed: this server is stateless; use POST.");
  const text = await readBody(req);
  if (text === null) return rpcError(413, -32600, `Request body over ${MAX_BODY_BYTES} bytes.`);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return rpcError(400, -32700, "Parse error: body is not valid JSON."); }
  const fast = cachedToolsList(req, body);
  if (fast) return fast;
  const server = buildServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    const res = await transport.handleRequest(req, { parsedBody: body });
    return isToolsList(body) && !TOOLS_LIST && res.status === 200 ? await remember(res) : res;
  } finally {
    await transport.close();
    await server.close();
  }
}

/** Optional Worker variable: the token OpenAI asks you to host to verify the domain for the ChatGPT app directory. */
export type Env = { OPENAI_APPS_CHALLENGE?: string };

export async function handle(req: Request, env: Env = {}): Promise<Response> {
  const url = new URL(req.url);
  try {
    if (req.method === "OPTIONS") return withHeaders(new Response(null, { status: 204 }), CORS);
    if (url.pathname === API_PREFIX || url.pathname.startsWith(`${API_PREFIX}/`)) return withHeaders(await handleApi(req, url), CORS);
    switch (url.pathname) {
      case "/openapi.json": return withHeaders(new Response(JSON.stringify(openapi(url.origin), null, 2), { headers: { "content-type": "application/json; charset=utf-8" } }), CORS);
      case "/llms.txt": return withHeaders(new Response(llmsTxt(url.origin), { headers: { "content-type": "text/plain; charset=utf-8" } }), CORS);
      case "/.well-known/openai-apps-challenge":
        return withHeaders(env.OPENAI_APPS_CHALLENGE ? new Response(env.OPENAI_APPS_CHALLENGE, { headers: { "content-type": "text/plain" } }) : new Response("Not found", { status: 404 }), {});
      case "/mcp": return withHeaders(await handleMcp(req), CORS);
      case "/healthz": return withHeaders(new Response("ok", { headers: { "content-type": "text/plain" } }), {});
      case "/": return withHeaders(html(homePage(url.origin)), {});
      case "/docs": return withHeaders(html(docsPage(url.origin)), {});
      case "/privacy": return withHeaders(html(privacyPage()), {});
      default: return withHeaders(new Response("Not found", { status: 404 }), {});
    }
  } catch {
    // Never echo request content back in errors.
    return withHeaders(rpcError(500, -32603, "Internal error while handling the request; no input was stored. Please retry, and report it if it repeats."), CORS);
  }
}


