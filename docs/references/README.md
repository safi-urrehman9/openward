# Design references

Saved copies of the repositories the owner named on 19 Dec 2026, so the project has them without a network. Each file keeps its source URL at the top and is unmodified. All four repositories are MIT licensed (checked against each LICENSE file on 19 Dec 2026): copyright Meta Platforms, Inc. (Astryx), Hallmark contributors, Lucas Marques (Hairline) and 21st.dev.

| Folder | Source | What it is | What Wardo took |
| --- | --- | --- | --- |
| `hallmark/` | github.com/nutlope/hallmark, v2.0.0 | A design skill with hard rules ("the Floor"), softer defaults and finish checks | The container and gutter rule, the spacing scale, the two breakpoints, the page invariants (one container width, one column gap). Applied in `app/static/css/layout.css`. |
| `astryx/` | github.com/meta/astryx (README here; source read at commit cloned 19 Dec 2026) | Meta's React and StyleX design system | Since 2.0: the token families and names (`packages/core/src/theme/tokens.stylex.ts`), rem spacing (INV9), the 1.2 type ramp, motion durations and eases, the focus ring, and the press rules (`docs/architecture/press-feedback.md`, `docs/design/user-states.md`, `reduced-motion.md`) in `app/static/css/tokens.css` and `components.css`. Its React components are not used (no React here). |
| `hairline/` | github.com/lucasmarkes/hairline (README only) | 33 interactive isometric line figures, as React components or plain DOM | Nothing yet. It draws figures; it has no layout rules. Candidate for a hero figure on About. |
| `21st/` | github.com/serafimcloud/21st (README here; `apps/web/components/ui` read 19 Dec 2026) | A registry of React, Tailwind and shadcn components | Since 2.0, the look of its primitives redone in plain CSS: the field halo ring on focus, segmented tabs with the chosen item raised, quiet one-edge cards, colour-only transitions. |

Also named, not saved here: the `unslop` writing skill (a plugin on the owner's account). It was applied to the text in `docs/LAYOUT.md` and this file; the app's own strings have not had a full pass yet.

## What was not done

- Hallmark's `sloplint.mjs` was read (it only reads files and, with `--before`, writes `.hallmark/`) and run on 19 Dec 2026: `node sloplint.mjs app/static/index.html --scope app --genre modern-minimal`. 161 FAIL before 2.0, 2 after (see docs/DESIGN.md 2.0). `theme.mjs` was not run.
- The Astryx spacing and token documents sit behind its CLI (`astryx docs tokens`) and were not readable without installing it, so its exact scale is not recorded. Only the base unit of 4 px (`--spacing-4` is 16 px) was confirmed from its core README.
- Hairline's "ten rules" are not in its README. They may be on its docs site; they are not recorded here.
- Two Hallmark Floor rules clash with the approved demo: no italic word inside a roman heading (the demo's "What is *happening?*") and no labels in tracked capitals (the demo's "CONTINUE", "ANSWERED", "EXPLORE"). The demo look is unchanged until the owner decides.

## Refresh

To update a copy, fetch the same raw URL again and replace the file; keep the first comment. The Hallmark files are under `skills/hallmark/` in its repository, `references/` for everything except `SKILL.md`.
