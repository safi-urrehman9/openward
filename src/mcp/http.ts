/**
 * Stateless Streamable HTTP endpoint at POST /mcp. No sessions, no auth, no storage:
 * the server holds no user data, so it can run on any free serverless or container tier.
 */
import { createServer, type IncomingMessage } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { buildServer } from "./server.js";

const PORT = Number(process.env.PORT ?? 8787);
const MAX_BODY = 64 * 1024;

function readJson(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => { size += c.length; if (size > MAX_BODY) { reject(new Error("body too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); } catch (e) { reject(e); } });
    req.on("error", reject);
  });
}

export const httpServer = createServer(async (req, res) => {
  if (req.url === "/healthz") { res.writeHead(200, { "content-type": "text/plain" }).end("ok"); return; }
  if (req.url !== "/mcp") { res.writeHead(404).end(); return; }
  if (req.method !== "POST") {
    res.writeHead(405, { "content-type": "application/json", allow: "POST" })
      .end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed (stateless server)" }, id: null }));
    return;
  }
  try {
    const body = await readJson(req);
    const server = buildServer();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on("close", () => { transport.close(); server.close(); });
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  } catch (e) {
    if (!res.headersSent) res.writeHead(400, { "content-type": "application/json" })
      .end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32700, message: `Bad request: ${(e as Error).message}` }, id: null }));
  }
});

if (import.meta.url === `file://${process.argv[1]}`) {
  httpServer.listen(PORT, () => console.error(`OpenWard MCP listening on http://localhost:${PORT}/mcp`));
}
