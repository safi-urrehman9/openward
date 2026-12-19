import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/mcp/web.js";
import { CALCULATORS, DRUGS, run } from "../src/index.js";
import { VECTORS } from "./vectors.js";

const BASE = "https://example.test";
const get = (p: string) => handle(new Request(`${BASE}${p}`));
const post = (p: string, body: unknown) => handle(new Request(`${BASE}${p}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

test("api: every test vector gives the same result over REST as through the core (wrapped and bare bodies)", async () => {
  for (const v of VECTORS) {
    const id = v.calc;
    const direct = run(CALCULATORS.find((c) => c.id === id)!, v.input);
    const bare = await post(`/api/v1/calculators/${id}/run`, v.input);
    assert.equal(bare.status, 200, `${id}: ${v.name}`);
    assert.deepEqual(await bare.json(), JSON.parse(JSON.stringify(direct)), `${id}: ${v.name}`);
    const wrapped = await post(`/api/v1/calculators/${id}/run`, { inputs: v.input });
    assert.deepEqual(await wrapped.json(), JSON.parse(JSON.stringify(direct)));
  }
});

test("api: invalid input is 422 naming the field; unknown ids are 404; wrong method is 405", async () => {
  const r = await post("/api/v1/calculators/alteplase-stroke/run", { weightKg: 5 });
  assert.equal(r.status, 422);
  const j = await r.json() as { error: { code: string; field: string } };
  assert.equal(j.error.code, "invalid_input");
  assert.ok(j.error.field);
  assert.equal((await get("/api/v1/calculators/nope")).status, 404);
  assert.equal((await get("/api/v1/calculators/%E0%A4")).status, 400); // broken % escape is a client error, not a 500
  assert.equal((await post("/api/v1/calculators", {})).status, 405);
  assert.equal((await post("/api/v1/calculators/curb65/run", [1])).status, 400);
  assert.equal((await handle(new Request(`${BASE}/api/v1/calculators/curb65/run`, { method: "POST", body: "{x" }))).status, 400);
  assert.equal((await post("/api/v1/calculators/curb65/run", { pad: "x".repeat(20000) })).status, 413);
});

test("api: list, sources, drugs and guide routes answer, and every response is under 100,000 characters", async () => {
  const list = await (await get("/api/v1/calculators")).json() as { calculators: { id: string }[] };
  assert.equal(list.calculators.length, CALCULATORS.length);
  assert.equal((await get("/api/v1/sources/lim-2003-curb65")).status, 200);
  assert.equal((await get("/api/v1/sources/nope")).status, 404);
  assert.equal((await get("/api/v1/antibiotic-guide")).status, 200);
  assert.equal((await get("/api/v1/antibiotic-guide?q=meningitis")).status, 200);
  const drugs = await (await get("/api/v1/drugs")).json() as { count: number };
  assert.equal(drugs.count, DRUGS.length);
  for (const d of DRUGS) {
    const r = await get(`/api/v1/drugs/${d.id}`);
    assert.equal(r.status, 200, d.id);
    assert.ok((await r.text()).length < 100_000, d.id);
  }
  for (const p of ["/api/v1/calculators", "/api/v1/antibiotic-guide?q=a", "/api/v1/drugs"]) assert.ok((await (await get(p)).text()).length < 100_000, p);
});

test("api: CORS preflight works on /api and /mcp, and responses carry the CORS header", async () => {
  for (const p of ["/api/v1/calculators/curb65/run", "/mcp", "/openapi.json"]) {
    const r = await handle(new Request(`${BASE}${p}`, { method: "OPTIONS", headers: { origin: "https://chatgpt.com", "access-control-request-method": "POST" } }));
    assert.equal(r.status, 204, p);
    assert.equal(r.headers.get("access-control-allow-origin"), "*");
    assert.match(r.headers.get("access-control-allow-headers") ?? "", /mcp-session-id/);
  }
  assert.equal((await get("/api/v1/calculators")).headers.get("access-control-allow-origin"), "*");
});

test("openapi: valid shape, servers = request origin, ChatGPT Actions length limits respected, every operationId unique", async () => {
  const r = await get("/openapi.json");
  assert.equal(r.status, 200);
  const spec = await r.json() as { openapi: string; servers: { url: string }[]; paths: Record<string, Record<string, { operationId: string; summary: string; description: string; parameters?: { description: string }[] }>> };
  assert.equal(spec.openapi, "3.1.0");
  assert.equal(spec.servers[0].url, BASE);
  const ids = new Set<string>();
  for (const [path, ops] of Object.entries(spec.paths)) for (const [method, op] of Object.entries(ops)) {
    assert.ok(op.operationId && !ids.has(op.operationId), `${method} ${path}`);
    ids.add(op.operationId);
    assert.ok(op.description.length <= 300, `${op.operationId} description ${op.description.length}`);
    assert.ok(op.summary.length <= 300);
    for (const p of op.parameters ?? []) assert.ok(p.description.length <= 700);
  }
  assert.ok(ids.size >= 6);
});

test("discovery: llms.txt lists the endpoints; openai-apps-challenge is 404 unless configured", async () => {
  const t = await (await get("/llms.txt")).text();
  assert.match(t, /example\.test\/mcp/);
  assert.match(t, /example\.test\/openapi\.json/);
  assert.match(t, /only open web pages/);
  assert.equal((await get("/.well-known/openai-apps-challenge")).status, 404);
  const r = await handle(new Request(`${BASE}/.well-known/openai-apps-challenge`), { OPENAI_APPS_CHALLENGE: "tok123" });
  assert.equal(await r.text(), "tok123");
  assert.equal((await get("/.well-known/oauth-protected-resource")).status, 404);
});

test("api: GET /run with query parameters matches POST (link mode for browsing-only assistants)", async () => {
  const v = VECTORS.find((x) => x.calc === "tenecteplase-stroke") ?? VECTORS[0];
  const qs = new URLSearchParams(Object.entries(v.input).map(([k, val]) => [k, String(val)])).toString();
  const g = await get(`/api/v1/calculators/${v.calc}/run?${qs}`);
  const p = await post(`/api/v1/calculators/${v.calc}/run`, v.input);
  assert.equal(g.status, 200);
  assert.deepEqual(await g.json(), await p.json());
  assert.equal((await get(`/api/v1/calculators/${v.calc}/run?${[...new URLSearchParams(qs).keys()][0]}=abc`)).status, 422);
  assert.equal((await get(`/api/v1/calculators/${v.calc}/run?bogus=1`)).status, 422);
});

test("api: link mode parses strictly (decimal only, one value per field, reserved format) and can answer as plain text", async () => {
  const base = "/api/v1/calculators/tenecteplase-stroke/run";
  for (const bad of ["0x52", "82kg", "Infinity", "", "8 2"]) {
    const r = await get(`${base}?weightKg=${encodeURIComponent(bad)}`);
    assert.equal(r.status, 422, `weightKg=${bad}`);
  }
  assert.equal((await get(`${base}?weightKg=82&weightKg=120`)).status, 422);
  assert.equal((await get(`${base}?weightKg=82&format=html`)).status, 422);
  assert.equal((await get(`${base}?weightKg=82.0`)).status, 200);
  const t = await get(`${base}?weightKg=82&format=text`);
  assert.equal(t.status, 200);
  assert.match(t.headers.get("content-type") ?? "", /text\/plain/);
  assert.equal(t.headers.get("cache-control"), "no-store");
  const body = await t.text();
  assert.match(body, /22\.5 mg/);
  assert.match(body, /Sources:/);
  assert.match(body, /Educational reference only/);
  assert.equal((await get("/api/v1/calculators/%E0%A4%A/run")).status, 400);
  const cg = (u: string) => get(`/api/v1/calculators/cockcroft-gault/run?age=70&weightKg=60&sex=female&creatinine=106&creatinineUnit=${u}`);
  const [ascii, micro] = await Promise.all([cg("umol/L"), cg(encodeURIComponent("\u00b5mol/L"))]);
  assert.equal(ascii.status, 200);
  assert.deepEqual(await ascii.json(), await micro.json());
});

test("llms.txt: the worked example opens and computes, and every calculator is listed with its fields", async () => {
  const t = await (await get("/llms.txt")).text();
  const ex = t.match(/Example: (\S+)/)?.[1];
  assert.ok(ex, "example URL present");
  const r = await handle(new Request(ex!));
  assert.equal(r.status, 200);
  assert.match(await r.text(), /22\.5 mg/);
  for (const c of CALCULATORS) {
    assert.ok(t.includes(`- ${c.id}: `), `${c.id} listed`);
    for (const i of c.inputs) assert.ok(t.includes(i.name), `${c.id}.${i.name} listed`);
  }
});

test("connector pages: support goes to the public GitHub issues page, no placeholder left", async () => {
  for (const p of ["/privacy", "/docs"]) {
    const h = await (await get(p)).text();
    assert.ok(!h.includes("SUPPORT_EMAIL_TO_BE_SET"), p);
    assert.match(h, /github\.com\/safi-urrehman9\/openward\/issues/, p);
  }
});

test("chatgpt plugin package: valid JSON, 5 positive and 3 negative cases naming real tools, listing limits, files present", async () => {
  const { readFileSync, existsSync } = await import("node:fs");
  const root = new URL("../../submission/chatgpt-plugin/", import.meta.url);
  const p = JSON.parse(readFileSync(new URL("plugin.json", root), "utf8"));
  const m = JSON.parse(readFileSync(new URL("mcp.json", root), "utf8"));
  const o = p.extensions["com.openai"];
  assert.equal(o.review.test_cases.positive.length, 5);
  assert.equal(o.review.test_cases.negative.length, 3);
  const tools = new Set(["drug_info", ...CALCULATORS.map((c) => `calc_${c.id.replace(/-/g, "_")}`)]);
  for (const t of o.review.test_cases.positive) for (const n of t.tools_triggered) assert.ok(tools.has(n), n);
  assert.ok(o.interface.displayName.length <= 30 && o.interface.shortDescription.length <= 30 && o.interface.longDescription.length <= 4000);
  assert.ok(!/\bfree\b/i.test(o.interface.longDescription + o.interface.shortDescription), "no pricing words");
  for (const k of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) assert.match(o.interface[k], /^https:\/\//);
  for (const f of [o.interface.logo, o.interface.composerIcon, o.onboardingSkill]) assert.ok(existsSync(new URL(f, root)), f);
  assert.equal(m.mcpServers.wardo.extensions["com.openai"].auth.type, "none");
});
