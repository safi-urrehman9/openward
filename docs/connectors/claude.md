# Claude

Source: Claude connector docs (claude.com/docs/connectors), read 2026-12-17.

**Use it today (any plan):** Settings → Connectors → Add custom connector → name `OpenWard`, URL `https://YOUR-HOST/mcp`, no sign-in. Free plan allows one custom connector. Enable it in a chat from the tools menu.

**Claude Desktop / Code:** `claude mcp add --transport http openward https://YOUR-HOST/mcp`.

**Directory listing:** see [submission-claude.md](submission-claude.md). Any paid Claude plan can submit at claude.ai/directory/manage. Unauthenticated public-data servers are allowed; every tool needs a `title` and a read-only hint (done: all 63 tools). A listing starts as a Community connector after an automated scan.

**Test prompts:** [test-prompts.md](test-prompts.md).
