# ChatGPT

Sources checked 2026-12-19: OpenAI custom-GPT retirement FAQ (help.openai.com, read); third-party guides for plan access (marked ⚠, and they disagree on Plus). OpenAI's connector help page would not load.

## Free plan
Free cannot add a custom MCP link ⚠. Two routes:
1. **Link mode (live after PR 6 deploys; unverified in a real chat).** Paste this into ChatGPT with web search on:
   > Open https://clinicalcalc-mcp.clinicalcalc.workers.dev/llms.txt and follow it. Use that site's calculators for any score or dose, show the sources and warnings it returns, and never make up a number.
   ChatGPT then opens `GET /api/v1/calculators/{id}/run?field=value&format=text`. **Known risk:** OpenAI's link-safety check (openai.com/index/ai-agent-link-safety, read 2026-12-19) only fetches a URL automatically if an independent web index has seen it before. A calculator link with new values won't have been seen, so ChatGPT may ask the user to confirm each link, or may refuse and look elsewhere. Test after deploy and report which happens.
2. **ChatGPT plugin directory** (one click once approved; Free availability not confirmed ⚠): [submission-chatgpt.md](submission-chatgpt.md). Needs OpenAI individual verification, a terms page, support URL, tests and a video; approval not guaranteed.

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
