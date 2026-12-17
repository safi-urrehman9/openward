# OpenWard design rules (0.8.0 "Monitor")

OpenWard should feel like a bedside monitor: dark navy screen, bright readable figures, one cyan accent, a green trace. It follows the six-tab flow mapped in docs/REFERENCE-STRUCTURE.md (structure only: no wording, icons, colours or content copied). A change that breaks one of these rules needs a reason written here first.

`test/world.test.ts` ("design") fails the build if the stylesheet brings back blur, gradients, pill radii (999px), text shadows, or the eyebrow, tile or fade-up classes. `test/shell.test.ts` checks the Monitor tokens, the tabs and the live result bar.

## Layout and flow

- Top bar: the OpenWard mark and name (links Home) and a menu button. The menu holds Study and review, Take the tour (the 3D world, now at #/world), About, Use with your AI assistant, and "Light screens" (the Daylight theme, saved on the device).
- Bottom tab bar on every screen: Home, Cases, ECG, Antibiotics, Fluids, Calculators. The current tab is cyan with a tinted icon backing. On wide screens the tabs centre at 7.5 rem each.
- Home: search across tools, antibiotic regimens and cases; a "today" card with greeting, date, a moving ECG trace and three stats (due today, questions tried, tools offline); Today's practice (case, rhythm, regimen and review cards, the same all day, new at midnight); Favourites or Recent; Quick calculators as chips.
- Calculator pages: what it does and the main limit up top; every choice is a full-width tap row with its points badge; a result bar sits above the tabs and fills in as you answer (no Calculate button). From 1024 px the page is two columns and the result sits beside the inputs instead.
- Fluids tab: fluid and electrolyte tools in three groups plus a table of common infusates and their sodium content, from the same cited data as the calculator.

## Colour

| Token | Monitor (default) | Daylight (Light screens) |
|---|---|---|
| `--bg` | #0f1c2b | #f3f6f9 |
| `--surface` | #152739 | #ffffff |
| `--line` | #24405b | #dbe3ea |
| `--fg` | #eaf2f8 | #14202b |
| `--muted` | #9db2c6 | #5a6977 |
| `--accent` | #5cc8ec | #1b5e9e |
| `--trace`, `--stat` | #4ade80 | #0d7d47 |

- Each area has one colour, used on card edges, kind labels and group headings only: cases cyan, ECG green, antibiotics amber, fluids blue, calculators teal, review slate. No pink or purple.
- Danger, caution and info colours are for warnings and review banners only.
- The ECG paper is green-on-navy in Monitor and the conventional pink-red grid in Daylight.
- No gradients, blur, glass or glow.

## Type and shape

- System font stack only (works offline, loads instantly). Body 17 px (18 px from 1600 px), h1 1.6 rem bold, results 1.55 rem bold with tabular figures.
- Radius: 10 px controls, 14 px boxes, 18 px for the today card, 20 px chips. Nothing uses a 999 px pill.
- Borders are 1 px in `--line`; cards carry a 3 to 4 px area colour on one edge.
- Touch targets at least 44 px; tap rows 52 px; inputs and buttons 48 px.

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
4. Monitor and Daylight on every tab.
