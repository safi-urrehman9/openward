# Grok

Sources: xAI remote MCP docs (docs.grok.com/developers/tools/remote-mcp, read 2026-12-17); app steps from a third-party guide (⚠).

## Grok app ⚠
grok.com/connectors → scroll to the bottom → Add a custom connector → name `OpenWard`, URL `https://YOUR-HOST/mcp` → Add MCP. Needs a public HTTPS URL and Streamable HTTP (OpenWard is both). Plan requirements not confirmed; Business/Enterprise need an admin to provision it first.

## xAI API
```json
{ "model": "grok-4.7", "input": "CURB-65 for ...",
  "tools": [{ "type": "mcp", "server_url": "https://YOUR-HOST/mcp", "server_label": "openward",
              "server_description": "Cited clinical calculators", "allowed_tools": ["calc_curb65"] }] }
```
POST to `https://api.x.ai/v1/responses`. `require_approval` is not supported, so nothing to configure there. Always pass `allowed_tools`: without it all 63 tools load into context.
