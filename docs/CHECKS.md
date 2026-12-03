# Checks

For: a developer or AI agent who runs the checks before shipping, or whose check just failed. Times were measured on one Windows laptop with nothing else running. The motion check samples animations by timing and sometimes fails one or two cases with `no computed transform or opacity change`, even on an idle machine (2 of 3 full runs while this was written). Rerun that animation alone with `MOTION_ONLY=<id>`, for example `MOTION_ONLY=A7 npm run check:motion` (30 to 45 seconds). If it succeeds alone, the failure was timing.

## Run order

| Command | What it runs | Time |
| --- | --- | --- |
| `npm run check` | lint, tokens, validate, self-test, motion, palettes | about 8 minutes |
| `npm run build:game` | Builds the game into `dist/` | 3 seconds |
| `npm run check:flow` | Plays the built game (run the build first) | 12 seconds |
| `npm run check:layout` | The fit grid and the full size matrix | FITTIME |

The browser checks start their own server (`check:layout` on port 4173 and `check:flow` on 4173, `check:motion` on 4174), so those ports must be free. They need the Chromium browser from `npx playwright install chromium`.

## Each check

| Check | Command | What it proves | Time |
| --- | --- | --- | --- |
| Lint | `npm run lint` | The code follows the ESLint rules, including the React hook rules | 7 s |
| Tokens | `npm run check:tokens` | No raw colour (hex, rgb, hsl) outside `tokens.css` and `palettes.js` | 2 s |
| Validate | `npm run validate:content` | `src/content.js` and every sample obey the limits and wording rules | 2 s |
| Self-test | `npm run validate:self-test` | The validator itself: 33 bad examples each fail with their message and pass once fixed, plus 8 valid edge cases | 2 s |
| Motion | `npm run check:motion` | Every animation moves what it should, at 390x844 and 1280x720, light and dark, tiers 1 to 3, and input is never blocked | about 6 min |
| Palettes | `npm run check:palettes` | Every palette, light and dark, tiers 1 to 3, meets the contrast rules, and the default palette is unchanged | about 2 min |
| Flow | `npm run check:flow` | The built game plays intro, steps and end in the order of `content.js`. Scene and learn steps never change progress or stars. Only question steps send `step_completed`. Replay and Close work. | 12 s |
| Layout | `npm run check:layout` | At 12 sizes, light and dark, all tiers, characters, kinds and phases: no scroll, nothing outside the screen, no overlap (the fit rule below), buttons 44px or more, answer tiles 48px or more, text size floors, no clipped text, line limits, one gold button, one column edges, no banned words, no console errors | about 3 minutes per size, about 28 minutes for all nine (1044 pages per size) |

## Layout in parts

The full run can run out of memory on a small machine (errors such as `ERR_INSUFFICIENT_RESOURCES` or `Fatal process out of memory`). Run one size at a time with 2 workers, which is how the times above were measured:

```
LAYOUT_WORKERS=2 LAYOUT_SIZES=375x667 npm run check:layout
```

The sizes are 360x640, 375x667, 390x844, 600x960, 700x1000, 768x1024, 820x1180, 1024x768, 1280x720, 1366x768, 1536x730 and 1920x1080. The full run passes only when all twelve pass.

| Switch | Effect |
| --- | --- |
| `LAYOUT_SIZES=375x667,390x844` | Only these sizes |
| `LAYOUT_PALETTE=candy` | Run with one palette (default: none, the slate look) |
| `LAYOUT_THEMES=dark` | Only this theme |
| `LAYOUT_SAMPLES=plan-long,edge-65` | Only these question samples |
| `LAYOUT_QUICK=1` | Fewer cases, used for negative tests |
| `LAYOUT_WORKERS=2` | Number of parallel pages (default 4). Lower it if memory runs out. |

Palette switches: `PALETTE_ONLY=candy,space`, `PALETTE_QUICK=1` (tier 2 only, one size) and `PALETTE_WORKERS=2`. Motion switch: `MOTION_ONLY=A8` runs one animation.

## The fit check

`npm run check:layout` runs one generic rule over every question screen: `measureFit` in `src/kit/fit.js`. It is the same function the density hook uses to choose a level (see Density in [DESIGN-RULES.md](DESIGN-RULES.md)), so the screen and the check cannot disagree.

| Rule | Fails when |
| --- | --- |
| Overlap | Any two of these blocks overlap by more than 0px on both axes: type chip, dialogue, note card, every answer tile, hint cloud (an invisible reserved copy counts before an answer), Continue. Tiles side by side in a 2 by 2 grid are fine. |
| Clear space | Less than 8px between dialogue and note card, note card (or dialogue) and the first tile row, one tile row and the next, or the last tile row and the hint cloud (or Continue when there is no cloud) |
| Viewport | A block lies outside the viewport |
| Clipping | A container with `overflow: hidden` or `clip` holds content it cuts off (`scrollHeight` more than `clientHeight` plus 1). Visually hidden text and the dashed missing picture box are ignored. |
| Alignment | The answers area does not use `safe center` |
| Level | The density level is higher than needed (the level below it fits), or a value is below a floor: tiles 48px, note rows 36px, text 14px |

