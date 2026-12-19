# Wardo design rules (2.0 tokens on the 1.2 demo look; earlier sections kept as the record of how it got here)

Wardo is for the emergency ward and for daily practice by doctors and students, mostly on a phone. It should feel calm and legible: a soft lavender, mint and peach page, white cards, one violet accent, large soft shapes, big tap targets. It follows the six-tab flow mapped in docs/REFERENCE-STRUCTURE.md (structure only).

**1.1 change, 18 Dec 2026 (reason written first, as this file requires).** The owner reviewed the style drafts (A to D) and asked to continue; style A was the default chosen for the restyle, and the owner can switch to D. 1.1 therefore replaces three 1.0 rules: no gradients, no glass, serif headings, "no pink or purple". What stays from 1.0: the layout and flow, the contrast tests, touch sizes, motion limits, the copy rules, and the stand-out Emergency block (solid warm orange with a light ring, never glass or gradient). New limits: a gradient only as the page background (`--page`); glass (blur) only on the tab bar and the round top buttons, falling back to a solid card for reduced transparency; no glass on content. To go back to Calm Study, revert the commit "Restyle to style A".

`test/world.test.ts` ("design") fails the build if the stylesheet has a gradient outside the `--page` token, blur outside the tab bar and round top buttons, pill radii (999px), text shadows, or the eyebrow, tile or fade-up classes. `test/shell.test.ts` checks the tokens, a WCAG AA contrast pass over Day and Night, and the theme switch.

