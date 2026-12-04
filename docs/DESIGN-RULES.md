# Design rules

For: anyone who reviews a screen or changes the kit. These rules always hold. `npm run check:layout` and `npm run check:palettes` enforce most of them (see [CHECKS.md](CHECKS.md)).

## Rules that always hold

| Rule | What it means | Number |
| --- | --- | --- |
| No scrolling | No screen scrolls, at any supported size, theme, tier or palette. Nothing sits outside the viewport. | 0 scrollbars |
| Tap targets | Every button is large enough to tap. Answer tiles are bigger. | Buttons 44px or more, answer tiles 48px or more (the designed values are larger, see Density) |
| Text sizes | Question text is never small. Everything else has a floor. | Question text 18px or more, tile labels 16px or more, any other text 14px or more |
| No clipped text | Text is never cut, ellipsised or hidden. A limit is a validation error, not a cut. | 0 clipped or ellipsised text |
| Colour is never the only signal | Right and not quite also use an icon (check-circle or lightbulb) and a line of text. | 2 signals besides colour |
| Contrast | Text against its background. Icons and badges. | Text 4.5:1 (3:1 for bold text of 24px and up), icons 3:1 |
| One gold button | One gold action per screen: Play, Start, Next, Got it, Continue or Replay. | 1 |
| Tap then know | Tapping an answer gives the verdict at once. There is no submit step. Answers lock after the tap. | 1 tap |
| Tokens only | Raw colours (hex, rgb, hsl) live in `src/kit/tokens.css` and `src/kit/palettes.js` only. Every other file reads tokens. | `npm run check:tokens` |
| Friendly wording | Learner-facing text never uses the banned words. See [AUTHORING.md](AUTHORING.md). | |
| One column | Every zone of a screen sits in one centered column and shares its left and right edges. | Column 640px at most |
| No overlap | On a question screen no two blocks overlap (type chip, dialogue, note card, every answer tile, hint cloud, Continue), and the vertical stack keeps clear space between them. | 0px overlap, 8px clear space |
| No centre overflow | The answers area uses `align-items: safe center`. Content that does not fit stays anchored at the top. Plain `center` would push it up over the note card. | `.answers-area` |

## Size matrix

Every layout check runs each size below, light and dark.

| Size | Device kind |
| --- | --- |
| 360x640 | Short phone (the tightest case) |
| 375x667 | Small phone |
| 390x844 | Phone |
| 600x960 | Narrow tablet (the tablet layout starts at 600px wide) |
| 700x1000 | Tablet |
| 768x1024 | Tablet |
| 820x1180 | Tablet |
| 1024x768 | Landscape tablet |
| 1280x720 | Desktop window |
| 1366x768 | Laptop |
| 1536x730 | Wide desktop window |
| 1920x1080 | Full HD desktop |

## Layout values

| Value | Phone (under 600px wide) | Tablet (600px wide and up) |
| --- | --- | --- |
| Column | Viewport minus 24px on each side | 640px at most, centered |
| Gutter | 24px | 32px from 600px, 48px from 768px, 64px from 1024px |
| Character | 88px short, 64px medium, 56px long | 96px (80px under 800px tall) |
| Speech bubble | Length class sets text size, padding 10px 14px | Fills the row beside the character, two lines reserved |
| Answers | One column | One column for 2 or 3 options, 2 by 2 for 4 |
| Tile minimum height | 64px (56px under 700px tall) | 72px (64px under 800px tall) |
| Tile gap | 12px (11px at 375x667) | 16px (12px under 800px tall) |
| Hint slot | 108px (70px under 700px tall) | 108px (92px under 800px tall) |
| Gold button | 58px tall (44px under 700px tall), full column width | 64px (56px under 800px tall), full column width |

Question text size by length:

| Class | Length | Font | Phone | Tablet |
| --- | --- | --- | --- | --- |
| short | up to 40 characters | Baloo 2 extra bold | 24px | 24px |
| medium | 41 to 65 | Baloo 2 extra bold | 20px | 24px |
| long | 66 to 90 | Nunito 800 | 18px | 20px |

Lines allowed on a 375px or 390px phone: short 3, medium 3, long 4.

Under 700px tall on a phone, and under 800px tall from 600px wide, the kit uses its compact values from `kit.css`. A question with four options and a note card is "dense" and tightens its spacing further. Prefer three options when a question has facts.

## Density

A question screen is measured after it renders and packs itself as loosely as it can. The level is written to `main[data-density]` by one hook, `useDensity` in `src/kit/density.js`, and shown next to the size control in the Playground. `kit.css` turns the level into working values (`--d-*`) that the parts read with the designed value as the fallback. A level never makes anything larger than the designed value.

How a level is chosen:

- The screen starts at level 0 and goes up one level at a time until the fit rule in `src/kit/fit.js` finds no problem, or level 3 is reached.
- A new screen, step, content or viewport size starts again at 0. A phase change inside a step (answer, right, not quite) only re-checks from the current level, so a level never steps down inside a step and nothing flickers.
- The rule is measured with entrance animations switched off, and a level change is never animated. Everything runs before the browser paints, from a resize, a DOM change or a font load. There are no timers.
- Before an answer, the hint slot holds an invisible copy of the longer feedback line. The slot has the size of the cloud, so the level is the same in every phase and tapping an answer never resizes the screen.

