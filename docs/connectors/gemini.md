# Gemini

Sources: Gemini CLI docs (geminicli.com/docs/tools/mcp-server, read 2026-12-17); Gemini app steps from a third-party guide (⚠, last verified by it 2026-11-26).

## Gemini CLI (works)
```
gemini mcp add --transport http openward https://YOUR-HOST/mcp
```
or in `~/.gemini/settings.json`: `{ "mcpServers": { "openward": { "httpUrl": "https://YOUR-HOST/mcp" } } }`. Use `httpUrl` for Streamable HTTP; `url` means SSE. The CLI notes that Antigravity CLI replaced it for unpaid-tier users from 2026-06-18, so check which one you have.

## Gemini app ⚠ (not tested by us)
gemini.google.com on the web → Customize → Connectors → + Custom (or Settings → Connected apps → Custom apps), paste `https://YOUR-HOST/mcp`. Reported limits: 18+, US, personal Google account, History on, English. **Unknown:** whether a server with no authentication at all is accepted; the guide only describes dynamic client registration or a manual OAuth client. If the app insists on OAuth, use the REST route instead.

## Gemini Enterprise
Admin adds an MCP server (pre-GA); needs Streamable HTTP on public HTTPS, auth none or OAuth. OpenWard fits the "none" case.

## Gemini API
We found no confirmed first-party remote-MCP tool in the Gemini API docs we could read. Two working routes: (1) use the MCP client in Google's SDK against `/mcp` and pass the tools as function declarations; (2) declare functions for `listCalculators` / `runCalculator` from `/openapi.json` and call `/api/v1` yourself. See [rest-api.md](rest-api.md).
