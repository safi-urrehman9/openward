# ChatGPT

Sources: OpenAI Apps SDK submission page and API MCP guide (read 2026-12-17); Developer Mode steps from a third-party guide (marked ⚠).

## A. Personal connector (MCP, Developer Mode) ⚠
Plus, Pro, Business, Enterprise, Education on the web app. Business/Enterprise: a workspace owner enables it first.
1. Settings → Connectors → Advanced → Developer Mode on (OpenAI has moved this toggle in 2026; also look under Settings → Security).
2. Connectors → Create → name `OpenWard`, URL `https://YOUR-HOST/mcp`, authentication **No authentication**.
3. New chat → + menu → Developer Mode → tick OpenWard.
All tools are annotated read-only, so ChatGPT should not ask for write confirmation.

## B. Custom GPT with an Action (works with OpenAPI, no MCP)
1. Create a GPT → Configure → Actions → Import from URL → `https://YOUR-HOST/openapi.json`.
2. Authentication: None. Privacy policy URL: `https://YOUR-HOST/privacy` (needed to publish the GPT).
3. Suggested instruction: "For any score or dose, call listCalculators, then runCalculator. Quote the sources and warnings returned. Never invent a number. If a dose is HELD, show every source's value and choose none."
Limits respected by the spec: operation text ≤300 chars, parameter text ≤700, responses <100,000 chars, 7 operations. Calls come from OpenAI's published IP ranges; a 429 makes ChatGPT back off.

## C. OpenAI API (Responses)
```json
{ "type": "mcp", "server_label": "openward", "server_url": "https://YOUR-HOST/mcp",
  "allowed_tools": ["calc_curb65", "calc_cockcroft_gault"], "require_approval": "never" }
```
Streamable HTTP is supported. Use `allowed_tools`: 63 tools cost context.

## D. ChatGPT app directory
See [submission-chatgpt.md](submission-chatgpt.md). It needs a verified OpenAI organisation, so it is Safi's call.

Domain verification: set the Worker variable `OPENAI_APPS_CHALLENGE` to the token OpenAI shows; `/.well-known/openai-apps-challenge` then serves it (`npx wrangler secret put OPENAI_APPS_CHALLENGE`, or `vars` in wrangler.jsonc).
