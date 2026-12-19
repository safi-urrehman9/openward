# Page layout rule

Every page has the same left edge, the same width, the same top offset and the same three distances between blocks. One file owns all of it: `app/static/css/layout.css`. A page that looks different from the others changes a token there; it never adds a width or a margin of its own.

## Why this exists

On 19 Dec the owner saw that every page had different margins. The cause was in the stylesheets: Home and Fluids had `max-width: 60rem` (84rem on a large monitor), Antibiotics, Cases, Study and Emergency had their own 60rem under a different selector, ECG had 76rem, Calculators 72rem, and About, Drugs, Learn and the legal pages kept the 40rem default. Each box was centred, so the left edge moved by up to 350 px between pages at 1624 px wide. The sticky filter bars and the card rail bled out of the page by a fixed `1rem` or `1.5rem`, which stopped matching the page's padding once the padding changed at 720 px.

## The rule

| Part | Value | Token |
| --- | --- | --- |
| Container | 72rem of content, centred, on every page except the full-bleed tour | `--container` |
| Side margin (gutter) | 16 px under 40rem, 24 px from 40rem, 32 px from 60rem | `--gutter` |
| Top offset | 24 px | `--space-lg` |
| Running text | at most 46rem, on the container's left edge, never centred | `--measure` |
| Page title (h1) | 1.85rem, one size | `--text-page` |
| Bars that span the page (sticky filters, chip rows, the ward rail) | bleed by exactly one gutter | `calc(var(--gutter) * -1)` |

At 1920 px the side margins grow and the content stays 72rem wide.

Spacing scale, used for every margin, padding and gap in a page: 2, 4, 8, 12, 16, 24, 40, 64 px (`--space-3xs` to `--space-2xl`).

Three distances between the blocks of a page:

- 12 px between a heading and what it introduces, or a lede and the block after it.
- 24 px between one block and the next.
- 40 px before a new section heading, and before the disclaimer at the foot.

Card collections (calculator lists, practice cards, emergency tiles, case and antibiotic rows, Study rows) use a 12 px gap. Chips, rows of options and button groups use 8 px, and nothing that sits beside or under another control is closer than 8 px.

## Exceptions

- The tour (`main.world`) is full-bleed.
- The drug page keeps its compact sticky header (back arrow and a smaller name), because it stays on screen while the page scrolls.
- The two display headings that ask a question ("What is happening?", "Learn one thing today") and the Learn page title keep the light-and-bold style of the demo. The Learn title uses the page title size.

## How it is checked

- `test/layout-rule.test.ts` fails when a stylesheet other than `layout.css` gives a page its own `max-width`, when the tokens change, when the load order changes, or when a bleed stops using the gutter.
- `e2e/probe-layout.mjs` (run by `npm run e2e`) opens 15 pages at 390, 768, 1024, 1280, 1624 and 1920 px and fails if any page's left edge or width differs from Home's, or if a page scrolls sideways. `node e2e/probe-layout.mjs` without `CHECK=1` prints the measurements for every page.
- The phone check reports controls closer than 8 px; it currently reports none.

## Sources

The scale, the single capped container and the "gutters grow, the measure does not" rule come from Hallmark (`docs/references/hallmark/layout.md`, `craft.md`, `responsive.md`). The habit of naming every distance as a token and spacing siblings with `gap` is Astryx's. Neither is installed as code: both are used as written rules. `docs/references/README.md` lists what each of the four repositories gave and what it could not.
