# OpenWard design rules (1.0 "Calm Study")

OpenWard is for the emergency ward and for daily practice by doctors and students, mostly on a phone. It should feel calm and legible: warm paper, one teal accent, serif headings, large soft cards, big tap targets. The owner chose this direction (D, "Calm Study") on 2026-12-17; it replaces the 0.8.0 Monitor look. It follows the six-tab flow mapped in docs/REFERENCE-STRUCTURE.md (structure only). A change that breaks one of these rules needs a reason written here first.

`test/world.test.ts` ("design") fails the build if the stylesheet brings back blur, gradients, pill radii (999px), text shadows, or the eyebrow, tile or fade-up classes. `test/shell.test.ts` checks the tokens, a WCAG AA contrast pass over Day and Night, and the theme switch.

## Layout and flow

- Top bar: the OpenWard mark and name (links Home) and a menu button. The menu holds Study and review, Take the tour (the 3D world, now at #/world), About, Use with your AI assistant, and Screen look: Day, Night or Auto (saved on the device as `ow.theme`; unset or an old "monitor" value means Auto, "day" stays Day).
- Bottom tab bar on every screen: Home, Cases, ECG, Antibiotics, Fluids, Calculators. The current tab is teal on a tinted tab. Tabs are 56 px or more tall with 12 px labels and respect the safe-area insets. On wide screens the tabs centre at 7.5 rem each. The top bar carries the Emergency chip: filled warm red-brown (orange-brown in Night), icon and word, 48 px or more.
- Home: search across tools, antibiotic regimens and cases; a "today" card with greeting, date, a moving ECG trace and three stats (due today, questions tried, tools offline); Today's practice (case, rhythm, regimen and review cards, the same all day, new at midnight); Favourites or Recent; Quick calculators as chips.
- Calculator pages: what it does and the main limit up top; every choice is a full-width tap row with its points badge; a result bar sits above the tabs and fills in as you answer (no Calculate button). From 1024 px the page is two columns and the result sits beside the inputs instead.
- Fluids tab: fluid and electrolyte tools in three groups plus a table of common infusates and their sodium content, from the same cited data as the calculator.

## Colour

| Token | Day (default) | Night |
|---|---|---|
| `--bg` | #FAF5EA | #14181A |
| `--surface`, `--card` | #FFFDF8 | #1C2224 |
| `--line` | #E2D8C0 | #2D3639 |
| `--ctl` (input borders, 3:1) | #857D68 | #6A7377 |
| `--fg` | #2A2A26 | #EDE8DC |
| `--muted` | #6B665A | #A8A395 |
| `--accent` | #1E6B66 | #5DBDB5 |
| `--accent-soft` | #D5E8E4 | #1F3A39 |
| `--trace`, `--stat` | #1E6B3A | #7FD39A |
| `--emerg-bg` / `--emerg-fg` | #A23E14 / #FFFFFF | #E58A5A / #1A0E08 |

- Night is used when chosen, or when the device prefers dark and the user has not chosen (Auto). Both themes share every token name.
- Contrast: text pairs 4.5:1, control borders 3:1, checked by a test. Adjusted from the mockup: `--muted` on sand chips (4.3:1) so chips use #F3EBD8 (4.8:1); input borders use the darker `--ctl` because #E2D8C0 is only 1.3:1 on paper.
- Each area has one colour, used on card edges, kind labels and group headings only: cases teal, ECG green, antibiotics amber-brown, fluids blue, calculators olive, review slate. Every card also names its area in words. No pink or purple.
- Danger, caution and info colours are for warnings and review banners only.
- The ECG paper is the conventional pink-red grid in Day and green-on-dark in Night.
- No gradients, blur, glass or glow.

## Type and shape

- Headings in a serif stack (Georgia, Iowan Old Style, Palatino Linotype); body in the system sans; numerals tabular. Body 17 px (18 px from 1600 px), h1 1.85 rem, h2 1.3 rem.
- Radius: 14 px controls, 18 px boxes, 22 px cards. Nothing uses a 999 px pill.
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
