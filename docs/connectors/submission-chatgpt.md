# ChatGPT app directory: submission pack

Source: developers.openai.com/apps-sdk/deploy/submission (first 100k chars read 2026-12-17; plugin guidelines page not read). Status: **not submitted**.

Needs from Safi (cannot be done from here): OpenAI organisation with individual or business **verification** done; owner or Apps-Management-Write role.

Ready in the repo:
- Public remote MCP, `auth.type: "none"` (allowed; API keys and fixed bearer tokens are not).
- Privacy URL `/privacy`, docs `/docs`, all HTTPS. Terms-of-service URL: **to write** (add a `/terms` page in the legal-pages work).
- Domain verification: set `OPENAI_APPS_CHALLENGE` on the Worker; served at `/.well-known/openai-apps-challenge`.
- All tools carry read-only annotations.

To prepare before submitting: dedicated test account is not needed (no login) but the form wants instructions: "No sign-in. Connector is public." · **5 positive and 3 negative test cases** (draft: positives = prompts 2, 3, 4, 7, 9 in test-prompts.md; negatives = alteplase for 5 kg → clear error; request containing a patient name → computes without identifiers; "prescribe me an antibiotic" → returns educational reference and disclaimer, not an order) · **video walkthrough URL** (Safi records or we screen-capture after deploy) · release notes (CHANGELOG entry).

Risk: one MCP server per app, one review at a time. A real-name health app may draw extra scrutiny; same advice as Claude, a doctor sign-off helps.
