# OpenWard mobile UX rules

Scope: clinical calculators, drug reference and study, used on a phone, often one-handed, sometimes in an emergency. Offline PWA, India, mid-range Android, patchy network.

Verification key: **V** = read on the cited page in this research pass. **U** = from general knowledge or the page would not load; treat as unverified and re-check before relying on it. Fetches of Apple HIG and Material 3 returned only JS shells, so their numbers are U.

Design stance: the user is moving, interrupted, stressed or gloved. Size for the worst hand, not the best. Every screen answers "what do I tap next" without reading.

## 1. Thumb reach and layout

| # | Rule | Threshold | Source | OpenWard test |
|---|------|-----------|--------|---------------|
| 1.1 | Primary action and main inputs sit in the lower, easy-reach part of the screen. | Primary action in bottom 40% of a 390x844 viewport. Thumb impact area about 2.5 cm wide (V). Reach zone maps themselves not on the page (U). | https://www.nngroup.com/articles/touch-target-size/ ; https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users (U) | At 390x844, the Calculate/Next/Copy button's centre y >= 506 px. |
| 1.2 | Top-level navigation is a bottom bar, 3 to 5 destinations, with labels. | 3-5 items, icon plus text label | https://m3.material.io/components/navigation-bar (U) | Count nav items per breakpoint. No icon-only items. |
| 1.3 | Nothing destructive or primary hides in the top corners. Top bar holds title and back only. | 0 primary actions in top 20% | NN/g above (V, partial) | Grep screens: no submit/clear button in header. |
| 1.4 | Result stays visible without scroll after the last input. | Result card top edge within the viewport when the last field is focused with the keyboard open | Applied rule from the emergency review (see 5.1) | At 390x844 with an emulated keyboard (about 300 px), complete the last input. The result or a sticky result bar is in view. |
| 1.5 | Respect safe areas and notch/gesture bar. | `env(safe-area-inset-*)` on fixed bars; `viewport-fit=cover` | https://developer.apple.com/design/human-interface-guidelines/layout (U) | Fixed bottom bar has padding-bottom: max(12px, env(safe-area-inset-bottom)). |
| 1.6 | Use dynamic viewport units so browser chrome and keyboard do not hide content. | `100dvh`, not `100vh` | https://web.dev (U) | No `100vh` on full-screen containers. |
| 1.7 | One column, no horizontal scroll at 320 px. | 0 horizontal overflow at 320x640 | https://www.w3.org/WAI/WCAG22/Understanding/reflow.html (U) | `document.scrollingElement.scrollWidth <= innerWidth` at 320 px. |

## 2. Targets and spacing

| # | Rule | Threshold | Source | OpenWard test |
|---|------|-----------|--------|---------------|
| 2.1 | Hard floor: 24x24 CSS px, or an undersized target has a 24 px circle that touches no other target. | 24 px (WCAG 2.5.8 AA) | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html (V) | Automated: every interactive element bounding box >= 24x24 or spacing exception applies. |
| 2.2 | OpenWard standard: every tap target at least 48x48 CSS px (about 1 cm at 160 dpi), with at least 8 px between neighbours. | NN/g minimum 1 cm x 1 cm, spacing about 2 mm (V). 48 dp Material and 44 pt Apple (U). | https://www.nngroup.com/articles/touch-target-size/ (V) | Playwright: all `a, button, input, select, [role=button]` rects >= 48x48; gap to nearest sibling target >= 8 px. |
| 2.3 | Primary and emergency actions go larger: about 2 cm. Moving or gloved users miss small targets. | 64 px high, full width | NN/g (V: Target app about 2 x 2 cm) | Primary button height >= 56 px, full width minus 16 px margins. |
| 2.4 | Score option rows (radio/checkbox lists) are tappable across the whole row, not just the control. | Row height >= 56 px for two-line labels | WCAG 2.5.8 (V) | Click at row edge toggles the input. |
| 2.5 | Stepper and +/- buttons are never adjacent to destructive controls. | 16 px gap | Fat-finger error logic; NN/g (V) | Visual diff and spacing check. |
| 2.6 | Visible focus on every control; focus never hidden behind sticky bars. | 2 px outline, 3:1 against adjacent colours; WCAG 2.4.11 Focus Not Obscured | https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html (U) | Tab through a calculator with a sticky bar. The focused field is never covered. |
| 2.7 | No hover-only or long-press-only functions. No drag-only functions. | 0 | WCAG 2.5.7 Dragging Movements (U) | Review: every gesture has a tap equivalent. |

