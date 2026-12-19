# ChatGPT

Sources checked 2026-12-19: OpenAI custom-GPT retirement FAQ (help.openai.com, read); third-party guides for plan access (marked ⚠, and they disagree on Plus). OpenAI's connector help page would not load.

## Free plan
Free cannot add a custom MCP link ⚠. Two routes:
1. **Link mode (works now, unverified in a real chat).** Paste this into ChatGPT with web browsing on:
   > Open https://YOUR-HOST/llms.txt and follow it. Use that site's calculators for any score or dose, show the sources and warnings it returns, and never make up a number.
   ChatGPT then calls `GET /api/v1/calculators/{id}/run?field=value` by opening URLs. It depends on ChatGPT's browsing allowing those fetches; test and report.
2. **ChatGPT app directory** (one click for everyone, including Free ⚠): [submission-chatgpt.md](submission-chatgpt.md). Needs OpenAI individual verification, a terms page, support URL, tests and a video; approval not guaranteed.

## Paid plans ⚠
Business, Enterprise, Edu: custom MCP apps supported. Plus and Pro: guides disagree (one says Plus has no custom servers, one says Plus/Pro via Developer Mode). If the option exists: Settings → Connectors (or Plugins) → create → URL `https://YOUR-HOST/mcp`, authentication none. Tools are all read-only.

## Custom GPT Actions: retired
OpenAI is retiring custom GPTs (11 Dec 2026 for affected Enterprise workspaces; Actions do not migrate to plugins). `/openapi.json` stays for other tools and for API function-calling, but is no longer a ChatGPT route.

## OpenAI API (Responses)
```json
{ "type": "mcp", "server_label": "openward", "server_url": "https://YOUR-HOST/mcp",
  "allowed_tools": ["calc_curb65", "calc_cockcroft_gault"], "require_approval": "never" }
```
Streamable HTTP supported. Use `allowed_tools`: 63 tools cost context. Billed per API token use, not free.

Domain verification for the directory: set the Worker variable `OPENAI_APPS_CHALLENGE`; `/.well-known/openai-apps-challenge` serves it.
