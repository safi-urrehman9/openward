import { test } from "node:test";
import assert from "node:assert/strict";
import { handle, MAX_BODY_BYTES } from "../src/mcp/web.js";
import { CALCULATORS } from "../src/index.js";

const BASE = "https://example.test";
const HDR = { "content-type": "application/json", accept: "application/json, text/event-stream" };
const rpc = (method: string, params: unknown, id = 1) =>
  handle(new Request(`${BASE}/mcp`, { method: "POST", headers: HDR, body: JSON.stringify({ jsonrpc: "2.0", id, method, params }) }));
const INIT = { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } };

test("worker: initialize returns server info and descriptive instructions", async () => {
  const r = await rpc("initialize", INIT);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("access-control-allow-origin"), "*");
  const j = await r.json() as { result: { serverInfo: { name: string }; instructions: string } };
  assert.equal(j.result.serverInfo.name, "openward");
  assert.match(j.result.instructions, /returns the numbers with warnings/);
});

test("worker: tools/list works statelessly (no session id needed)", async () => {
  const r = await rpc("tools/list", {});
  assert.equal(r.status, 200);
  const j = await r.json() as { result: { tools: unknown[] } };
  assert.equal(j.result.tools.length, CALCULATORS.length + 6);
});

test("worker: cached tools/list is identical to the SDK's and echoes each caller's id", async () => {
  const a = await (await rpc("tools/list", {}, 7)).json() as { id: number; result: unknown };
  const b = await (await rpc("tools/list", {}, "abc" as unknown as number)).json() as { id: unknown; result: unknown };
  assert.equal(a.id, 7);
  assert.equal(b.id, "abc");
  assert.deepEqual(b.result, a.result);
  // A client that does not accept JSON still gets the SDK's own answer, not the cache.
  const r = await handle(new Request(`${BASE}/mcp`, { method: "POST", headers: { "content-type": "application/json", accept: "text/html" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) }));
  assert.notEqual(r.status, 200);
});

test("worker: tools/call returns the capped phenytoin dose", async () => {
  const r = await rpc("tools/call", { name: "calc_status_epilepticus", arguments: { weightKg: 120, ageYears: 40 } });
  const j = await r.json() as { result: { structuredContent: { outputs: { phenytoin: { value: number; capped: boolean } } } } };
  assert.equal(j.result.structuredContent.outputs.phenytoin.value, 2000);
  assert.equal(j.result.structuredContent.outputs.phenytoin.capped, true);
});

test("worker: invalid tool input is a tool error, not a 500", async () => {
  const r = await rpc("tools/call", { name: "calc_alteplase_stroke", arguments: { weightKg: 5 } });
  assert.equal(r.status, 200);
  const j = await r.json() as { result: { isError: boolean } };
  assert.equal(j.result.isError, true);
});

test("worker: GET /mcp is 405, bad JSON is 400, oversized body is 413", async () => {
  assert.equal((await handle(new Request(`${BASE}/mcp`))).status, 405);
  assert.equal((await handle(new Request(`${BASE}/mcp`, { method: "POST", headers: HDR, body: "{not json" }))).status, 400);
  const big = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: { pad: "x".repeat(MAX_BODY_BYTES) } });
  assert.equal((await handle(new Request(`${BASE}/mcp`, { method: "POST", headers: HDR, body: big }))).status, 413);
});

test("worker: errors never echo the request back", async () => {
  const r = await handle(new Request(`${BASE}/mcp`, { method: "POST", headers: HDR, body: "{\"secret\":\"PATIENT-NAME\"" }));
  assert.ok(!(await r.text()).includes("PATIENT-NAME"));
});

test("worker: public pages render with a strict CSP and the connector URL", async () => {
  for (const path of ["/", "/docs", "/privacy"]) {
    const r = await handle(new Request(`${BASE}${path}`));
    assert.equal(r.status, 200, path);
    assert.match(r.headers.get("content-security-policy") ?? "", /default-src 'none'/);
    const body = await r.text();
    assert.ok(!/<script/i.test(body), `${path} has a script`);
  }
  assert.match(await (await handle(new Request(`${BASE}/docs`))).text(), /https:\/\/example\.test\/mcp/);
  assert.match(await (await handle(new Request(`${BASE}/privacy`))).text(), /no logging of tool inputs/);
  assert.equal((await handle(new Request(`${BASE}/nope`))).status, 404);
});

test("worker: CPU budget, warm requests stay far under the 10 ms Workers Free limit", async () => {
  await rpc("tools/list", {}); // warm up
  const N = 200;
  const calls: Array<[string, unknown]> = [
    ["tools/list", {}],
    ["tools/call", { name: "calc_abg", arguments: { ph: 7.25, pco2: 40, hco3: 17, sodium: 140, chloride: 100, albumin: 4 } }],
    ["tools/call", { name: "calc_status_epilepticus", arguments: { weightKg: 70, ageYears: 30 } }],
  ];
  for (const [method, params] of calls) {
    const t0 = process.cpuUsage();
    for (let i = 0; i < N; i++) await (await rpc(method, params)).text();
    const d = process.cpuUsage(t0);
    const msPer = (d.user + d.system) / 1000 / N;
    console.log(`# cpu per ${method}${method === "tools/call" ? " " + (params as { name: string }).name : ""}: ${msPer.toFixed(3)} ms`);
    assert.ok(msPer < 5, `${method} used ${msPer.toFixed(2)} ms CPU per request`);
  }
});
