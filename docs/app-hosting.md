# Hosting the OpenWard web app (free)

The offline web app (app/build) is a folder of static files. It is served by a **Cloudflare Worker with static assets, free plan**, in the owner's Cloudflare account, at **https://openward.clinicalcalc.workers.dev** (the owner chose this address on 2026-12-15). No domain is bought; a custom domain can be added later if the owner ever wants one.

Why not Cloudflare Pages: on 2026-12-15, `wrangler pages project create` (wrangler 4.173.1) created a Worker instead of a Pages project, and deployed the connector code to it. The website now goes up as that same `openward` Worker, serving only the static files, which replaces the stray copy.

The MCP connector stays on its own Worker (`clinicalcalc-mcp`) at `https://clinicalcalc-mcp.clinicalcalc.workers.dev/mcp`, so connectors people have already added keep working.

## Every release

```
npm ci
npm test
npm run app:deploy           # builds app/build and deploys it as the "openward" Worker (wrangler.app.jsonc)
npx wrangler deploy          # the connector, only when src/ changed (wrangler.jsonc)
```

## Live checks

- `/` returns 200 with `<title>OpenWard</title>` and opens the landing world (3D on a capable device, flat panels otherwise); `#/` is the tools list; `#/about` shows the connector address and the educational disclaimer.
- `/manifest.webmanifest` name "OpenWard"; `/sw.js` served with `Cache-Control: no-cache`.
- Response headers carry the Content-Security-Policy from `app/static/_headers` (Workers static assets apply `_headers` to asset responses and don't serve the file itself).
- `/healthz` is no longer served by the `openward` Worker (it is a website now); the connector's `/healthz` is on `clinicalcalc-mcp`.
- After one visit, the app opens with the network off (service worker cache).

## Screens

The app is laid out for phones, tablets, laptops and desktops, in portrait and landscape, with touch, mouse or keyboard. Check at least a phone in portrait and landscape, a tablet, and a laptop window resized from narrow to wide.

## Cost

Cloudflare Workers free plan; static asset requests are free. Check Cloudflare's current Workers limits before a big change; this app is about 60 files.