## 3. Type and contrast

| # | Rule | Threshold | Source | OpenWard test |
|---|------|-----------|--------|---------------|
| 3.1 | Body text at least 16 px; labels and units at least 14 px; nothing below 12 px. | 16 / 14 / 12 px | iOS input zoom threshold 16 px (U); Material (U) | Computed font-size scan; fail on any text < 12 px, any body < 16 px. |
| 3.2 | Text scales to 200% without loss. Use rem, not px, for type. | 200% (WCAG 1.4.4) | https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html (U) | Set root font-size 32 px; no clipped text or overlap. |
| 3.3 | Normal text contrast at least 4.5:1; large text and UI boundaries at least 3:1. | 4.5 / 3 | https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html (U) | Contrast script in CI (below). |
| 3.4 | Colour is never the only carrier: danger, warning, ok also get icon and word. | 0 colour-only states | WCAG 1.4.1 (U) | Greyscale screenshot still readable. |
| 3.5 | Dark / night theme for dim wards, following `prefers-color-scheme`, plus a manual toggle. Avoid pure #000 on pure #FFF. | Same ratios as 3.3 in both themes | https://m3.material.io/styles/color (U) | Run contrast checks in both themes. |
| 3.6 | Numbers: tabular figures, units adjacent to value, result 28 px or larger. | `font-variant-numeric: tabular-nums` | Applied | Result element computed size >= 28 px. |

### Palette check (computed with Python, WCAG relative luminance, 2026-12-17)

| Pair | Ratio | Target | Result |
|------|-------|--------|--------|
| ink #2A2A26 on #FAF5EA | 13.25 | 4.5 | PASS (AAA) |
| mute #6B665A on #FAF5EA | 5.26 | 4.5 | PASS |
| teal #1E6B66 on #FAF5EA | 5.77 | 4.5 | PASS |
| #FFFDF8 on teal #1E6B66 (button text) | 6.17 | 4.5 | PASS |
| warn #9A4A12 on #FBE9D4 | 5.27 | 4.5 | PASS |
| ok #1E6B3A on #FAF5EA | 6.00 | 4.5 | PASS |
| extra: mute #6B665A on sand #FBE9D4 | 4.82 | 4.5 | PASS, thin margin |

No pair fails. Notes and proposals:
- Muted text on sand surfaces is only 4.82. Any further tint (selected row, pressed state) can drop it under 4.5. Proposed fix: use mute #5C574B (6.61 on #FAF5EA) for text on any tinted surface, keep #6B665A for text on the base surface only.
- Teal as a 1 px border or icon needs 3:1 against its neighbour; 5.77 passes. Disabled states are exempt from WCAG but still must read as disabled by more than colour.
- Dark theme palette is not yet defined; compute it before shipping (rule 3.5).

## 4. Forms and numeric input