The fit grid has two parts. Full: tier 3, light, slate, all 20 question samples, the 3 kinds (amount, cards, list) and 3 phases (answer, right, not quite) at all 12 sizes, 2160 pages. Reduced: tier 1, tier 2, dark and each of the 4 other palettes on the samples facts3, plan-long, plan-max, worst, worst4 and t1-90, kinds amount and cards, all 3 phases, at 375x667, 390x844, 768x1024 and 1280x720, 1008 pages. Pages run in 4 parallel workers. Each failure names the size, sample, kind, phase and both blocks, for example `[1280x720 facts3 amount wrong] note card overlaps answer tile 1 by 30px`.

| Switch | Effect |
| --- | --- |
| `LAYOUT_FIT=0` | Skip the fit grid |
| `LAYOUT_FIT=only` | Run only the fit grid |
| `LAYOUT_PORT=4180` | Use another port for the check's own server (default 4173) |

## What a failure looks like

| Check | Message | Meaning and fix |
| --- | --- | --- |
| Validate | `Step 4: question is 112 characters (limit 90). Put the setup in a scene step before it and keep only the question here.` followed by `1 content problem. Fix them in src/content.js or src/preview/samples.js.` | Fix the named step in `content.js`. Exit code 1. |
| Self-test | `Validator self-test: 1 case(s) did not behave. See the table.` | A change to `schema.js` or `steps.js` broke a limit. Fix the kit. |
| Tokens | `Raw color values found: src/foo.css` | Replace the colour with a token |
| Lint | ESLint lists `file`, `line:column`, the problem and the rule name | Fix the line |
| Flow | `Error: step 3: scene changed the progress (...)` or `game_opened did not fire exactly once` | The shell's step order or events broke. Check you built first. |
| Motion | `Motion check failed. See shots/motion-summary.csv. Failed cases: 2` | The CSV row names the animation id (A1 to B4), size, theme and tier. Rerun that id alone (see the top of this file) before you change code. Two failures in the same case in a row are real. |
| Palettes | `palette candy light: text "Continue" (span) #... on #... is 1.06:1, needs 4.5:1` then `Palette check FAILED: N problems (first 40 shown). See shots/palette-summary.csv` | Move the named anchor in `palettes.js` by the smallest amount that reaches the ratio |
| Layout | A table of lines such as `Continue is 380px wide, expected the 640px column \| intro amount normal 1280x720`, then `Layout check FAILED: 64 of 80 pages. See shots/layout-summary.csv` | The line names the problem, the screen and the size. Screenshots of failed pages are in `shots/` (`FAIL-<screen>-...png`). |

Failures in a game are almost always content: a long label that wraps to 3 lines, four chips that need 3 rows, or a missing picture. Fix the content first. A failure in every game points to the kit.

## Negative tests

A check that cannot fail proves nothing. Each sabotage switch breaks the page on purpose, and the check must then fail with exit code 1.

| Command | Must fail because |
| --- | --- |
| `LAYOUT_QUICK=1 LAYOUT_SABOTAGE=gap0 npm run check:layout` | The gap between answers is set to 0 |
| `LAYOUT_QUICK=1 LAYOUT_SABOTAGE=continue-narrow npm run check:layout` | Continue is narrower than the column |
| `LAYOUT_QUICK=1 LAYOUT_SIZES=1280x720 LAYOUT_SAMPLES=facts3 LAYOUT_SABOTAGE=density-off npm run check:layout` | The density levels are switched off, so answer tiles overlap the hint cloud and Continue |
| `... LAYOUT_SABOTAGE=tile-min-140 ...` | Answer tiles are 140px high |
| `... LAYOUT_SABOTAGE=cloud-200 ...` | The hint cloud is 200px high |
| `... LAYOUT_SABOTAGE=row-under-floor ...` | Note card rows are 30px high, under the 36px floor |
| `... LAYOUT_SABOTAGE=center-overflow ...` | The answers area uses plain `center` |
| `... LAYOUT_SABOTAGE=center-overflow-dense-off ...` | Plain `center` and no density levels, so the note card overlaps the first tile |
| `LAYOUT_SABOTAGE=ink-equals-page npm run check:palettes` | The text colour equals the page colour |
| `VALIDATE_BAD=question-112 npm run validate:content` | One deliberately bad example goes through the real command |

`LAYOUT_SABOTAGE` accepts any name in the `SABOTAGE` table of `scripts/check-layout.mjs` (an unknown name prints the list). For palettes the names are `ink-equals-page`, `muted-near-surface`, `notcorrect-equals-surface`, `correct-equals-surface`, `gold-ink-equals-gold`, `dark-ink-equals-page` and `tier-icon-low`. `VALIDATE_BAD=<name>` takes a case name from `scripts/validate-cases.mjs`, and `VALIDATE_FIXED=1` runs its fixed version, which must succeed.

## Known findings in the default palette

`check:palettes` prints two findings in `slate` dark that are listed, not failed, with a floor so they can never get worse: the disabled Continue label (4.41:1) and the credit line on the end screen (3.83:1). Fixing them would change the default look, so they stay until the kit owner decides to.

## Generated files

| Path | From |
| --- | --- |
| `shots/` | Screenshots and the `*-summary.csv` files of the browser checks. Not committed. |
| `dist/` | `npm run build:game`. Not committed. |
| `docs/copy-review.csv`, `docs/copy-review.md` | `npm run copy:export`. Not committed. |
