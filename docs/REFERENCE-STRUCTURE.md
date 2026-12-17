# Reference app structure (Bedside Doc), mapped for OpenWard 0.8.0

Mapped 15 Dec 2026 in a desktop browser (window about 1400 px wide), as a signed-out guest, from bedsidedoc.in and its web app at bedsidedoc.in/play/. Nothing was bought and no account was made. This file records **placement and flow only**, in our own words. We copy none of their wording, logo, icons, illustrations, colours or clinical content; OpenWard's content stays clean-room from primary sources.

## 1. Two surfaces

| Surface | What it is | OpenWard equivalent |
|---|---|---|
| Marketing site (`/`) | Long scrolling sales page that pushes you into the app | Landing page at `#/world` (kept, re-styled), linked from the menu |
| App (`/play/`) | Single-page app with a fixed bottom tab bar | The whole app (`#/`, opens on Home) |

The app works without an account. Sign-in, plans, friends and leagues sit behind the menu.

## 2. App shell (every screen)

- **Top bar:** logo and app name with a short subtitle on the left; one menu button (three lines) on the right. Nothing else.
- **Bottom tab bar, fixed, on every width (desktop too):** six tabs, icon over label: Home, Neuro, ECG, Rx (antibiotics), Fluids, Calculators. The active tab gets a tinted pill behind its icon and the tab's own colour.
- **Content column:** centred, about 640 px wide on Home and list pages; wider (about 1200 px) on the case and simulator screens.
- **Menu (drawer from the right):** account, upgrade, friends, search, dark mode switch, sound switch, video guide, replay the tour, share, install the app, report a problem, about the maker; footer links for privacy, terms, refunds.
- **First-visit tour:** a 4-step coach-mark tour on Home (search, your day, today's challenges, the menu), plus a short tour the first time each tab opens. Skip and Next buttons.
- **During a case** the tab bar hides and leaving asks "are you sure".

## 3. Home (tab 1)

Top to bottom, single column:

1. **Search box** across everything (drugs, bugs, rhythms, syndromes).
2. **Greeting card:** time-of-day greeting with three numbers: day streak, cases solved, accuracy.
3. **Today's challenges:** 2-column grid of six cards, refreshed at midnight: case of the day, ECG practice set, antibiotic daily quiz, organism-guessing game, review of past mistakes, mixed exam mode.
4. **Pick up where you left off** (last item opened).
5. **Your learning:** one progress row per area (cases, rhythms, drugs, diseases) with a count out of the total.
6. **Quick calculators:** a row of chips for the five most used scores plus "All calculators".
7. **This week:** a Monday-to-Sunday strip of daily goals.
8. Upgrade card, share card, about the maker, disclaimer.

## 4. Calculators (tab 6)

- Title, one line saying they are free and work offline, a filter box.
- **Sections by clinical group**, each with a small upper-case coloured label (coma, stroke, haemorrhage, emergency, cardiology, lungs and infection, kidney and liver, electrolytes and blood gas, neuromuscular, toxicology, fluids).
- **3-column card grid** (1 column on narrow screens). Each card: calculator name, one short line with the range or what it returns. A few fluid calculators carry a lock.

### Calculator page

1. Back link to Calculators, title, a review-date line under it.
2. **Explainer box** with three short headed parts: what it is, why it is used, how to read the result.
3. **Inputs as tap rows**, one card per item; each option is a full-width row showing its points and its label. Numbers use plain fields.
4. **Sticky result bar** at the bottom of the screen. It counts down the items still unanswered, then shows the score and its band. **No Calculate button: results are live.**
5. Source line, report a problem, reset.

## 5. Neuro cases (tab 2)

- Big two-word title, one-line intro.
- **Case of the day banner:** number, difficulty, one attempt for everyone that day, a Play button; "missed one? play the last 3" under it.
- **Four mode tiles:** start a case, learn (syndrome atlas), foundations (lessons and quizzes), challenge (race friends).
- Free-use counter, upgrade banner.
- **Progress wheel** of brain regions with stat tiles (solved, accuracy, streak, regions).

### Start a case: 4-step wizard (progress bar, back link, "Step n of 4")

1. **Region** grid (2 columns, with a "Mixed" option first; each tile shows solved/total).
2. **Difficulty** (easy, medium, hard, any), each with a score multiplier.
3. **Options:** timer, answer input (suggestions or typed), mode (standard or guided), muscle testing detail; "have a case ID?" box.
4. **Rules** card list, then "Meet the patient".

### Case screen (3 columns on desktop)

- **Left:** patient card (name, age, job, difficulty, setting), presenting story, vital-sign tiles (BP, HR, RR, SpO2, temperature, glucose, GCS), a time-line (on arrival, +6 h, +24 h, +3 d, +5 d, advance time); below it the **examination tools** in tabs (cranial nerves, motor, reflexes, sensory, cortex, coma/ICP, cord and nerve, cerebellar) as a 2-column button grid.
- **Centre:** a full-body patient figure on a bed (R/L marked); "select a tool, then tap the patient".
- **Right:** findings list (filled in automatically), investigations grid where each test costs points, then the **diagnosis** box with type-ahead, a quick "bleed or infarct?" choice set, five paid hints and a give-up button.
- Top bar shows the case ID and the points left.

## 6. ECG (tab 3)

- Hero card with title and group label; four stat tiles (rhythms studied, rhythms tested, mastered, questions).
- **Two mode cards:** Learn (open the simulator) and Practice (modules at three levels, plus custom sets).
- Upgrade banner, rhythm progress wheel.

### Simulator (free to guests)

- Back link, title, a not-for-clinical-use line; live **HR, PR, QRS** read-outs top right.
- **Two panels side by side:** left a conduction-system diagram that lights up as the impulse travels; right an ECG strip on pink grid paper with a lead picker, single / 4-lead / 12-lead switch and calipers.
- **Control bar:** rhythm picker, heart-rate slider, playback speed (0.1x to 2x), pause.
- Rhythm card (name, group, key features) and a notes card (locked for guests).

## 7. Rx, antibiotics (tab 4)

- Title, one line, search box.
- **Three tiles:** diseases (by care level), bugs (count), drugs (count).
- **Coverage map:** drug classes against organisms, three-state grid; tap a square for detail.
- Organism-guessing game, daily 5 quiz, compare up to three drugs, free-preview note, upgrade banner, disclaimer.
- **Drug list:** grouped by class with small upper-case headers; one row per drug with a chevron (open) or lock.
- **Drug page:** back, name, star to bookmark, chips (class, stewardship group, route, action), a coloured summary card (usual dose, think of it for, biggest gap, red flag), a Ward / Study switch, a doses table ("show all"), collapsible sections (kidney and liver, side effects, …) and a chip that jumps to the matching calculator (CrCl).

## 8. Fluids (tab 5)

- Title, intro, a red "for learning only" banner, a question of the day with its source.
- **Four tiles:** bedside scenarios, fluids, electrolyte disorders, test mode.
- Link card to the fluid and electrolyte calculators.
- Search with type and contains filters; **list of IV fluids**, one row each with a bag icon, name, alias and ion line, and a free or lock badge.
- **Fluid page:** back, warning banner, name, alias, group chip, an illustrated bag with dots for each ion, bars comparing each ion with plasma, and Basics / How it works / Advanced tabs.

## 9. What we mirror and what we leave out

Mirror: the six-tab shell, top bar plus right menu, Home dashboard order, grouped calculator grid, the calculator page order (explainer, tap rows, live sticky result), the case wizard and three-column case screen, the simulator's two-panel layout and control bar, the Rx tiles, list and drug-page order, the Fluids list and fluid page order.

Leave out (we are free and account-free): sign-in, plans, upgrade banners, locks and free-use counters, friends, groups and leagues, "same case for everyone in India" (needs a server; ours picks the daily item on the device from the date), report-a-problem forms that need a backend (we link to the about page instead).

Keep that they don't have: sources and test vectors on every calculator, "Ask your AI" and the AI connector, share links, offline install, the study scheduler.

## 10. Not seen (behind sign-in or payment)

Rhythm notes, practice levels, the syndrome atlas and foundations lessons, challenge rooms, locked drug, disease and organism pages, locked fluid pages, leagues, the plans page. Phone widths were not checked: the browser window would not go below about 1,140 px.

## 11. Content gap (theirs vs ours, 15 Dec 2026)

| Area | Theirs | OpenWard 0.7.3 |
|---|---|---|
| Neuro cases | 101, 17 regions, interactive exam | 9, text-based |
| ECG | 66 rhythms, conduction animation, 12-lead, calipers | 9 rhythms, 16 strips |
| Antibiotics | 133 drugs, 74 diseases, 52 organisms | 184 NCDC regimens, no drug or organism pages |
| Fluids | 33 fluids, 11 disorders, 25 scenarios | calculators only |
| Calculators | 42 | 57 |
| Daily items, streaks | yes | spaced review only |

Copying the layout is the quick part. Matching the content is a separate, larger build, and every new item needs primary sources and a test.