| # | Rule | Threshold | Source | OpenWard test |
|---|------|-----------|--------|---------------|
| 4.1 | Inputs use font-size >= 16 px so iOS Safari does not zoom on focus. | 16 px | WebKit behaviour (U) | Computed font-size on every `input, select, textarea` >= 16 px. |
| 4.2 | Numeric fields set `inputmode="decimal"` (or `numeric` for integers) and `enterkeyhint="next"`; the last field uses `done` or `go`. Avoid `type=number` for clinical values (spinner, scroll-wheel changes, locale quirks); use `type=text` with inputmode and `pattern`. | Attribute present on 100% of numeric fields | https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inputmode (U) | Query selector: numeric fields missing inputmode or enterkeyhint = 0. |
| 4.3 | Unit is visible next to the field and switchable (mg/dL vs mmol/L, kg vs lb). The result echoes units. | Unit label inside the same row | Applied | Every numeric field has a unit label in its row. |
| 4.4 | Labels sit above fields, always visible. Placeholders are examples only, never labels. | Persistent label | https://www.nngroup.com/articles/form-design-placeholders/ (U) | No field relying on placeholder alone. |
| 4.5 | Prefer taps over typing: segmented controls and chips for 2-5 options, steppers with sensible steps. Typing is for continuous values. | Options <= 5 as chips | NN/g mobile form guidance (U); emergency review finds manual entry is a burden (V, see 5.1) | Count select elements with <= 5 options: 0. |
| 4.6 | Compute live as inputs become valid; no separate Calculate step unless the calculation is heavy. If a button exists, it is the sticky primary. | Result updates within 100 ms of the last valid input | Applied | Measure input-to-paint under 100 ms on a throttled CPU. |
| 4.7 | Autofill off for clinical fields (`autocomplete="off"`); no patient identifiers ever collected. | 0 identifier fields | Privacy design choice | Grep for name, MRN, DOB fields: none. |
| 4.8 | Remember the last inputs per calculator on device (local only), with one-tap Clear that asks no confirmation but offers Undo. | Undo for 5 s | Applied | Clear, then Undo restores. |

## 5. Emergency flows

Evidence: a 2023 systematic review of 23 studies on mobile clinical decision support for emergencies found manual data entry in 78% of systems and automatic input in 9%, and recommends reducing entry burden and being cautious with highly directive recommendations (V): https://pmc.ncbi.nlm.nih.gov/articles/PMC10336299. In the Ottawa Rules app evaluation (108 ED clinicians) about 91% reported no usability problems, 75% would recommend it, and 12% never got past the home screen (V): https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6018230/. The 12% figure argues for a task-first home screen.

| # | Rule | Threshold | OpenWard test |
|---|------|-----------|---------------|
| 5.1 | Fewest taps to a result: from launch to a calculator's first input in at most 2 taps, and 1 tap for the pinned emergency set. | <= 2 taps; <= 1 for pinned | Count taps from cold start to focus in the first field of the top 5 emergency tools. |
| 5.2 | Home screen is task-first: search box, pinned/recent calculators, and an Emergency group (weight-based dosing, GCS, NEWS2, qSOFA, etc.). No marketing, no onboarding gate. | Search visible without scroll | At 390x844 the search and the first pinned row are above the fold. |
| 5.3 | Default to the most common input values only where clinically safe; otherwise leave blank and block the result until required inputs exist. Never show a result from partial inputs without saying so. | 0 silent defaults for dose-affecting fields | Review each calculator's defaults. |
| 5.4 | Dose and risk results show the unit, the formula source, and the maximum dose cap in the result card, not behind a tap. | Visible without scroll or tap | Result card DOM contains source and cap. |
| 5.5 | Interruption-safe: state persists on app switch, call, or screen lock. | State restored after 5 min in background | Background the app, return: inputs intact. |
| 5.6 | Weight-based and paediatric calculators ask for the weight first and show the entered weight in a sticky chip. | Chip always visible | Scroll test. |
| 5.7 | Plain-language disclaimer is one line near the result, not a modal. No blocking dialogs in an emergency path. | 0 modals in the emergency path | Walk the 5 flows. |
| 5.8 | Wrong-entry guard: plausibility ranges flag implausible values (for example weight 0.3 or 900 kg) with a message, but never block. | Soft warning | Enter 900 kg: warning shown, result still reachable. |
| 5.9 | Copy/share the result as plain text in one tap, so it can go into notes. | 1 tap | Copy button in the result bar. |

## 6. Offline and performance

