# OpenWard 1.0 UX plan

Status: decided 17 Dec 2026. Supersedes the layout parts of DESIGN.md; the Monitor look, colour tokens, copy rules and the safety rules there still stand. Clean-room: we copy structure and flow patterns only, never wording, art or data from any product.

## What we looked at (flow patterns only)

| Product | Pattern worth taking |
|---|---|
| MDCalc | Search is the home page's one big action; ranked by complaint and condition, not just keywords. Recent and suggested items show the moment the box is focused. Browse by specialty, favourites, A to Z as separate pages. |
| Epocrates | Drug monograph as scannable sections (dosing, adverse effects, interactions, pharmacology). Compare several drugs at once. Favourites for calculators. |
| Bedside Doc (our reference) | Six tabs, daily challenges, learning progress rows, week strip, first-visit coach marks. |
| Osmosis / Anki | Spaced review with a due count, streak, short sessions. |

## Problems in 0.9.0 that this release fixes

1. Desktop uses a phone tab bar at the foot of a 1920 px screen. Fix: left rail from 1024 px.
2. Search exists only on Home and the Antibiotics tab. Fix: one global search palette from every screen (/ or Ctrl/Cmd+K).
3. Drug and regimen content is split across two places and the drug page is one long scroll. Fix: Antibiotics tab with four sub-views, and a drug page with a section strip.
4. Calculators is one long list. Fix: category chips, favourites and recents pinned on top.
5. Home has no continue-where-you-left-off, no progress and no first-visit guide. Fix below.
6. Status is mostly colour. Fix: every status has an icon and words.
7. Known bug: UK SmPC "read at" quotes keep the section number (e.g. "4.2 3-5 mg/kg/day").

## Information architecture

Tabs stay six: Home, Cases, ECG, Antibiotics, Fluids, Calculators. Menu: Study and review, Search, Tour, Install, Light screens, About, Use with your AI.

- Antibiotics tab has a segmented control: **Drugs** (`#/drugs`), **Regimens** (`#/abx`), **Compare** (`#/drugs/compare`), **Quiz** (`#/drugs/quiz`). Existing routes do not change.
- Existing routes never change in 1.0 (old share links must keep working). New routes only: none required.

## Shell

- Under 1024 px: top bar plus bottom tabs, as now. Search icon in the top bar opens the palette.
- 1024 px and up: left rail (brand, six tabs with labels, search button showing the shortcut, menu items at the foot). No bottom bar. Content column up to 1120 px.
- Search palette: modal dialog (`role="dialog"`, focus trapped, Escape closes). Empty state shows recents and suggestions. Results grouped Calculators, Drugs, Regimens, Cases, Rhythms with arrow-key navigation and Enter. Reuses the existing search functions; no new data.
- First-visit tour: four coach marks on Home (search, today, practice, menu), skippable, never shown again once finished or skipped (flag in local storage). Reduced motion respected.
- Update toast when a new service worker is waiting; "Install" item in the menu when the browser offers it.
- Skip link, landmarks (`header`, `nav`, `main`), visible focus ring on every control.

## Home

Order: search bar, today card (greeting, streak, due, accuracy), Continue (last opened page, one card), Today's practice (six cards, as now), Learning progress (rows: cases, rhythms, drugs with count of total tried), Week strip (Mon to Sun, filled when the day has study activity), Quick calculators, disclaimer. No marketing copy.

## Calculators

Filter box plus category chips (sticky under the title). Favourites and Recent as the first two groups when non-empty. Grid: 1 column phone, 2 tablet, 3 desktop. Calculator page: title, review status, explainer (what it does, main limit), tap rows, result bar (phone) or side panel (desktop), Show working, Copy result, Share link, Ask your AI. Reviewed or unreviewed status always visible next to the title.

## Drug page

Sticky header: name, class, route chips, bookmark, review status chip. Section strip (anchors, sticky below header): Dose check, Kidney and liver, Safety, Sources, Practice. Dose check renders each population as a card: population, status line with icon and words (Agrees in N sources / Held: sources disagree / Held: one source / Held: partial match), then each source's own number. A held row never shows a chosen value, and never styles one source as "the answer". Fix the SmPC section-number bug in the "read at" quote.

## Learning

Study page: due count, start review button, streak, per-area progress. Quiz and cases already write to the Study store; the Home progress rows and the week strip read from it (`StudyData.days`). No new storage keys except `ow.tour` and the last-opened route.

## Visual rules (add to DESIGN.md rules)

- Keep the Monitor tokens. Daylight must pass the same checks.
- Text contrast 4.5:1 minimum, UI component edges 3:1 (checked by test for tokens).
- No colour-only status. No gradients, blur, glow, pill radii.
- Rail and palette use the same radius and border tokens as cards.
- Motion: only the home trace and the tour; both stop for `prefers-reduced-motion`.

## Copy (unslop pass)

Plain, specific, short. Name the thing. No "powerful", "seamless", "unlock", "dive in", "journey", "elevate", no rhetorical questions, no triple lists for rhythm, no closing flourish. Use "OpenWard", not "we are excited". Medical copy is not rewritten for tone: only UI chrome and empty states are edited, never a dose, warning or source line.

## Claude Science

OpenWard runs offline and costs nothing to run, so Claude Science is not a runtime dependency. It is used where its recorded, reproducible computing helps and is checked:
1. Formula vectors: recompute every cited calculator vector in a recorded Claude Science run and diff against the app (independent of the TypeScript).
2. Citation check: run every cited reference (PMID, DOI, label) through the citation-check skill for existence and retractions.
3. UI performance and contrast numbers: computed in Claude Science runs, not by hand.
4. Source reading: label and guideline PDFs are parsed with its PDF skill when a "read at" quote is added.
The app's "Use with your AI" page names the connector and how to add it.

## Out of scope

New clinical content, new doses, deploys. Held doses stay held.

## Two modes: On the ward and Study

OpenWard serves two users with one app: the clinician in an emergency (one hand, seconds) and the doctor or student practising daily. The reference product (see REFERENCE-STRUCTURE.md) serves both; we keep that and put the ward first when asked.

- **Route `#/emergency`, "On the ward".** The search box is focused on open. Under it, tiles at least 64 px tall, two per row on a phone, for tools that already exist: stroke (NIHSS, thrombolysis checklist, tenecteplase and alteplase dose), GCS, status epilepticus, ICP osmotherapy, qSOFA, NEWS2, burns fluids, ABG, potassium infusion, sodium correction, snake-bite ASV, antibiotic regimens, ECG strips. Groups follow the calculator categories. A tool id that does not exist is skipped. No clinical content is added.
- **Home switch.** "On the ward / Study" at the top of Home. Preference key `ow.mode`; Study when unset; remembered after. On the ward shows search and the compact tile block first, hides the daily cards and progress (one tap back through "Today's practice and progress"), and skips the first-visit tour.
- **One tap.** The top bar (phones), the rail (desktop), the menu and the palette's empty state each carry "Emergency" first. From Home, any tile opens its tool in one tap; from any screen, the Emergency page is one tap away. The six tabs do not change.
- **Rules for ward paths.** No confirmation dialogs, no onboarding, answer visible without scrolling, works offline, and patient values stay in memory only, cleared on reload. Status is never colour only.
