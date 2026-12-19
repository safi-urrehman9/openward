# REST API and OpenAPI

Base `https://YOUR-HOST/api/v1`. Spec: `/openapi.json` (OpenAPI 3.1). CORS open (`*`). Read-only; nothing stored or logged.

| Method | Path | Does |
|---|---|---|
| GET | `/calculators` | all calculators with exact input fields, limits, sources |
| GET | `/calculators/{id}` | one calculator |
| GET | `/calculators/{id}/run?field=value&…` | same computation from a URL, for assistants that can only browse the web. Decimal numbers only, each field once, `umol/L` accepted for µmol/L; add `format=text` for a plain-text answer with sources and disclaimer |
| POST | `/calculators/{id}/run` | body = input values (or `{"inputs":{...}}`); returns outputs, warnings, interpretation, citations |
| GET | `/sources/{id}` | full citation |
| GET | `/drugs?q=` , `/drugs/{id}` | unreviewed antibacterial pages, held doses shown per source |
| GET | `/antibiotic-guide?q=` | India NTG 2025 empirical regimens |

Errors are JSON `{"error":{"code","message","field?"}}`: 400 bad JSON, 413 body over 16 KB, 404 unknown id, 422 invalid input (names the field), 405 wrong method.

```bash
curl -s https://YOUR-HOST/api/v1/calculators/cockcroft-gault/run \
  -H 'content-type: application/json' -d '{"age":70,"weightKg":60,"sex":"female","creatinine":1.2,"creatinineUnit":"mg/dL"}'
```
Get exact field names from `GET /calculators/{id}`; unknown fields are rejected, not guessed.

Cost guard: Workers Free caps at 100,000 requests a day, then returns Cloudflare error 1027 rather than billing. The MCP and REST doors share that cap.