| # | Rule | Threshold | Source | OpenWard test |
|---|------|-----------|--------|---------------|
| 6.1 | Interaction latency: INP at or under 200 ms at p75 (good); over 500 ms is poor. | 200 ms | https://web.dev/articles/inp (V) | web-vitals `onINP` in field data; lab: CPU throttle 4x and tap every control. |
| 6.2 | LCP at or under 2.5 s, CLS at or under 0.1 at p75 on mobile. | 2.5 s / 0.1 | https://web.dev/articles/vitals (U) | Lighthouse mobile run on throttled "slow 4G" and 4x CPU, Moto G-class profile. |
| 6.3 | Precache the whole app shell and all calculator and drug data on install; serve cache-first for static assets; use stale-while-revalidate for content updates. | 100% of calculators work in airplane mode | https://web.dev/articles/offline-cookbook (V) | Install, enable airplane mode, open every calculator and 10 drug pages. |
| 6.4 | Request persistent storage so the browser does not evict data under storage pressure. | `navigator.storage.persist()` called after first successful install | offline-cookbook (V) | Check result; show a note if refused. |
| 6.5 | Offline fallback page for uncached routes, and a small status line showing data version and last update date. | Version visible in Settings | offline-cookbook (V) | Navigate to a missing route offline. |
| 6.6 | Installable: manifest with name, icons (192 and 512 px, maskable), `display: standalone`, `start_url`, theme colour; service worker registered. | All fields present | https://web.dev/articles/install-criteria (U) | Lighthouse PWA/installability audit. |
| 6.7 | JS budget for low-end Android: keep the critical path small; target under about 170 KB compressed JS for first load (heuristic, not an official figure). | <= 170 KB gz | Heuristic (U) | Bundle report in CI. |
| 6.8 | No layout-shifting web fonts: system font stack or one subset font with `font-display: swap` and size-adjust. | CLS <= 0.1 | web.dev (U) | CLS measure on load. |
| 6.9 | Respect `prefers-reduced-motion`; animation under 200 ms and never needed to understand state. | 0 non-essential motion when set | https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html (U) | Emulate reduced motion; no transitions. |
| 6.10 | Work on a 2 to 3 GB RAM Android device; avoid heavy runtime libraries and large images. | Median interaction < 100 ms on 4x CPU throttle | Applied | Throttled run. |

## 7. Feedback and errors

| # | Rule | Threshold | Source | OpenWard test |
|---|------|-----------|--------|---------------|
| 7.1 | Errors appear inline, next to the field, in words that say what is wrong and what to do; not colour alone. | Message within 8 px of the field; icon plus text | https://www.nngroup.com/articles/error-message-guidelines/ (U) | Trigger each validation; check proximity and text. |
| 7.2 | Do not erase the user's input on error. Do not validate before the user has left the field (except live range hints). | 0 cleared fields | NN/g form guidance (U) | Enter bad value, tab away: value kept. |
| 7.3 | Announce results and errors to screen readers: `aria-live="polite"` for results, `role="alert"` for errors. | Present | WCAG 4.1.3 Status Messages (U) | TalkBack pass on one calculator. |
| 7.4 | Acknowledge every tap within 100 ms (pressed state), even if the work takes longer. | 100 ms | web.dev INP (V) | Pressed style visible on all buttons. |
| 7.5 | Result states use severity labels (Low / Moderate / High) plus an icon and colour; the numeric score stays visible. | Label + icon + colour | WCAG 1.4.1 (U) | Greyscale screenshot. |
| 7.6 | Haptic or sound feedback is optional and off by default (wards are quiet). | Default off | Applied | Settings check. |
| 7.7 | Offline/online status is shown quietly (small badge), never as a blocking banner. | Non-blocking | Applied | Toggle network: no layout shift. |

## 8. Study and retention patterns

Observed patterns only (MDCalc, Epocrates, Medscape, Ottawa Rules app); no wording or art taken. Pattern-level takeaways, all U unless marked:
- Calculator apps lead with search and favourites; this matches the 12% "never passed home" finding (V, see 5).
- Show the evidence behind a score: source, validation population, and cut-offs on one expandable section. Do not hide the formula.
- Study mode: spaced repetition with short 5 to 10 minute sessions that fit a ward break. Schedule review at expanding intervals (1, 3, 7, 14, 30 days); this is the standard Leitner/SM-2 family (U).
- Active recall beats rereading: ask the learner to predict the score or dose first, then reveal. Test: each study card has a "try first" step before the answer.
- Progress is visible but not gamified into pressure: a daily count and a streak that can be paused. No loss-framed push notifications. Test: notifications are opt-in, at most 1 per day.
- Mode switch between Use (fast) and Study (explain) from one toggle; Study adds rationale, pitfalls and a quick quiz, Use stays minimal. Test: the same calculator opens in either mode in 1 tap.
- Bookmarks and notes are local-first and work offline; no account required to use anything.
- Resume where you left off, per section, after interruption. Test: kill the app mid-quiz, reopen, the position restores.

