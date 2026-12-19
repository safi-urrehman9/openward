# Using Wardo from your own AI

One deployed Worker serves three doors, all free, read-only, no sign-in, nothing stored:

| Door | URL path | For |
|---|---|---|
| MCP (Streamable HTTP) | `/mcp` | Claude, ChatGPT, Gemini CLI, Grok, Cursor, any MCP client |
| REST + OpenAPI 3.1 | `/api/v1/…`, `/openapi.json` | ChatGPT custom GPT Actions, function-calling in any model API, scripts |
| Plain text index | `/llms.txt` | Agents that look for a site's machine-readable entry points |

Replace `https://YOUR-HOST` below with the deployed Worker URL (workers.dev now, a custom domain later).

| Platform | Route | Cost to user | Guide |
|---|---|---|---|
| Claude (web, desktop, mobile) | Custom connector → `/mcp` | Free plan: 1 custom connector | [claude.md](claude.md) |
| ChatGPT | Free: link mode (browsing) or directory app. Paid: custom MCP app where offered. GPT Actions retired. | Free: link mode, untested in a real chat | [chatgpt.md](chatgpt.md) |
| Gemini | Gemini CLI `httpUrl`; Gemini app custom connector (US, 18+, personal account); API via REST | Free | [gemini.md](gemini.md) |
| Grok | grok.com/connectors custom connector; xAI API `mcp` tool | Check plan | [grok.md](grok.md) |
| Anything else | REST / OpenAPI | Free | [rest-api.md](rest-api.md) |

Directory submission drafts: [submission-claude.md](submission-claude.md), [submission-chatgpt.md](submission-chatgpt.md).

Platform facts were checked on 2026-12-17 against vendor docs where reachable and third-party guides otherwise (each guide marks which). Vendors move these settings often: re-check a menu name before telling a user it exists.

## Why no OAuth
All data is public and read-only, so every platform's "no authentication" path is used. Both directories accept unauthenticated servers for public data (Claude states this; OpenAI allows `auth.type: "none"`). Adding OAuth would add cost and a user sign-in for no benefit.

## Safety posture shared by every door
Every result carries sources, warnings and the educational disclaimer. Held doses (sources disagree or only one source) are listed per source with no value chosen. Everything is labelled unreviewed until a doctor signs it off.
