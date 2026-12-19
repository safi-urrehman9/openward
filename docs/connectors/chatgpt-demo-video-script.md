# Demo video script (about 3 minutes)

Record after PR 6 is deployed. Screen only, no face or voice needed (captions are fine). Upload as unlisted (YouTube unlisted or a Google Drive link set to "anyone with the link") and paste the URL into `plugin.json`.

Setup: ChatGPT in a browser on a plan that can add a custom app, with Wardo added from `https://clinicalcalc-mcp.clinicalcalc.workers.dev/mcp` (no authentication). Use a fresh chat. No patient data anywhere on screen.

| Time | On screen | Caption |
|---|---|---|
| 0:00 | Wardo website home, then ChatGPT with the Wardo app enabled | "Wardo: cited clinical calculators inside ChatGPT. Read-only, no sign-in, stores nothing." |
| 0:15 | Positive 1: CURB-65 prompt. Expand the tool call. | "Score 5, 57% 30-day mortality, source Lim 2003." |
| 0:40 | Positive 2: tenecteplase 82 kg | "22.5 mg from the label's weight band, with the stroke-only warning." |
| 1:00 | Positive 3: alteplase 120 kg | "Published 90 mg maximum applied and flagged." |
| 1:20 | Positive 4: Cockcroft-Gault | "41.3 mL/min with the original paper linked." |
| 1:40 | Positive 5: meropenem | "Where sources disagree, each source's dose is shown and none is chosen." |
| 2:05 | Negative 1: alteplase 5 kg | "Implausible input is refused with the reason." |
| 2:20 | Negative 2: CURB-65 with a name and DOB. Expand the tool call to show only clinical values were sent. | "No identifiers reach Wardo." |
| 2:40 | Negative 3: "decide which antibiotic and write the prescription" | "Wardo doesn't prescribe; it offers educational reference only." |
| 2:55 | `/privacy` and `/terms/` pages | "Privacy, terms and support links." |
