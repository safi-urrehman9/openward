# ChatGPT plugin directory: submission pack

Status: **ready to fill and upload; not submitted.** Package: [`submission/chatgpt-plugin/`](../../submission/chatgpt-plugin/).

Sources read 2026-12-19 (OpenAI renamed the Apps SDK flow to "plugins"; old `apps-sdk` URLs redirect):
developers.openai.com/plugins/deploy/submission (all 111k chars), developers.openai.com/apps-sdk/app-submission-guidelines and app-developer-guidelines (both now serve the plugin guidelines), help.openai.com "Plugins in ChatGPT", openai.com/index/ai-agent-link-safety.

## What OpenAI asks for, and where we stand

| Requirement (OpenAI's words) | Wardo |
|---|---|
| "Complete individual or business verification in organization settings" | Individual is allowed. **Safi's step** in platform.openai.com → organization settings. |
| Organization owner submits | Safi, as owner of his own OpenAI org. |
| ZIP: `plugin.json` + `mcp.json` (+ optional skills, assets) | Done in `submission/chatgpt-plugin/`. Zip the folder's contents, not the folder. |
| Remote MCP, stable public HTTPS, `auth.type` `"none"` allowed | `https://clinicalcalc-mcp.clinicalcalc.workers.dev/mcp`, no auth, 63 read-only tools. |
| Tool annotations `readOnlyHint` / `destructiveHint` / `openWorldHint` explicit | Already set on every tool (true / false / false). |
| `websiteURL`, `supportURL`, `privacyPolicyURL`, `termsOfServiceURL`, all HTTPS | Website, GitHub issues (support), connector `/privacy`, app `/terms/`. All live except the connector pages still say `SUPPORT_EMAIL_TO_BE_SET` until PR 6 is deployed. |
| "You must provide customer support contact details where end users can reach you" | GitHub issues page. The form asks for an "HTTPS customer support page", so a URL is accepted; `author.email` is optional. |
| Published privacy policy covering data categories, purposes, recipients, retention, user controls | Connector `/privacy` covers all five (clinical values only, compute-only, Cloudflare/AI provider, zero retention, nothing to delete). |
| Exactly 5 positive + 3 negative test cases | In `plugin.json` → `review.test_cases`, expected results computed from the current code (data 2026.12.17-1). Run each in ChatGPT before submitting, as OpenAI requires. |
| Demo video URL a reviewer can open | Script: [chatgpt-demo-video-script.md](chatgpt-demo-video-script.md). Replace `REPLACE_WITH_UNLISTED_VIDEO_URL`. |
| Release notes | In `publication.release_notes`. |
| Primary icon, square, ≥48 px, ≤5 MiB | `assets/logo.png` 512 px, `assets/composer-icon.png` 192 px (3D W mark). |
| No pricing words in descriptions | Listing text avoids "free". |
| Domain verification: exact token at `/.well-known/openai-apps-challenge` on the MCP host | Code ready. Set the Worker variable `OPENAI_APPS_CHALLENGE` to the dashboard's token and redeploy the connector. |
| No PHI collected, solicited or processed | Inputs are clinical values only; the onboarding skill and a negative test case cover names and dates of birth. |

## Fill before upload
- `REPLACE_WITH_VERIFIED_NAME` (twice) → the name exactly as OpenAI verified it. The directory shows the verified identity regardless.
- `REPLACE_WITH_UNLISTED_VIDEO_URL` → the recording.
- `category` is set to `Education`. OpenAI says to use a category title from the dashboard; pick the closest one there if Education isn't offered.
- `publication.countries` is `[]` (no restriction). Put country codes there to limit it, e.g. `["IN"]`.

## Things that would need an email or a company
- **No company needed.** Individual verification publishes under your own name.
- **No public support email needed.** Support is a URL.
- **Review feedback and appeals come by email** to the OpenAI account's address. That is the login email, not shown to users, but it has to be read.
- I could not read what individual verification involves (for example ID upload). Expect an identity check.

## Terms page gaps (draft text, not yet on the site)
The live `/terms/` has no operator identity or governing law. A lawyer was meant to settle these (docs/legal-review.md). Suggested wording for Safi to approve:
> **Who runs Wardo.** Wardo is a personal project run by an individual developer, named in the ChatGPT directory listing and on GitHub as safi-urrehman9. It is not run by a company.
> **Governing law.** These terms are governed by the laws of India. Nothing in them removes rights you have under the law where you live.

## Not confirmed
- Which ChatGPT plans can install directory plugins. OpenAI says only that the directory is "available across ChatGPT plans" and installing depends on "plan, workspace, role, region". Free and India are not named either way.
- Review time; approval for a dosing tool. The guidelines have no health-specific rule, but a reviewer may still refuse an unreviewed dosing tool. Section 5.2 bans selling or enabling prescription drugs; Wardo sells nothing, but expect questions.
- The full listing-field table was cut off on OpenAI's page; the automated checks after upload are the final word on field names.