## 9. Anti-patterns to avoid

1. Cookie-style or app-install modals on first open. Test: first paint shows the tool, not a gate.
2. Login or signup before a calculator works.
3. Icon-only bottom nav with no labels.
4. `type=number` for dose entry (spinners, scroll changes values, comma/decimal locale errors).
5. Placeholder-as-label.
6. Disabled Calculate button with no explanation of what is missing.
7. Hover tooltips or long-press for essential info.
8. Carousels and swipe-only navigation for scores.
9. Tiny grey text (under 12 px, or below 4.5:1) for units, warnings, or maximum doses.
10. Colour-only risk coding (red/green) with no label.
11. Fixed bars that cover the focused field when the keyboard opens.
12. Scrolling pages inside scrolling pages; nested scroll regions.
13. Infinite animation, parallax, or skeleton shimmer that burns battery on low-end devices.
14. Auto-dark-pattern urgency: red flashing banners for routine content.
15. Highly directive treatment wording ("give X now") in place of a calculated value with its source and caveats (cf. the caution in the emergency CDS review, V).
16. Spreading one calculation across multiple screens.

## 10. Prioritised checklist: every OpenWard screen must pass

P0 = blocks release. P1 = fix before launch. P2 = fix soon.

1. P0 Works fully offline after install (airplane-mode pass over all calculators and drug pages). Rule 6.3.
2. P0 Result visible without scroll after the last input, keyboard open, at 390x844. Rule 1.4.
3. P0 Tap targets >= 48x48 px with >= 8 px gaps (24 px absolute floor). Rules 2.1, 2.2.
4. P0 Numeric fields: font-size >= 16 px, `inputmode`, `enterkeyhint`, no `type=number`. Rules 4.1, 4.2.
5. P0 Text contrast >= 4.5:1 (3:1 for large text and UI edges) in light and dark themes; body text >= 16 px. Rules 3.1, 3.3.
6. P0 Result shows unit, source and dose cap without a tap; no result from missing required inputs. Rules 5.3, 5.4.
7. P1 Primary action in the bottom 40% of the viewport, sticky above the safe-area inset. Rules 1.1, 1.5.
8. P1 Launch to first input in <= 2 taps (<= 1 for pinned emergency tools); search visible on home. Rules 5.1, 5.2.
9. P1 INP <= 200 ms, LCP <= 2.5 s, CLS <= 0.1 on a throttled mid-range Android profile. Rules 6.1, 6.2.
10. P1 No colour-only state; every severity has a label and icon. Rules 3.4, 7.5.
11. P1 Dark/night theme with `prefers-color-scheme` and a manual toggle; no pure black on pure white. Rule 3.5.
12. P1 State survives interruption; inputs restored after background or lock. Rule 5.5.
13. P1 Inline, specific, persistent error messages; user input never cleared. Rules 7.1, 7.2.
14. P2 `prefers-reduced-motion` honoured; no non-essential animation; no blocking modals on emergency paths. Rules 6.9, 5.7.
15. P2 Installable PWA (manifest, maskable icons, service worker) with `navigator.storage.persist()` requested and a visible data version. Rules 6.4, 6.6.

## Open items and unverified claims

- Apple HIG (44 pt target, safe areas) and Material 3 (48 dp target, navigation bar 3-5 items): pages did not render; numbers are from general knowledge.
- WCAG 1.4.3, 1.4.4, 2.4.11, 2.5.7, 4.1.3 and web.dev vitals/install pages were not fetched; they are standard and should be spot-checked.
- Thumb-zone percentages (bottom 40%) are a design heuristic, not a figure from a fetched source.
- JS budget (170 KB gz) is a heuristic.
- Study/retention intervals are standard practice, not tied to a fetched source.
- MDCalc/Epocrates/Medscape patterns were not inspected in this pass; section 8 is pattern-level and unverified.
- Dark theme palette is undefined and needs its own contrast run.

Contrast method: WCAG 2.x relative luminance, ratio (L1+0.05)/(L2+0.05), computed in Python on 2026-12-17.
