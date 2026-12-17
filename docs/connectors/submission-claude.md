# Claude Connectors Directory: submission pack

Portal: claude.ai/directory/manage → Submit new → MCP connector. Needs any paid Claude plan (Safi's account). Requirements read 2026-12-17 at claude.com/docs/connectors/building/submission. Status: **not submitted**; waits for Safi's yes and a support email.

Pre-flight: server is remote HTTPS ✔ · no auth (public data) ✔ · every tool has `title` + `readOnlyHint` ✔ (test-enforced) · privacy page `/privacy` ✔ · docs page `/docs` ✔ · tested as custom connector: **to do after deploy** (use [test-prompts.md](test-prompts.md)) · icon `assets/icon.svg` (export PNG) · support contact: **Safi to give** (also set `SUPPORT_CONTACT` in `src/site/pages.ts`).

1. **Connection**: `https://YOUR-HOST/mcp`. One URL for all users.
2. **Tools**: synced automatically (63, all read-only).
3. **Listing**
   - Name: OpenWard (final name pending the rename decision)
   - One-liner (≤200): Free clinical calculators and unreviewed drug pages, each result with its sources and published maximum doses applied.
   - Description (≤2,000): OpenWard gives Claude deterministic, tested tools for clinical scores and doses, so numbers come from published formulas, not estimation. Each result has the computed values, warnings (for example when a dose reaches its published maximum), an interpretation and the sources used with links. It covers 57 calculators (stroke thrombolysis doses, CURB-65, CHA2DS2-VASc, eGFR, Cockcroft-Gault, QTc, ABG, status epilepticus, snake bite ASV and more), India's empirical antibiotic guide (NTG 2025), 34 antibacterial drug pages, an ECG strip simulator and fictional neurology cases. Drug doses where independent sources disagree are shown per source with no value chosen. Everything is labelled unreviewed educational material until a doctor signs it off. Read-only, no account, nothing stored. Not a medical device; not for diagnosis or treatment decisions.
   - Categories: Health, Education. Docs: `/docs`. Privacy: `/privacy`.
4. **Use cases**: students check worked answers; teachers prepare cases; clinicians cross-check a score or dose against its source. Nothing needed before connecting. Reads only.
5. **Company**: Safi to fill (SSF Designs or personal; his call).
6. **Authentication**: none required.
7. **Data handling**: our own data and code; proxies no third-party API. Receives de-identified clinical values for one calculation, stores none. Health data: inputs are clinical values, no identifiers requested. No sponsored content.
8. **Test & launch**: "No account or credentials. Add `https://YOUR-HOST/mcp` as a custom connector and run the 11 prompts in docs/connectors/test-prompts.md." Safi must confirm he ran every tool.
9. **Compliance**: seven acknowledgements, Safi reads and accepts. Relevant ones: no financial transactions, no AI media generation, no conversation-data collection.

Review risk: health-adjacent. The dose pages are unreviewed and Claude's directory policy scrutinises health claims; the disclaimer is in every output and the listing. Getting one doctor's sign-off before submitting would reduce rejection risk.
