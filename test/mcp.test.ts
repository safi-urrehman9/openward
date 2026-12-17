import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { buildServer } from "../src/mcp/server.js";
import { CALCULATORS } from "../src/index.js";

async function connect() {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const server = buildServer();
  const client = new Client({ name: "test", version: "0.0.0" });
  await Promise.all([server.connect(a), client.connect(b)]);
  return { client, server };
}

test("MCP: one tool per calculator plus list_calculators, get_source, antibiotic_guide, ecg_strip and neuro_case", async () => {
  const { client, server } = await connect();
  const { tools } = await client.listTools();
  assert.equal(tools.length, CALCULATORS.length + 6);
  for (const t of tools) {
    assert.ok(t.title || t.annotations?.title, `${t.name} has no title`);
    assert.equal(t.annotations?.readOnlyHint, true, `${t.name} readOnlyHint`);
    assert.equal(t.annotations?.destructiveHint, false, `${t.name} destructiveHint`);
    assert.equal(t.annotations?.openWorldHint, false, `${t.name} openWorldHint`);
    assert.match(t.name, /^[a-z0-9_]+$/);
  }
  await client.close(); await server.close();
});

test("MCP: calling a calculator returns text with sources and structured content", async () => {
  const { client, server } = await connect();
  const r = await client.callTool({ name: "calc_status_epilepticus", arguments: { weightKg: 120, ageYears: 40 } });
  assert.notEqual(r.isError, true);
  const text = (r.content as Array<{ type: string; text: string }>)[0].text;
  assert.match(text, /2000/);
  assert.match(text, /Sources/i);
  const sc = r.structuredContent as { outputs: Record<string, { value: number; capped?: boolean }> };
  assert.equal(sc.outputs.phenytoin.value, 2000);
  assert.equal(sc.outputs.phenytoin.capped, true);
  await client.close(); await server.close();
});

test("MCP: invalid input comes back as a tool error, not a crash", async () => {
  const { client, server } = await connect();
  const r = await client.callTool({ name: "calc_alteplase_stroke", arguments: { weightKg: 5 } });
  assert.equal(r.isError, true);
  await client.close(); await server.close();
});

test("MCP: get_source returns the citation record", async () => {
  const { client, server } = await connect();
  const r = await client.callTool({ name: "get_source", arguments: { id: "ckd-epi-2021" } });
  assert.notEqual(r.isError, true);
  assert.match((r.content as Array<{ text: string }>)[0].text, /kidney\.org|CKD-EPI/i);
  await client.close(); await server.close();
});

test("MCP: antibiotic_guide lists syndromes and returns printed regimens with the source, page and check note", async () => {
  const { client, server } = await connect();
  const list = await client.callTool({ name: "antibiotic_guide", arguments: {} });
  assert.match((list.content as Array<{ text: string }>)[0].text, /cystitis/);
  const r = await client.callTool({ name: "antibiotic_guide", arguments: { query: "cystitis" } });
  const text = (r.content as Array<{ text: string }>)[0].text;
  assert.match(text, /Nitrofurantoin 100 mg q12h for 5 days/);
  assert.match(text, /National Treatment Guidelines/);
  assert.match(text, /read against the printed guideline/);
  assert.match(text, /Printed page 39/);
  assert.match(text, /November 2025/);
  const none = await client.callTool({ name: "antibiotic_guide", arguments: { query: "zzzz" } });
  assert.match((none.content as Array<{ text: string }>)[0].text, /No syndrome/);
  await client.close(); await server.close();
});

test("MCP: ecg_strip lists cases, describes a case, hides the answer in quiz mode and refuses impossible settings", async () => {
  const { client, server } = await connect();
  const txt = (r: unknown) => ((r as { content: unknown }).content as Array<{ type: string; text: string }>)[0].text;
  const list = await client.callTool({ name: "ecg_strip", arguments: {} });
  assert.match(txt(list), /mobitz-1/);
  const c = await client.callTool({ name: "ecg_strip", arguments: { case: "flutter-2to1" } });
  assert.notEqual(c.isError, true);
  assert.match(txt(c), /Atrial flutter/);
  assert.match(txt(c), /Sources/);
  const sc = c.structuredContent as { rhythm?: string; measured: { ventricularRate: number } };
  assert.equal(sc.rhythm, "flutter");
  const q = await client.callTool({ name: "ecg_strip", arguments: { case: "flutter-2to1", quiz: true } });
  assert.doesNotMatch(txt(q), /Atrial flutter/);
  assert.equal((q.structuredContent as { rhythm?: string }).rhythm, undefined);
  const custom = await client.callTool({ name: "ecg_strip", arguments: { rhythm: "sinus", rate: 45, prMs: 240 } });
  assert.match(txt(custom), /Sinus bradycardia/);
  assert.match(txt(custom), /First-degree AV block/);
  const bad = await client.callTool({ name: "ecg_strip", arguments: { rhythm: "vt", rate: 170, qrsMs: 90 } });
  assert.equal(bad.isError, true);
  assert.match(txt(bad), /Could not make that strip/);
  await client.close(); await server.close();
});

test("MCP: neuro_case lists cases, gives answers with quoted evidence, and hides them in quiz mode", async () => {
  const { client, server } = await connect();
  const txt = (r: unknown) => ((r as { content: unknown }).content as Array<{ type: string; text: string }>)[0].text;
  const list = await client.callTool({ name: "neuro_case", arguments: {} });
  assert.match(txt(list), /stroke-tnk/);
  const full = await client.callTool({ name: "neuro_case", arguments: { case: "stroke-tnk" } });
  assert.notEqual(full.isError, true);
  assert.match(txt(full), /Answer: 11/);
  assert.match(txt(full), /Answer: 22\.5 mg/);
  assert.match(txt(full), /fictional/);
  const sc = full.structuredContent as { steps: Array<{ answer?: unknown; evidence?: unknown }>; sources: string[] };
  assert.ok(sc.steps.every((s) => s.answer !== undefined));
  assert.ok(sc.sources.length >= 2);
  const quiz = await client.callTool({ name: "neuro_case", arguments: { case: "stroke-tnk", quiz: true } });
  assert.doesNotMatch(txt(quiz), /Answer:/);
  assert.doesNotMatch(txt(quiz), /Teaching points/);
  assert.ok((quiz.structuredContent as { steps: Array<{ answer?: unknown }> }).steps.every((s) => s.answer === undefined));
  await client.close(); await server.close();
});
