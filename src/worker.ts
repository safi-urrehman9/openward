/**
 * Cloudflare Workers entry. The runtime only accepts handler objects as exports from this module,
 * so all logic lives in ./mcp/web.ts and is tested there.
 */
import { handle } from "./mcp/web.js";

export default { fetch: (req: Request, env: { OPENAI_APPS_CHALLENGE?: string }) => handle(req, env) };
