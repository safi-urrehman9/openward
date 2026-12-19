# Launching the connector in Claude

Status (2026-12-13): built and tested here; **not deployed**. Deploying needs your Cloudflare account and a sign-in from your computer.

## What is ready
- `src/worker.ts`: Cloudflare Workers entry. `wrangler.jsonc`: config (Workers logs off, no bindings).
- Ran in the real Workers runtime locally (`wrangler dev --local`): initialize, tools/list (11 tools, all with title + read-only hints), tools/call, the three public pages, and a 405 on GET /mcp all behaved as expected.
- Bundle: 1.48 MB (Free plan limit 64 MiB). CPU per request measured in Node: tools/list 3-4 ms, a calculation 1.1-1.5 ms (Free plan limit 10 ms CPU per request). Re-check on Cloudflare after deploy.
- Pages served by the same Worker: `/` about, `/docs` documentation, `/privacy` privacy policy, `/healthz`.
- `assets/brand/icon-512.png`: draft Wardo icon (512 × 512, upscaled; replace with a 2x Canva export).

## Rate limiting: decided against for now
- On the Workers Free plan, going over 100,000 requests a day returns Cloudflare error 1027; it does not move you to a paid tier.
- Claude calls remote connectors from Anthropic's servers, so a per-IP limit would throttle all Claude users together. Cloudflare's own docs also advise against IP keys.
- So the free cap is the cost guard. Revisit with a Durable Object limiter only if one client abuses it.

## Deploy (your steps, about 10 minutes)
1. Create a free Cloudflare account (cloudflare.com), if you don't have one.
2. In the project folder: `npm install`, then `npm test` (expect all tests to pass).
3. `npx wrangler login` (opens a browser to approve).
4. `npx wrangler deploy`. Wrangler prints the URL, like `https://clinicalcalc-mcp.<your-subdomain>.workers.dev`.
5. Open `<url>/docs` and `<url>/privacy` to check they load.
6. In Claude, add a custom connector with `<url>/mcp`. No sign-in. On the Free plan this uses your one custom connector slot.
7. In a chat, call every tool at least once (the test prompts below cover all 11).

## Test prompts (one per tool)
1. "CURB-65: 72-year-old, confused, blood urea 48 mg/dL, RR 32, BP 85/50."
2. "Alteplase stroke dose for 120 kg."
3. "Tenecteplase stroke dose for 82 kg."
4. "Cockcroft-Gault: 70-year-old woman, 60 kg, creatinine 1.2 mg/dL."
5. "eGFR CKD-EPI 2021: 50-year-old man, creatinine 1.5 mg/dL."
6. "QTc for QT 400 ms at heart rate 75."
7. "Interpret ABG: pH 7.25, pCO2 40, HCO3 17, Na 140, Cl 100, albumin 4."
8. "Status epilepticus doses for a 120 kg 70-year-old."
9. "Snake bite ASV for a neurotoxic bite in a 20 kg child."
10. "List the calculators you have."
11. "Show the source for ckd-epi-2021."

## Directory submission (needs a paid Claude plan)
Portal: claude.ai/directory/manage, Submit new, MCP connector. Drafts for each step:

**Listing**
- Name (≤ 100): your choice. Placeholder: Open Clinical Calculators.
- One-liner (≤ 200): "Free clinical scores and dose calculators with a cited source for every number and published maximum doses applied."
- Description (≤ 2,000):
  "Open Clinical Calculators gives Claude deterministic, tested tools for common clinical scores and doses, so numbers come from published formulas rather than estimation. Each result includes the computed values, any warnings (for example when a dose reaches its published maximum), an interpretation, and the sources used with links. Calculators: CURB-65; alteplase and tenecteplase stroke doses; Cockcroft-Gault creatinine clearance; eGFR CKD-EPI 2021 with KDIGO stage; QTc by Bazett, Fridericia and Framingham; stepwise ABG interpretation with anion gap and delta ratio; status epilepticus drug doses (AES 2016); snake bite anti-snake venom protocol (Government of India 2017). Indian and SI units are supported. The tools are read-only, need no account and store nothing. Every calculator has public test cases derived from its sources. For education and decision support only; not a medical device and not for diagnosis."
- Categories: Health / Medical, Education (pick the closest the portal offers).
- Documentation URL: `<url>/docs`. Privacy policy URL: `<url>/privacy`.
- Support contact: **yours to give** (an email you'll monitor). Also set `SUPPORT_CONTACT` in `src/site/pages.ts` before deploying.
- Icon: `assets/brand/icon-512.png` (draft artwork).

**Use cases**: students checking worked answers; teachers preparing cases; clinicians double-checking a score or dose against the source. Needs nothing before connecting. Reads data only.

**Authentication**: none required (public reference data).

**Data handling**: API is our own. Personal health data: the connector receives de-identified clinical values for a single calculation and stores none of it; no names or identifiers are requested. No sponsored content.

**Test & launch**: "No account or credentials are needed. Add `<url>/mcp` as a custom connector and use the 11 test prompts in the documentation; each maps to one tool." Confirm you ran every tool.

**Compliance**: seven acknowledgments, yours to read and accept.

## Review risks checked against Claude's published criteria
- Tool descriptions and server instructions describe what the tools do and don't direct Claude's behaviour (instructions were rewritten to be descriptive for this reason).
- Every tool has a title and read-only hint; names are under 64 characters.
- Errors are specific (field and reason), never a bare "Bad Request".
- No money movement, no media generation, no conversation data collected.
- "The MCP server domain should match your service": a workers.dev URL works for testing; a custom domain matching the product name is better for the listing.