**1.2 change, 18 Dec 2026 (reason first).** The owner rejected the 1.1 restyle ("looks bad") and named the Wardo working demo (artifact NiWeRWTWSen9tRotpHLuAW) as the exact reference. 1.2 therefore makes that demo the visual reference and sets these rules: primary buttons, the active tab and the mode switch are near-black pills (`--btn`, accent #0B0E14 in Day); the page gradient and the highlight gradient (`--hi`, used on the weight "Edit" chip and the chosen weight) are the only gradients; glass (blur) is allowed on the floating tab pill, the round buttons and the mode switch; phones have a three-tab bar (Ward, Search, Study) with the other areas reached from Study "Explore" and the search sheet, desktop keeps the six-tab rail; text is never below 12 px (the demo used 10 to 11 px; the phone check needs 12); touch targets stay 44 px. The solid orange Emergency block is kept. Pages other than Ward, Study and Learn only take the new tokens for now.

**1.3 change, 19 Dec 2026 (reason first).** Every page had its own margins. Layout is now one rule, in `docs/LAYOUT.md` and `app/static/css/layout.css`: one container, one gutter scale, one spacing scale, three block distances. A page-specific width or margin is a rule break and needs a written reason here; none exist except the full-bleed tour.

**1.4 decision, 19 Dec 2026 (reason first): the demo look is a documented exception to two Hallmark rules.** Hallmark (`docs/references/hallmark/gates.md`) bans one italic word inside a roman heading (gate 38i) and small tracked capital labels (gate 67). The Wardo working demo uses both: the italic second line of "Learn one *thing today*" and "What is *happening?*", and the labels CONTINUE, ANSWERED and TOPICS. The owner asked for the demo "exactly" and left this choice to us, so the demo look stays. Hallmark's two rules are taste rules against machine-made pages; the demo is a deliberate, owner-approved look, used in two headings and three labels, not a page-wide habit. The exception holds only on these conditions, checked against accessibility (WCAG 2.1 AA) and tested in `test/demo-look.test.ts`:

- The italic part sits on its own line (a block), so it reads as a second line, never as a highlighted word mid-sentence. Only the Study and Ward headings use it.
- The split headings keep a space between their two parts, so the heading's accessible name is "Learn one thing today", not "Learn onething today".
- Capitals come from CSS (`text-transform: uppercase`), never typed: the text is "Continue", "Answered", "Topics", so screen readers read a word, not letters.
- Tracking stays at .04em or less, labels stay one or two words, and text stays 12 px or more.
- Contrast (measured 19 Dec): label on card 6.7:1 Day, 7.0:1 Night; Explore heading on page 5.9:1 Day, 7.6:1 Night; hero label 12.4:1 Day, 9.3:1 Night. All above 4.5:1.

Any new italic heading word or capital label outside these is still a rule break.

**2.0 change, 19 Dec 2026 (reason first): one token system and one components layer.** The owner asked for the design repositories he named to be used properly, not only quoted, and for every page to be refined without changing the approved look. What changed:

- `app/static/css/tokens.css` ports Astryx's token families and names (spacing in rem at .25rem steps, the 1.2 type ramp at 12, 14, 17, 20, 24, 29, 35 and 42 px, radius roles, focus ring, three duration bands with a decelerating ease and an accelerating exit ease, z-index). Wardo-only tokens (the demo's 32/44/50 px display sizes, its 300 and 800 weights, its radii and touch sizes) are marked as local, as Astryx INV8 allows. Colour, elevation and state overlays live in the three theme blocks of `styles.css`.
- `app/static/css/components.css` owns behaviour: hover and press paint a translucent overlay over the fill and never move the target (Astryx press-feedback and design:user-states); fields get 21st's halo ring on focus; the theme switch, the mode switch and Learn/Try/Quiz share one segmented-control recipe; reduced motion removes travel but keeps colour fades.
- Page stylesheets name tokens only. Colour literals outside the theme blocks fail Hallmark's linter (gate 48) and are gone, except the tour's own dark palette, which is now `--world-*` tokens.
- One edge language per surface (Hallmark F24): cards have a shadow and no hairline. An area colour is a short rounded bar inside the card (`::before`), not a border bent round a 20 px corner.
- Button feel (owner's video): `app/src/feel.ts`. Copy buttons say "Copied" with a tick in place; a button that cannot act stays focusable and prints why (ECG zoom limits); Clear study data is a slide to confirm (keyboard: press twice).
- Hallmark linter on `app/static/index.html`: 161 FAIL before, 2 after: gate 67 on the demo's two capital labels (the documented 1.4 exception; a Floor gate, so it cannot be waived) and gate 56, which cannot read the `--top-h` sticky offset. The italic-line gates (38ii, 38iii) are waived in the stamp at the top of `styles.css`.

## Layout and flow

- Top bar: the Wardo mark and name (links Home) and a menu button. The menu holds Study and review, Take the tour (the 3D world, now at #/world), About, Use with your AI assistant, and Screen look: Day, Night or Auto (saved on the device as `ow.theme`; unset or an old "monitor" value means Auto, "day" stays Day).
- Bottom tab bar on every screen: Home, Cases, ECG, Antibiotics, Fluids, Calculators. The current tab is teal on a tinted tab. Tabs are 56 px or more tall with 12 px labels and respect the safe-area insets. On wide screens the tabs centre at 7.5 rem each. The top bar carries the Emergency chip: filled warm red-brown (orange-brown in Night), icon and word, 48 px or more.
- Home: search across tools, antibiotic regimens and cases; a "today" card with greeting, date, a moving ECG trace and three stats (due today, questions tried, tools offline); Today's practice (case, rhythm, regimen and review cards, the same all day, new at midnight); Favourites or Recent; Quick calculators as chips.
- Calculator pages: what it does and the main limit up top; every choice is a full-width tap row with its points badge; a result bar sits above the tabs and fills in as you answer (no Calculate button). From 1024 px the page is two columns and the result sits beside the inputs instead.
- Fluids tab: fluid and electrolyte tools in three groups plus a table of common infusates and their sodium content, from the same cited data as the calculator.

## Colour

| Token | Day (default) | Night |
|---|---|---|
| `--bg` | #F1EDFA | #14121A |
| `--page` (gradient, 165deg) | #DCD3FF, #E9F4DC, #FFE3D0 | #241C45, #14121A, #1E1822 |
| `--surface`, `--card` | #FFFDFC | #1E1B27 |
| `--line` | #E1DAF0 | #2D2938 |
| `--ctl` (input borders, 3:1) | #7A7490 | #7D7790 |
| `--fg` | #14121C | #F2EFFA |
| `--muted` | #5C5870 | #A9A3BB |
| `--accent` | #5B35E0 | #A78BFA |
| `--accent-soft` | #E8E0FC | #2B2352 |
| `--trace`, `--stat` | #1E6B3A | #7FD39A |
| `--emerg-bg` / `--emerg-fg` / `--emerg-ring` | #A23E14 / #FFFFFF / #F3D2BA | #E58A5A / #1A0E08 / #F2E3D3 |

- Night is used when chosen, or when the device prefers dark and the user has not chosen (Auto). Both themes share every token name.
- Contrast: text pairs 4.5:1, control borders 3:1, checked by a test. Adjusted from the mockup: `--muted` on sand chips (4.3:1) so chips use #F3EBD8 (4.8:1); input borders use the darker `--ctl` because #E2D8C0 is only 1.3:1 on paper.
- Each area has one colour, used on card edges, kind labels and group headings only: cases teal, ECG green, antibiotics amber-brown, fluids blue, calculators olive, review slate. Every card also names its area in words. Violet is the app accent, not an area colour.
- Danger, caution and info colours are for warnings and review banners only.
- The ECG paper is the conventional pink-red grid in Day and green-on-dark in Night.
- Gradient: only the page (`--page`). Glass: only the tab bar and the round top buttons. No glow, no text shadow. A test checks the text and accent contrast on every gradient stop.

## Type and shape

- Headings and body in the system sans (headings bold); no web fonts; numerals tabular. Body 17 px (18 px from 1600 px), h1 1.85 rem, h2 1.3 rem.
- Radius: 16 px controls, 20 px boxes, 24 px cards; the round top buttons are circles. Nothing uses a 999 px pill.
- Borders are 1 px in `--line`; cards carry a 3 to 4 px area colour on one edge.
- Touch targets at least 48 px (tabs 56 px); tap rows 52 px; inputs 52 px.

## Motion

- Only the home trace moves (a slow sweep), and the 3D tour. Both stop under `prefers-reduced-motion`.
- No fade-up or slide-in on scroll.

## Copy

- Headings name the thing. No slogans, eyebrow labels, emoji or marketing words.
- The ECG practice card never names the rhythm; it says "Strip N" and the level.
- Every page keeps the "educational, not reviewed by a clinician" labels until a clinician signs off.

## Checks before a release

1. `npm test` (design, shell and screen-size tests).
2. Keyboard: Tab reaches search, practice cards, chips, tabs and the menu; Escape closes the menu; "/" focuses search.
3. Widths 360, 390, 768, 1280 and 1920 px: no horizontal scroll except the ECG strip; the result bar never covers the tabs.
4. Day and Night on every tab, and Auto following the device.
