# OpenWard

**Live app:** https://openward.clinicalcalc.workers.dev · Free, open source, community-built. Led by [@safi-urrehman9](https://github.com/safi-urrehman9).

> ⚠️ **Unreviewed and educational only.** OpenWard is not a medical device and must not be used for diagnosis or treatment decisions. No content has been signed off by a clinician yet. Always check doses against the current product label and your local protocol.


OpenWard: open, cited and tested clinical calculators, served to people through an offline web app and to AI assistants (Claude, ChatGPT, Gemini) through an MCP server.

> Educational and decision-support use only. Not a medical device, not for diagnosis. Every result carries its sources, data version and a disclaimer. Clinician review status is "unreviewed" for every calculator until a named clinician signs off.

## Status (code 0.9.0, connector 0.5.0, data `2026.12.17-1`)

- 57 calculators, each with sources, a review block and cited test vectors; formula sweep against an independent reference: 14 of 14 exact (verification/README.md).
- Antibiotic guide: 184 NCDC NTG 2025 rows, read against print.
- Drug pages: 34 antibacterials from content/drugs, built by `scripts/build-content.mjs`. Doses that independent sources disagree on, or that one source gives, are held and shown per source.
- ECG simulator (9 rhythms, 16 strips), 9 neurology cases, Study (spaced review, streak, bookmarks, backup), daily drug quiz.
- Connector: 63 read-only MCP tools (calculators, list, antibiotic guide, drug pages, ECG, cases, sources).
- `npm test`: builds content, core, app, then 1,292 tests. Everything is unreviewed until a named clinician signs off.

## Layout

```
src/core/types.ts        Citation, SourcedConstant, Result, CalculatorSpec
src/core/citations.ts    The citation registry (one record per source, with URL, DOI/PMID, access date)
src/core/constants.ts    Every clinical number, as a SourcedConstant {value, unit, citation, locator}; DATA_VERSION
src/core/validate.ts     Strict input validation, rounding, result assembly
src/calculators/*.ts     One pure function per calculator, no I/O, no hidden numbers
src/index.ts             CALCULATORS registry, calculate(id, input)
src/mcp/server.ts        MCP tools generated from the same specs (one schema source)
src/mcp/stdio.ts         Local transport (Claude Desktop, CLIs)
src/mcp/http.ts          Node HTTP server at POST /mcp (local testing)
src/mcp/web.ts           Web-standard handler: /mcp, /docs, /privacy, /healthz
src/worker.ts            Cloudflare Workers entry (wrangler.jsonc)
src/site/pages.ts        Documentation and privacy pages served by the connector
test/vectors.ts          Cited test vectors (source id + "worked" or "hand" method)
test/*.test.ts           Vector runner, safety/audit/property tests, MCP tests
docs/                    Data model, review workflow, adding a calculator
```

## Hosting

Web app: Cloudflare Worker with static assets, free plan, at https://openward.clinicalcalc.workers.dev (docs/app-hosting.md). Connector: Cloudflare Worker `clinicalcalc-mcp` (docs/connector-launch.md). Use it from Claude, ChatGPT, Gemini or Grok: docs/connectors/.

## Run

```
npm install
npm test                 # build + all tests
npm run mcp:stdio        # local MCP server
npx wrangler dev --local # run the Worker locally in the Workers runtime
PORT=8787 npm run mcp:http   # remote MCP at http://localhost:8787/mcp
```

## Principles

1. **No unsourced numbers.** A clinical threshold, dose, cap or coefficient lives in `constants.ts` with a citation id and the exact place in the source. Engineering tolerances (e.g. how far pH may differ from Henderson-Hasselbalch before we warn) are named as such in code, not dressed up as clinical facts.
2. **Tests come from sources, not from the code.** Expected values are either stated in the source ("worked") or computed by hand from the published equation in a separate session ("hand"). Each test names its source.
3. **Caps are explicit and visible.** Any dose that hits a maximum returns `capped: true` plus a warning.
4. **Strict input.** Unknown fields, strings for numbers, NaN, out-of-range values and implausible unit mix-ups are rejected, never guessed.
5. **Deterministic, stateless, no patient data stored.** The MCP server holds no state and logs nothing about inputs.
6. **Versioned.** Every result carries calculator version and `DATA_VERSION`; a change to any constant bumps it and is listed in CHANGELOG.md.

## Contributing

Contributions from developers, students and clinicians are welcome, especially clinician reviews. Read [CONTRIBUTING.md](CONTRIBUTING.md) first: the clean-room rule and the two-source dose rule are hard requirements.

## Licence

- Code: [MIT](LICENSE).
- Original content written for OpenWard (drug pages in `content/`, evidence notes in `verification/evidence/`, docs): [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Quoted or transcribed third-party material (drug labels, NCDC/ICMR guideline tables, cited papers) remains the property of its owners and is reproduced for verification and citation only.
