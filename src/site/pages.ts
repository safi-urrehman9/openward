/**
 * Public pages served by the connector itself, so one deploy gives Claude's directory
 * the documentation and privacy URLs it asks for. Plain HTML, no scripts, no cookies, no trackers.
 * PRODUCT_NAME is the owner's choice (Wardo, 2026-12-15). Support is the public GitHub issues page (owner, 2026-12-19: no support email).
 */
import { CALCULATORS, CITATIONS, DATA_VERSION, DISCLAIMER } from "../index.js";
import { SERVER_VERSION } from "../mcp/server.js";

export const PRODUCT_NAME = "Wardo";
export const SUPPORT_CONTACT = "https://github.com/safi-urrehman9/openward/issues";
const supportLink = () => `<a href="${esc(SUPPORT_CONTACT)}">the public issues page on GitHub</a> (do not include patient details; issues are public)`;
export const LAST_UPDATED = "2026-12-13";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function page(title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${esc(PRODUCT_NAME)}</title>
<style>body{font:16px/1.55 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#1b1b1b;background:#fff}
@media (prefers-color-scheme:dark){body{color:#eee;background:#121212}a{color:#8ab4ff}}
h1{font-size:1.6rem}h2{font-size:1.2rem;margin-top:2rem}code{background:rgba(127,127,127,.15);padding:0 .25rem;border-radius:4px}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid rgba(127,127,127,.3);padding:.4rem;text-align:left;vertical-align:top}
.note{border-left:4px solid #c77700;padding:.5rem 1rem;background:rgba(199,119,0,.08)}nav a{margin-right:1rem}</style></head>
<body><nav><a href="/">About</a><a href="/docs">Connector docs</a><a href="/privacy">Privacy</a></nav>${body}
<p class="note">${esc(DISCLAIMER)}</p><p><small>Server ${SERVER_VERSION} · data ${DATA_VERSION}</small></p></body></html>`;
}

export function homePage(origin: string): string {
  return page("About", `<h1>${esc(PRODUCT_NAME)}</h1>
<p>Free, open clinical calculators with a public test suite and a source cited for every number. Use them from your AI assistant through the connector below.</p>
<p>Connector URL: <code>${esc(origin)}/mcp</code></p>
<p>See <a href="/docs">how to add it to Claude</a> and the <a href="/privacy">privacy policy</a>.</p>`);
}

export function docsPage(origin: string): string {
  const rows = CALCULATORS.map((c) => `<tr><td><code>calc_${c.id.replace(/-/g, "_")}</code></td><td>${esc(c.name)}<br><small>${esc(c.summary)}</small></td><td>${c.citations.map((id) => `<a href="${esc(CITATIONS[id].url)}">${esc(id)}</a>`).join("<br>")}</td></tr>`).join("");
  return page("Connector docs", `<h1>Connector docs</h1>
<h2>Add it to Claude</h2>
<ol><li>In Claude, open the connector settings and choose to add a custom connector.</li>
<li>Paste <code>${esc(origin)}/mcp</code> as the URL. No sign-in is needed.</li>
<li>In a chat, enable the connector and ask, for example: "Loading dose of levetiracetam for a 90 kg adult in status epilepticus?"</li></ol>
<p>The connector is read-only. It changes nothing, stores nothing and needs no account.</p>
<h2>Other AI assistants</h2>
<ul><li><b>ChatGPT</b>: the free plan cannot add custom connectors. With web search on, ask ChatGPT to open <code>${esc(origin)}/llms.txt</code> and use the calculators there; ChatGPT may ask you to confirm before it opens a calculator link. Plans that can add custom apps can use <code>${esc(origin)}/mcp</code> with no authentication.</li>
<li><b>Gemini CLI</b>: <code>gemini mcp add --transport http openward ${esc(origin)}/mcp</code>. The Gemini app can add custom connectors in some regions; if it needs sign-in, use the REST API.</li>
<li><b>Grok</b>: add a custom connector at grok.com/connectors with the same URL, or pass it as an <code>mcp</code> tool in the xAI API.</li>
<li><b>Anything else</b>: REST API at <code>${esc(origin)}/api/v1</code>, described by <a href="/openapi.json">OpenAPI 3.1</a>. Machine-readable index: <a href="/llms.txt">llms.txt</a>.</li></ul>
<h2>Tools</h2>
<table><tr><th>Tool</th><th>What it does</th><th>Sources</th></tr>${rows}
<tr><td><code>list_calculators</code></td><td>Lists every calculator with its inputs, version and sources</td><td></td></tr>
<tr><td><code>get_source</code></td><td>Returns the full citation record for a source id</td><td></td></tr></table>
<h2>What every answer contains</h2>
<p>The numbers, any warnings (for example when a dose hit its maximum), the interpretation, the sources with links, the calculator and data versions, and a disclaimer. Invalid or implausible inputs are refused with the reason, never guessed.</p>
<h2>Example</h2>
<p>Input to <code>calc_tenecteplase_stroke</code>: <code>{"weightKg": 82}</code>. Output: 22.5 mg (4.5 mL at 5 mg/mL) from the label's weight-band table, as a single bolus over 5 seconds, with a warning that the stroke dose differs from the heart attack dose.</p>
<h2>Support</h2><p>Questions or a wrong number? Use ${supportLink()}. Reports of a discrepancy get a public test that reproduces it and a written answer citing the source.</p>`);
}

export function privacyPage(): string {
  return page("Privacy policy", `<h1>Privacy policy</h1><p>Last updated ${LAST_UPDATED}.</p>
<h2>Short version</h2><p>The connector stores nothing about you or your patients. It computes an answer from the values sent in a request, returns it, and forgets it.</p>
<h2>What the connector receives</h2><p>Only the inputs a calculator needs, such as weight, age, creatinine or blood pressure, sent by your AI assistant when it calls a tool. It does not ask for names, dates of birth, hospital numbers or any other identifying details, and you should not include them.</p>
<h2>How the inputs are used</h2><p>Only to compute the answer to that request. They are not used for analytics, training, advertising or anything else.</p>
<h2>What we keep, and for how long</h2><p>Nothing. The service has no database, no accounts, no cookies, no analytics and no logging of tool inputs or outputs. Each request is handled in memory and discarded when the answer is sent, so the retention period is zero.</p>
<h2>Sharing with third parties</h2><p>We do not sell, share or send your inputs to anyone. The connector runs on Cloudflare Workers, and Cloudflare handles network traffic for the service under its own privacy policy, which may include its own short-lived network logs. Your AI assistant's provider (for example Anthropic for Claude) sends the tool calls and handles your conversation under its own policy.</p>
<h2>Health information</h2><p>The service is designed so that it never holds personal health information: inputs are not linked to any person and are not stored.</p>
<h2>Children</h2><p>The service is meant for medical students, teachers and clinicians, not for children.</p>
<h2>Changes and contact</h2><p>Changes to this policy are dated above. Contact: ${supportLink()}.</p>`);
}