| Value | Level 0 (designed) | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- | --- |
| Tile gap | 12px (16px tablet) | 10px at most | 10px at most | 8px at most |
| Stack gaps (chip, dialogue, note card, answers) | designed | 75% | 60% | 50% |
| Dialogue to note card | 12px | 10px | 8px | 8px |
| Answer tile minimum height | 64px or 72px | designed | 52px at most | 48px |
| Picture card minimum height (phone, tablet) | designed | designed | 60px, 120px at most | 52px, 96px at most |
| Note card row, phone | 44px (36px under 700px tall) | designed | 40px (chip 26, label 14, amount 19) | 36px (chip 24, icon 14, label 14, amount 18) |
| Note card row, tablet and desktop | 52px (chip 32, label 16, amount 24) | 48px (chip 30, amount 22) | 44px (chip 28, label 15, amount 20) | 40px (chip 26, label 14, amount 19) |
| Bubble padding (vertical) | designed | designed | 10px at most | 8px at most |
| Character | designed | designed | 72px at most | 64px at most |
| Header height | designed | designed | 64px at most | 56px at most |
| Hint slot | designed | 88px at most | 72px at most | 56px at most, cloud padding 4px, text 14px |

Floors that no level goes below: answer tiles 48px (never under 44px), question text 18px, every other text 14px, note card rows 36px, amounts never wrap or truncate, 8px of clear space between stacked blocks. If level 3 cannot fit a combination, the layout check lists it with the missing pixels. Fix the content (a shorter question, fewer facts, shorter labels). Do not lower a floor and do not scroll.

## Answer tiles

| Part | Rule |
| --- | --- |
| Label | Centered, at most 2 lines, never cut. Amount 22px Baloo 2, list 20px Nunito (18px on phones), cards 18px. |
| Shape | Radius 20px, 2px border, hard ledge shadow |
| Icon chip (optional) | 44px chip at the left, 28px icon. If one option has an icon, every option has one. |
| Badge | check-circle or lightbulb, 28px, at the right, only after the answer |
| States | default, picked, correct, not quite, dimmed. Dimmed stays readable and is never faded with opacity. |

## Facts

| Size class | Row minimum | Icon chip and icon | Label | Amount |
| --- | ---: | --- | ---: | ---: |
| Phone, height 700px or more | 44px | 28px and 16px | 15px | 20px |
| Short phone, height under 700px | 36px | 24px and 14px | 14px | 18px |
| Tablet, width 600px or more | 52px | 32px and 18px | 16px | 24px |

The card aligns with the answer column. It sits 12px below the dialogue and uses the existing answer-area spacing below. Labels may wrap; amounts stay on one line. Text uses the muted token and amounts use ink with tabular numerals.

| What | Rule |
| --- | --- |
| Count | 1 to 3 per screen, label 16 characters, value 10 |
| Question screen | One full-column note card, 2px border and 4px bottom ledge, 14px radius, 4px 12px padding. Description-list rows use dotted separators and tier-tinted icon chips. |
| Scene screen | Cards: label 14px, value Baloo 2 26px. 1 or 2 in a row, 3 in a 2 by 2 grid. |

## Feedback (the hint cloud)

| Rule | Detail |
| --- | --- |
| Slot | Reserved above Continue, so answers never jump. Before an answer it holds an invisible copy of the longer feedback line, so the slot already has the height of the cloud. |
| Content | An icon (check-circle for right, lightbulb for not quite) and one line of 80 characters at most |
| Wording | Encouraging. Never the banned words. |
| Live region | The slot has `role="status"` and `aria-live="polite"` |

## Tiers

| Tier | Ages | Colour token |
| --- | --- | --- |
| 1 | 6 to 8 | Orange (`--tier` from the tier 1 anchor) |
| 2 | 8 to 11 | Blue |
| 3 | 11 to 15 | Magenta |

A game sets one tier. The tier colours the bubble edge, tiles, chips, progress and buttons through `--tier`, `--tier-light` and `--tier-dark`. Components never use a tier colour directly.

## Palettes

| Rule | Detail |
| --- | --- |
| Choice | One palette per game: `palette` in `src/content.js`. Default `slate`. |
| Registry | `src/kit/palettes.js`. A palette is twelve anchors for light and for dark: `page`, `surface`, `line`, `ink`, `muted`, `tier1`, `tier2`, `tier3`, `gold`, `goldLedge`, `correct`, `notCorrect`. |
| Derived colours | Every other colour is derived from the anchors in `tokens.css`. Never add a derived colour to a palette. |
| Adding one | One new entry in `PALETTES`, then `npm run check:palettes` |
| Slate | The default. Its values are a regression fixture in `scripts/palette-baseline.json`. Do not change them without updating the fixture on purpose. |
| Theme | `light` or `dark`. `space` suggests dark and never forces it. |
| Layout | Never depends on the palette |

Palettes: `slate` (Soft Slate), `candy` (Candy Pop), `jungle` (Jungle Quest), `ocean` (Ocean Splash), `space` (Space Arcade).

## Motion

| Rule | Detail |
| --- | --- |
| One home | All timings, springs, easing and variants live in `src/kit/motion.js` |
| Properties | Animate transform and opacity only |
| Size | Rotation 8 degrees or less, movement 16px or less (the end screen trophy drop is the exception) |
| Loops | At most one loop on a screen. The end screen has none. |
| No flashing | No flashing, screen shake or parallax |
| Input | Tapping and Continue work while an animation runs |
| Reduced motion | Movement and confetti are removed. The end screen trophy and stars fade in. Production follows the OS setting. |
| Confetti | One lazy canvas in `src/kit/celebrate.js`, colours from the gold and correct tokens |
| Preview | `?motion=full`, `?motion=reduced` or `?motion=off` in development only |

## Decoration

Every shape on screen carries information or frames content: tiles, chips, badges, the progress bar, the speech bubble and its tail, the hint cloud (it shows a verdict) and circular frames around an avatar or the trophy. Do not add shapes that carry nothing, such as blobs, blurred coloured circles or floating background shapes.
