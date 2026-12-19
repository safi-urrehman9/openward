# Changelog

## Connector link mode (PR 6): ChatGPT free plan route

- `GET /api/v1/calculators/{id}/run?field=value` runs a calculator from a plain URL, through the same validation, dose caps, warnings and disclaimer as MCP and POST. Strict parsing: decimal numbers only (no hex, units or Infinity), each field once, `format=json|text`, `umol/L` accepted for µmol/L, malformed %-escapes get 400. Responses stay `no-store`; nothing is logged.
- `/llms.txt` now has the URL pattern, a worked example and every calculator with its fields, so a browsing-only assistant can build a link without reading the JSON list first.
- Connector `/privacy` and `/docs` point support to the public GitHub issues page instead of the `SUPPORT_EMAIL_TO_BE_SET` placeholder.
- ChatGPT docs corrected (custom GPT Actions are being retired; free plan cannot add connectors) and the link-safety risk recorded. ChatGPT plugin directory submission package in `submission/chatgpt-plugin/` with test cases and a video script.
- No change to any calculator or dose.

## Ask your AI on drug pages and antibiotic regimens

- "Ask your AI" now also sits on every drug page and every antibiotic guide row, not only calculators. It copies the page or the printed regimen with its sources as a prompt for any AI chat app, so free plans need no connector and the AI never has to open a link.
- Drug-page prompts keep held doses held: each source's number is copied as shown and the AI is told not to choose one. Every prompt tells the AI not to change or add numbers and not to give a treatment decision.
- After copying, the status line links ChatGPT, Gemini, Claude and Grok by their plain home pages (nothing in the address, so nothing leaves the device unless the user pastes it). If the clipboard is blocked, the text is shown to select by hand.
- Start-up JS unchanged at 122.9 KB gzipped: the link list is a tiny module; the prompt builders load with the drug and guide pages. No calculator or dose changed.

## Connector 0.6.0: works from ChatGPT, Gemini, Grok and any HTTP client

- New REST + OpenAPI 3.1 facade on the same Worker (`/api/v1/...`, `/openapi.json`): list/get/run calculators, sources, drug pages, India NTG guide. Seven operations, descriptions inside ChatGPT Actions limits, responses under 100,000 characters, 16 KB request cap, JSON errors (422 names the bad field). Same core code as MCP; a test runs every test vector through REST and compares with the core result.
- CORS now covers GET and preflight on every route, allows `authorization` and `mcp-session-id`, exposes `mcp-session-id`.
- `/llms.txt` index; `/.well-known/openai-apps-challenge` served from the optional `OPENAI_APPS_CHALLENGE` Worker variable (404 when unset).
- `/docs` page lists setup for ChatGPT, Gemini CLI, Grok and REST. Per-platform guides and directory submission drafts in docs/connectors/.
- Not deployed. No change to any calculator or dose.

## Code 0.9.0, connector 0.5.0 (data 2026.12.17-1): drug pages, held doses and v1 study features

- Drug pages for the 34 antibacterials drafted in content/drugs, in the Antibiotics tab: grouped list with search (#/drugs), one page per drug (#/drugs/<id>), compare up to three (#/drugs/compare), and a daily five-drug quiz (#/drugs/quiz). Order follows the reference app's drug page (chips, summary, dose table, collapsible sections, calculator chip, sources); wording is our own.
- Dose check on every page. A number that two or more independent sources give the same is shown once with its sources. A number the sources disagree on, or that only one source gives, is HELD: the row is marked, every source's own number is listed with its publisher, and no value is chosen. 73 agree, 11 partial (one source gives a number the others leave out, so held; stricter than the gate), 31 disagree, 24 single-source in batch 1.
- scripts/build-content.mjs compiles content/drugs + verification/evidence/doses into src/modules/clinical/drugs/data.ts at every build, recomputing each verdict with the release gate's own checker (so a page can never show a stale "agree"), and fails the build if a page lacks the unreviewed label, dated https sources, evidence or two citations.
- Connector 0.5.0: new read-only tool drug_info (list, or one page by name or id) with held numbers listed per source. 63 tools.
- Antibiotics tab: four tiles (syndromes, drugs, daily quiz, compare). Home: search finds drugs; Today's practice adds Drug of the day and the drug quiz; the today card now shows day streak, answers, accuracy and items due (kept on this device).
- Study: drug quiz answers go into spaced review (missed ones come back tomorrow), drug bookmarks, a drug row in progress; backups carry the streak days.
- Fix (verification finding): the osmolal gap now converts glucose mg/dL with 18.016, the molar-mass constant every other glucose conversion and its own citation use (was 18; at most 0.03 mOsm/kg difference). Formula sweep: 14 of 14 calculators exact.
- Fix (verification finding): units typed with Greek mu (U+03BC) are accepted as the micro sign (U+00B5) in the core validator, the app form, share links and the connector schemas.
- Everything new is labelled unreviewed and educational. 1,292 tests.

## Code 0.8.0 (data unchanged, 2026.12.15-5): six-tab flow and the Monitor look

- Owner's ask: follow the reference app's layout and flow, but free, and replace the dark dotted look. Structure follows docs/REFERENCE-STRUCTURE.md; no wording, icons, colours or content copied.
- Bottom tabs on every screen: Home, Cases, ECG, Antibiotics, Fluids, Calculators. Top bar with a menu for Study, the 3D tour (moved to #/world), About, the AI connector and "Light screens".
- New Home dashboard: search across tools, antibiotic regimens and cases; today card with a moving ECG trace and three stats; Today's practice (case, rhythm, regimen, review), new each day; Favourites or Recent; quick calculator chips.
- Calculator pages: tap rows with points badges and a live result bar above the tabs instead of a Calculate button. Missing answers are counted, not flagged as errors.
- New Fluids tab grouping the fluid and electrolyte tools, with an infusate sodium table built from the cited calculator data.
- Monitor look (owner's pick): navy #0f1c2b, cyan accent #5cc8ec, green trace, one colour per area. Daylight theme available from the menu. Icons and theme colour follow.
- 1,273 tests.

## Code 0.7.3 (data unchanged, 2026.12.15-5): plain clinical look, no template styling

- Owner's ask: "de ai slop the frontend and UI". Removed the template look: eyebrow labels over headings, two-line slogan headlines, frosted glass panels and header, pill buttons, the big-number stats row, card grids with cut-off summaries, fade-up animations and the indigo accent.
- New look, written down in docs/DESIGN.md: serif headings for a reference-book feel (free system fonts, nothing downloaded), clinical blue accent #1b5e9e (#8dbbe6 on dark), 1 px hairline rules, 4 px and 6 px corners, solid panels over the 3D world. Icons and theme colours follow.
- Tools page: titled "Tools", calculators listed as index rows with their full summaries, rows lined up across columns.
- Landing hero: "OpenWard", one factual sentence with the counts, the search box, and a real worked result (tenecteplase for 82 kg = 22.5 mg) computed by the engine with its label citation. Chapter headings now name the thing ("ECG simulator", "57 calculators", "Antibiotic guide").
- Motion kept only where it shows state: the 3D camera moving between chapters, the heartbeat, the chapter marker.
- A design test fails the build if blur, gradients, pill corners, text shadows, eyebrow, tile or fade-up classes come back.
- 1,261 tests.

## Code 0.7.2 (data unchanged, 2026.12.15-5): a clinical look for the landing world

- Owner's ask: "keep things medical and professionally medical". The pink cartoon heart is gone. The 3D world now shows an anterior view of the heart and great vessels (ventricles, atria, aorta and its branches, pulmonary trunk and arteries, venae cavae, LAD and right coronary), a lateral view of the brain with cerebellum and brainstem, a disk-diffusion culture plate with zones of inhibition, an IV bag with drip chamber and giving set, Leitner review boxes for Study, and a connector hub for the AI chapter.
- Clinical palette only: white, steel and blue, muted arterial red, venous blue and monitor green. No pink or purple (tested). The heart turns slowly and the ventricles contract with the ECG rate.
- The camera now rests on each chapter's scene while that chapter is read, then moves to the next one (before, it moved with total page scroll and drifted out of step with the text).
- Brighter points, a clearer ECG graticule, and distant scenes fade sooner so the next chapter doesn't show through.
- Headline copy: "Clinical calculations. Cited and tested." and "Review what you missed."
- Verified on the live 0.7.1 site in Chrome before this change: all 57 calculators compute, antibiotic guide, ECG strips and strip builder, 9 cases, Study and About all render with no script errors.
- 1,259 tests.

## Code 0.7.1 (data unchanged, 2026.12.15-5): every screen size, and hosting on Workers

- Laid out for phones, tablets, laptops and large monitors, portrait and landscape, touch, mouse and keyboard (owner's ask).
- Tools list: 2 columns on tablets, 3 on laptops, 4 on large monitors. Calculator pages on laptops put the inputs and the result side by side, with the result kept in view while you type. ECG, antibiotic, case and study pages use the extra width.
- Landing world on wide screens: text on the left, the 3D world shifted right with a lens shift so it isn't hidden behind the text, and a chapter list down the side for mouse and keyboard. It follows window resizing and rotation. Short landscape phones get smaller headlines and less empty scroll. Canvas detail is capped at about 5 million pixels so 4K/5K monitors stay smooth.
- Mouse: hover feedback. Keyboard: "/" jumps to the search box; chapter buttons move focus to the chapter heading. Notched phones: header and buttons keep clear of the screen edges. Printing a result gives plain black on white.
- The installed app can rotate ("orientation": "any").
- Hosting: the website is now a Cloudflare Worker with static assets at https://openward.clinicalcalc.workers.dev (wrangler.app.jsonc, `npm run app:deploy`), because wrangler's Pages command created a Worker instead. The connector address is unchanged.

## Code 0.7.0 (data unchanged, 2026.12.15-5): OpenWard landing world

- A fresh visit now opens a scroll-driven landing page in eight chapters (hero, ECG, calculators, neurology cases, antibiotic guide, fluids, study, your AI) with questions and the disclaimer at the end. "#/" is still the tools list, so every existing link and share link works; the header has a new "Explore" link, and the installed app opens straight to the tools.
- Behind the chapters, a 3D world of glowing points flies past as you scroll: a beating heart, a live ECG monitor, a helix of one panel per calculator, a neural network, culture-plate rings with capsules, a moving fluid surface, five review boxes and an AI orb. It is plain WebGL2 written for this project (no library, no model files) and adds about 12 KB gzipped, loaded only on this page.
- Every chapter works: search all calculators from the first screen; rhythm chips redraw the ECG with the app's own tested generator and open that strip; tiles open featured calculators; the antibiotic box searches the guide; Study shows what is due; the connector address copies with one press.
- The 3D world is skipped for reduced motion, data saver, no WebGL2, 2 cores or under 2 GB memory, or when the user presses "Turn off 3D"; the same chapters then show as flat panels with a 2D ECG strip. If drawing fails later, the page switches to the flat form by itself.
- Look: product-page type scale and pacing (large tight headlines, one idea per screen, pill buttons, blurred sticky header), guided by the Apple tokens in VoltAgent/awesome-design-md (MIT). Own colours: accent #2f5bea on near-black #04050a; the old teal is gone, including from the icons. System fonts only.
- 1,249 tests (7 new: device rule, figures match data, routes, scene determinism, camera path, and every chapter working in the flat form).

## Code 0.6.1 (data unchanged, 2026.12.15-5): name OpenWard and free web hosting

- The app is now called OpenWard (owner's choice): app header, page titles, home-screen name, manifest, and the connector's own pages. The MCP server reports its name as "openward" (server 0.4.1).
- The connector address does not change (https://clinicalcalc-mcp.clinicalcalc.workers.dev/mcp), so connectors already added keep working. The app's About page now shows it.
- The web app is hosted on Cloudflare Pages, free plan, at a free pages.dev address: `npm run app:pages-create` once, then `npm run app:deploy`. See docs/app-hosting.md.
- No clinical content changed. Every calculator is still marked unreviewed and educational. 1,242 tests.

## Code 0.6.0 (data 2026.12.15-5): study layer

- New Study page (#/study, in the top menu): items due for review today, progress, bookmarks, a backup, and a two-press clear.
- Spaced review (Leitner boxes): a miss comes back the next day; right answers come back after 3, 7, 14, then 30 days. Three right in a row counts as learned. Days turn over at the user's local midnight.
- Neurology cases: every Check on a pick or number question is saved, says when it comes back, and the case list shows how many questions are right now. Leaving a question blank and checking counts as a miss.
- ECG strips: after Show answer, the reader marks "I named it right" or "I missed it"; the strip list shows the last mark.
- Bookmarks for cases and strips; calculator favourites stay on the home page.
- Stored on the device only, under one key: item ids, box, due day and right/wrong counts. No typed answers and no calculator values. Storage is validated item by item on every read; a backup is plain JSON that a restore merges (newer answer wins).
- Start-up download cut from 115.8 to 108.9 KB gzipped by moving the second-source citations out of the check table.
- 1,241 tests (12 new for the study layer).

## 2026.12.15-5: McIsaac (modified Centor) score

- New calculator `mcisaac`: Centor's four signs plus age points (3-14 years +1, 15-44 years 0, over 44 years -1), with the low/moderate/high bands printed in the NCDC/ICMR National Treatment Guidelines 2025 (section 7.2, printed page 48). Source check: secondary (the guideline reproduces McIsaac; the 1998 paper was readable as an abstract only).
- Print flags: the NTG's age bands overlap at 14 ("3-14" and "14-44"); 14 scores 1 here, as McIsaac's child band. Totals of -1 and 5 fall outside the printed 0-4 bands; they are shown with the nearest band and an info warning `mcisaac-outside-printed-bands`.
- Centor's limitation line now points to the new calculator. 57 calculators, 1,229 tests.

## 2026.12.15-4: second-source check, part 2 (scores and formulas)

- 101 more constants cross-checked (176 of 304): CURB-65 (NICE CG191), CKD-EPI 2021 (NIDDK), Cockcroft-Gault and the creatinine unit factor (Tikosyn label), MELD-Na and MELD 3.0 (Kim 2021, Gastroenterology), ARDS grades (2024 global definition), BMI (WHO fact sheet 2026, WHO 2004 Asian consultation), Mosteller BSA (Verbraecken 2006), acid-base rules (MSD Manual), corrected sodium and calcium (MSD), calculated osmolality (University of Iowa lab handbook), hyponatraemia limits (MSD), infusate sodium (Baxter and B. Braun labels), thrombolysis window (UK Actilyse SmPC).
- Now 93 agree, 16 same-issuer, 42 not printed in the second source, 13 partly, 12 disagree. All 25 open flags are listed in docs/second-source-check.md.
- Where sources disagree and it changes what a user sees, the app now shows both:
  - ABG: new info warning `cutoffs-differ` when pH, HCO3 or pCO2 falls between UCSF's normal range (used) and the MSD Manual's (pH 7.35-7.45, HCO3 24-28, pCO2 up to 40). New sourced constants acidBase.msd*.
  - Sodium correction: the severe-symptoms bolus now gives MSD's 100 ml over 15 minutes beside ESE's 150 ml over 20 minutes (new constants fluids.sodium.msdBolusMl/Min).
- Other disagreements are recorded, not changed: hyponatraemia grades (ESE 130/125 vs MSD 121), first-day limit (ESE 10 vs MSD 8, already shown), MELD 3.0 cap (paper: none; OPTN: 40), Asian BMI obesity (Misra 25 vs WHO 2004 action point 27.5), osmolal gap cut-off (10 vs Iowa's 15), 5% saline 855 vs 856 mmol/L.
- Not a clinical review. 1,213 tests.

## 2026.12.15-3: second-source check, part 1 (drug doses)

- New `src/modules/clinical/second-source.ts`: for each dose or limit, a second source independent of the primary one, its own words, and a verdict (agrees, partly, disagrees, same-issuer, not-found). Report in docs/second-source-check.md (generated by scripts/second-source-report.mjs).
- Covered: all 75 dose constants of status epilepticus, alteplase, tenecteplase, snake bite, IV potassium and mannitol. 33 agree, 16 match only the same ministry's 2016 edition (snake bite; no independent source readable here), 22 have no second source that prints the figure, 3 partly agree, 1 disagrees.
- Second sources: ESETT (NEJM 2019), RAMPART methods (Epilepsia 2011), VA status epilepticus trial (NEJM 1998, abstract), Hikma and Pfizer phenytoin injection labels, EXTEND-IA TNK (NEJM 2018, abstract), UK Actilyse SmPC 04/2026, MoHFW/DGHS snakebite STG June 2016, WAO anaphylaxis guidance 2020, Baxter potassium chloride label 01/2026, B. Braun mannitol 20% label 08/2023.
- Disagreement: phenytoin loading dose. MSF 20 mg/kg vs US labels 10-15 mg/kg (adults) and 15-20 mg/kg (children). Status epilepticus now warns about it (phenytoin-dose-sources-differ).
- Partly: IM midazolam at exactly 40 kg (AES 5 mg, RAMPART 10 mg; new info warning midazolam-40kg-boundary); paediatric phenytoin rate (MSF at the slow end of the label's 1-3 mg/kg/min); child adrenaline (WAO caps at 0.5 mg; the calculator already flags a child dose above the adult dose).
- The WHO SEARO snakebite guideline (iris.who.int) refused this environment's browser, so snake bite has no independent second source yet.
- Not a clinical review. 1,204 tests.

## 2026.12.15-2: antibiotic guide complete, all 19 chapters

- Chapters 10 to 19 of the November 2025 guideline (printed pages 59 to 119) read cell by cell against the print and added: bone and joint infections and surgical prophylaxis, eye infections, respiratory infections and pneumonia, toxin syndromes (botulism, diphtheria, tetanus, toxic shock), bites, burns, dental infections, infections in immunocompromised hosts and bone marrow transplant, healthcare-associated infections, and neonatal infections.
- 97 new rows (184 in all). Every row records its printed page and is marked "checked"; the transcription is in docs/ntg-nov2025-print-check.md. A script checked every new drug line, condition, duration and note word for word against that transcription.
- Rows whose printed regimen names no single drug line (for example "same as acute osteomyelitis") now show it as "Regimen as printed".
- Neonatal dose bands are kept as printed, band by band, inside one line.
- 71 new flags (117 in all) where the print is wrong or unclear, including cefazolin printed in mg for toxic shock, two neonatal cloxacillin bands with the same label and different intervals, neonatal tetanus immunoglobulin 6,000 IU against 500 IU for adults, piperacillin-tazobactam every 4 hours for some neonates, amikacin printed both once daily and 240 mg three times a day for endophthalmitis, primaquine twice daily for PCP, and drugs printed with no dose.
- The diabetic foot duration now has its full printed ending.
- "Checked" means the transcription matches the print; it is not a clinical review. 1,196 tests.

## 2026.12.15-1: antibiotic guide checked against the printed guideline

- The guideline is now the November 2025 edition (Version 2.0), read page by page in a browser from the NCDC site. The July 2025 file the app cited is no longer online; the citation now points to the new file.
- Chapters 1 to 9 (printed pages 14 to 59) were read cell by cell against the print. All 39 earlier rows match. Every row now records its printed page and is marked "checked"; the transcription is in docs/ntg-nov2025-print-check.md.
- 48 new rows (87 in all), including chapter 8 (oral candidiasis), sinusitis, otitis externa, neck abscesses, cellulitis by severity and MRSA risk, impetigo, folliculitis types, pyomyositis, diabetic foot by severity, prostatitis, chorioamnionitis, diverticulitis, splenic abscess and CSF shunt infections.
- Printed comments we only summarised are kept apart from word-for-word notes and shown as "Guideline comment (our summary)".
- 46 flags where the print is ambiguous (missing units, q8h vs q6h, durations that disagree inside a row). "Checked" means the transcription matches the print; it is not a clinical review.
- 1,192 tests.

## 2026.12.14-1 (code 0.5.0, connector 0.4.0): neurology cases and faster start

- 9 neurology practice cases (stroke with NIHSS and tenecteplase, intracerebral haemorrhage, subarachnoid haemorrhage, TIA, minor head injury, status epilepticus, Guillain-Barré, coma after head injury, mRS at 3 months), 32 questions from basic to advanced. The patients are fictional.
- No answer is typed by hand: every answer and every mark comes from the app's own cited calculators at run time, so a case cannot disagree with them. Every scored finding is backed by a phrase that tests prove appears word for word in the case text, and a learner sees that phrase after each answer.
- App page #/cases (loads on demand) with marking, the full working, and a link that opens each calculator with the patient's values. Connector tool `neuro_case` with a quiz mode that withholds the answers.
- No new clinical constants. 1,191 tests; 101 KB gzipped at start.

### Faster start (code 0.4.1)

- The app now loads only the calculators on start (101 KB gzipped, was 143 KB). The ECG simulator, the antibiotic guide and the worked examples load when first opened and are still cached for offline use.
- The build checks two budgets: 130 KB gzipped at start and 400 KB for everything, and fails if a page meant to load on demand gets pulled into the start.

## 2026.12.13-7 (code 0.4.0, connector 0.3.0): ECG simulator

- New ECG simulator, written from first principles: a frontal heart vector projected onto Einthoven's triangle gives the six limb leads exactly as AHA/ACCF/HRS Part I defines them (II = I + III and aVR + aVL + aVF = 0 hold at every sample). 9 rhythms: sinus, atrial fibrillation, atrial flutter (2:1 to 4:1), Mobitz I, Mobitz II, 2:1 AV block, complete heart block, VT and ventricular bigeminy, with chosen rate, PR, QRS, QT and axis.
- A built-in reader measures every strip back: rate, PR, QRS, QT, QTc (Framingham and Bazett), axis and rhythm. Tests check the round trip (intervals within 5 ms, axis within 1°) and that every rhythm comes back as itself across a sweep of rates, ratios, axes and seeds.
- 15 limits pinned to primary sources: AHA/ACCF/HRS recommendations Parts I, III and IV (paper speed, sampling, bundle branch block 120 ms, incomplete 110-119 ms, QTc long 450 men / 460 women, short 390, axis bands), 2018 bradycardia guideline (sinus bradycardia below 50, first-degree block PR above 200), 2015 SVT guideline (sinus tachycardia above 100, flutter about 300), 2017 ventricular arrhythmia guideline (VT 3 beats above 100, sustained over 30 s), 2023 AF guideline.
- 16 practice strips from basic to advanced with hidden answers and teaching points; a custom strip builder. App page #/ecg (SVG on 1 mm / 5 mm paper, 25 mm/s, 10 mm/mV) and connector tool `ecg_strip` with a quiz mode that withholds the answer.
- QRS axis calculator: now states that the I/aVF shortcut sits up to about 4° nearer 0° than the true vector (lead II has no bias); its axis-band pins upgraded from unread to read (Part III).
- Flags for a clinician: the 10 mm/mV standard gain is not stated in Part I (kept as the paper convention, pinned unread); Part IV gives the male long-QTc limit as both "450 or more" and "longer than 450" in different sentences; the simulator reads 450 as long.
- 1,184 tests; app 143 KB gzipped.

## 2026.12.13-6 (code 0.4.0, connector 0.3.0): empirical antibiotic guide, first part

- New antibiotic guide: 39 rows from India's National Treatment Guidelines for Antimicrobial Use (NCDC/ICMR, Version 2.0, July 2025), chapters 1-7 and 9 (endocarditis, rheumatic fever, CNS, enteric fever, sepsis, GI, UTI, obstetric sepsis, epididymo-orchitis, ENT, cellulitis, necrotising fasciitis, diabetic foot). Drug lines are the guideline's printed text, word for word; options are either/or, drugs within an option are given together.
- New connector tool `antibiotic_guide` (search by syndrome or drug) and an app page at #/abx with search that keeps the query in the link.
- Every row carries "not yet checked against the printed table": the rows came through a text extraction because this build environment cannot download the PDF. Chapters 10-19 (respiratory incl. pneumonia, bone and joint, eye, toxin, bites, burns, dental, immunocompromised, healthcare-associated, neonatal) were beyond the extract and are not in yet.
- Flags for a clinician (printed-table issues): complicated brain abscess row reads "Meropenem 2mg" (left out); teicoplanin "6 - 12mg OD" with no /kg in endocarditis (left out); "Clindamycin 600" and "Penicillin V 250-500" without units; co-trimoxazole strength order reversed in diabetic foot; ambiguous "and / Or" in complicated enteric fever and several either/or cells.
- 1,151 tests; app 123.0 KB gzipped.

## 2026.12.13-5 (code 0.4.0, connector 0.3.0): GBS prognosis, thrombolysis checklist, ICP osmotherapy

Four new calculators, 56 in all, closing the named gaps with Bedside Doc's free list:

- **EGRIS** (Walgaard 2010): points from Leonhard 2019 Box 3 (secondary), risk groups 4% / 24% / 65%. Whole-number inputs enforced.
- **mEGOS** (Walgaard 2011): admission (0-9) and day-7 (0-12) scales, points from Front Neurol 2023 section 2.3 (secondary; the original table is an image). No percentage is given because the original curves were not readable as numbers.
- **Thrombolysis checklist**: Activase and TNKase label section 4 contraindications, their 3-hour US label windows, the 2-month (TNK) and 3-month (alteplase) surgery/trauma windows, and the 2026 AHA/ASA 4.5 h and 4.5-9 h windows and non-disabling advice from the AHA's own summary. The guideline's full contraindication table (BP, glucose, platelets, coagulation, anticoagulants) was not readable and is not applied; every result says so.
- **ICP osmotherapy**: mannitol 20% 0.25 g/kg over at least 30 min, repeat every 6-8 h (US label); NCS 2020 agent choice by condition; sodium 155-160, chloride 110-115, osmolar gap 20/55 and osmolality 320 notes (NCS 2020). No hypertonic saline dose: neither source gives one.

Clinician flags: the US TNKase stroke label says 3 hours while the 2026 AHA/ASA guideline supports either drug to 4.5 hours; TNKase's surgery/trauma window (2 months) is shorter than Activase's (3 months).

Tests: 1,139 pass. App JS 115.5 KB gzipped.

## 2026.12.13-4 (code 0.4.0, connector 0.3.0): fluids and electrolytes guide

Six new calculators, 52 in all, every number pinned to its source:
- Maintenance IV fluids: term neonates by day of life and children by Holliday-Segar (NICE NG29, with the 50-80% restriction and the 2,500/2,000 ml ceilings), adults 25-30 ml/kg/day with potassium, sodium, chloride and glucose (NICE CG174).
- Burns fluid resuscitation, first 48 h (MSF Burns 2022): Ringer lactate 2 ml/kg × %BSA in 0-8 h and again in 8-24 h, 3 ml/kg × %BSA in the first 8 h for inhalation or electrical burns, 50% BSA cap, maintenance under 12 (to 30 kg), day-2 volumes, urine and blood pressure targets, severe-burn flag, and the ABA 2023 adult starting estimate (2 ml/kg/%TBSA, abstract) beside it.
- Lund-Browder burned area (MSF table, 5 age columns, 19 regions). MSF's printed 5-9 and 10-15 columns add up to 101% and 99%; the calculator says so instead of silently correcting it.
- Sodium correction by infusate (Adrogué-Madias via the MSD calculator): change per litre, volume and rate for a planned 24 h change, hyponatraemia severity and limits (ESE 2014: 10 then 8 mmol/L per 24 h; MSD: 8 in the first 24 h), 3% bolus for severe symptoms.
- Free water deficit in hypernatraemia (MSD/Adrogué-Madias), 24 h or 48 h correction, with MSD's 0.5 mOsm/L/h limit checked.
- IV potassium infusion safety check against the potassium chloride concentrate label (10 mmol/h, 40 mmol/L, 200 mmol/day routine; 40 mmol/h, 400 mmol/day urgent).

Tests: 1059 passing. App JS 103.2 KB gzipped.

## 2026.12.13-3 (code 0.4.0, connector 0.3.0)
37 new calculators, 46 in all. Each is written from its original paper or the issuing body's own document, not from any other app. Nothing here is clinician-reviewed yet.

- **Neurology:** GCS with GCS-P, FOUR score, NIHSS (with the coma rule for items 8 and 9), ICH score, Hunt and Hess, WFNS, modified Fisher, ABCD², modified Rankin, Canadian CT Head Rule, ASPECTS.
- **Cardiology and acute care:** CHA₂DS₂-VASc, CHA₂DS₂-VA (ESC 2024), HAS-BLED, TIMI (UA/NSTEMI), HEART, Wells PE (three-tier and two-tier), Wells DVT, PERC, qSOFA, SOFA (Sepsis-3 Table 1), NEWS2 (Scale 1 and Scale 2).
- **Liver and GI:** Child-Pugh, MELD-Na (OPTN 2016 policy), MELD 3.0 (OPTN 2023 policy), Glasgow-Blatchford, Alvarado, BISAP. Urea accepted as Indian mg/dL, US BUN or mmol/L.
- **Infections:** Centor and FeverPAIN with NICE NG84 likelihood bands.
- **Labs and general:** corrected sodium (Katz 1.6 and Hillier 2.4 side by side), corrected calcium, osmolal gap, A–a gradient with P/F ratio and Berlin grade, BMI with WHO and Asian Indian cut-offs, BSA (Mosteller and DuBois), QRS axis.
- **Score engine:** one shared engine for points-based scores. Every score carries its points table, shown in the app under "Show points table", and every row of that table is checked against a hand-typed copy (`test/score-pins.ts`) plus band-edge tests.
- **Tests:** 875 passing. At least 3 worked examples per calculator, including OPTN's own MELD worked examples, each run through the app by form and by share link.
- **Connector:** tools/list is now cached per isolate (CPU per call 8 ms → 1.1 ms with 43 tools, under the 10 ms Workers Free limit).
- **App budget:** now 150 KB of gzipped JS (87.4 KB today), the size a phone actually downloads, in place of the 200 KB raw limit.
- Glucose accepts mmol/L down to 0.5 (the old 10 minimum was a mg/dL limit applied to both units).

## code 0.3.0 (data 2026.12.13-2)
- Offline web app (PWA): every calculator, share links, worked examples, no network after first load. Not deployed.

## 2026.12.13-2 (code 0.2.0)
Every dose and threshold rechecked against its primary source, not the tool's own citation.

Changed numbers (old → new):
- **Tenecteplase, stroke:** now the TNKase label (Genentech, Revised 02/2025, §2.1 Table 1): <60 kg 15 mg; 60-<70 17.5 mg; 70-<80 20 mg; 80-<90 22.5 mg; ≥90 25 mg. v0.1 used a Minnesota Department of Health card with 4 kg bands. Examples: 82 kg 21 → 22.5 mg; 64 kg 16 → 17.5 mg; 92 kg 23 → 25 mg; 65 kg 17 → 17.5 mg. Added "single IV bolus over 5 seconds" from the label.

Added (from sources read today):
- Status epilepticus: phenobarbital also shown as the second-line fallback (AES 2016 lists it in both phases); a warning that AES gives no phenobarbital maximum, so 15 mg/kg is not capped.
- Snake bite: optional `kraitConfirmed`. When set, no atropine-neostigmine trial is shown and calcium gluconate is (adult 10 mL IV; child 1-2 mL/kg 1:1 over 5-10 min, 6-hourly), per the STG. The krait wording was checked: the STG says "Do not give AN in case of confirmed krait bite".
- Snake bite: 20WBCT every hour for the first 3 hours, then 6-hourly for 24 hours (was "every 6 hours"); low-dose regimen stops at 3 days; neurotoxic relapse may need a repeat at 2-3 hours.
- Snake bite: warning when a child's weight-based atropine, neostigmine or adrenaline is above the adult dose. The dose itself is unchanged, because the STG gives no paediatric maximum.
- CURB-65: warning on score 2. The abstract prints 3% for score 2, below 3.2% for score 1; the full-text tables could not be read here.

Tests:
- `test/source-pins.ts`: every one of the 104 sourced constants typed in again from the source's own text with a quote. A test fails if a constant has no pin, if the value or citation differs, or if a dose cites an institutional chart. 21 pins are from a reproduction or an abstract and are listed for clinician review.
- 14 tenecteplase band-edge vectors and an 82 kg regression vector; 7 new status epilepticus and snake bite vectors.

## code 0.1.1 (data unchanged, 2026.12.13-1)
- Cloudflare Workers entry with documentation and privacy pages; 8 new tests; schemas cached across requests (CPU per calculation about 1.3 ms).
- Server instructions rewritten to describe the tools rather than direct the model, per Claude directory review criteria.

## 2026.12.13-1 (code 0.1.0)
- First data release: 9 calculators, 16 sources, 94 sourced constants.
- Phenytoin loading dose capped at 2000 mg (MSF Essential Drugs), with rate limits by weight, age ≥65 and cardiac disease.
- Tenecteplase uses the label's 5 mg weight bands, not raw 0.25 mg/kg, with a stroke-vs-MI dose warning.
- CURB-65 accepts Indian blood urea (mg/dL) and US BUN (mg/dL) with explicit conversion.
- ABG thresholds from UCSF Hospital Handbook (acidaemia pH < 7.38, alkalaemia > 7.42).
- Removed thresholds that had no source in hand (QTc 500 ms flag, 60-90 bpm Bazett range, tenecteplase "over 5 seconds").
- Known conflict: GoI STG 2017 snake bite gives both 30 and 60 minutes for the neurotoxic ASV infusion; the calculator gives no infusion time and names the conflict in its limitations for clinical review.
