# Design rules

For: anyone who reviews a screen or changes the kit. `npm run check:play` measures many of these on every screen.

## Design principles

Check every screen of every game against these ten before it is done. They come first because the rules further down say how a screen is built, not whether it teaches.

1. **Everything on screen either teaches the idea or can be tapped.** Otherwise remove it. No decoration that neither teaches nor can be tapped.
2. **Show money with the fewest pieces.** A note from ₹10 up, a coin below that. Never rows of ₹1 coins. Use the one `Money` part.
3. **Every screen makes sense and explains enough on its own.** It tells the child what is happening, what to do and, after a tap, why. The guide bubble is never empty: before a tap it says what to do, after a tap it says why. Every question, scene and learn step has a guide line.
4. **Set up the situation before the first question:** who, what is needed, and the numbers the question uses.
5. **One idea per screen.** Do not repeat the same fact in two places.
6. **Helping aids appear only after a not quite answer.** A hint, a count or a picture that gives the answer away waits until it is needed.
7. **A feedback state shows only the feedback.** No leftover controls, empty containers or loose boxes.
8. **Keep related things together.** The question and the play area sit together, and spare height goes evenly above and below that group.
9. **Selected, unselected and disabled states look clearly different.** Unselected: neutral border. Right: ok border and a check. Not quite: a lightbulb. Disabled: dimmed.
10. **A screen is done only if its pictures and words make sense to a child of the age group without an adult explaining.** Read it as that child would. Things the child must tell apart look different in shape and colour. Things that are the same look identical.

How `check:play` backs them: it fails on an empty card (principles 1 and 7), an empty guide bubble (3), a dead gap or an uncentred question and play group (8), a progress segment that does not match the stars, and the return of removed decoration (price dots, a coin tray; principles 1 and 2). The rest is checked by reading each screen against the list.

## The skeleton

One centred column, 640px at most, the same on phone, tablet and laptop. Top to bottom, on question, scene and learn:

| Zone | Rule |
| --- | --- |
| a. Top bar | Close, progress, stars. 44px button. |
| b. Question | Large centred text across the whole column. No bubble, no character, no chip. Scene and learn text goes here. Other texts of the step are drawn invisibly in the same cell, so the zone never changes height. |
| c. Play area | Directly under the question, as tall as its content. Pictures are the hero. The question and the play area form one group (the stage) that is centred in the height that is left, so there is no dead gap between them, also on tall screens. When the group changes height it glides to its new place. |
| d. Guide row | The character with the guide bubble beside it, directly above the button. The bubble is never empty: what to do before a tap, why after it. Its height is reserved by the longest bubble. The face follows the verdict. |
| e. Gold button | One per screen. |

Spacing: 12px between zones, at least 12px above the top bar and 20px below the button and its 5px ledge (the kit uses 26px), plus the safe-area insets (`viewport-fit=cover`), also on short screens. Sizes scale with the viewport height inside `clamp()` (`--q-size`, `--char`, `--btn-h`, `--pic` in `kit.css`). There is no density or fit code.

## Rules that always hold

| Rule | Number |
| --- | --- |
| No scrolling, nothing outside the viewport, nothing spilling out of its card | 0 |
| Buttons and answers | 44px or more. A tile is 56px when there is room. |
| Text | Never clipped. Question text 20px or more, other text 14px or more. |
| Colour is never the only signal | A right answer shows check-circle, a not quite answer a lightbulb, with text. |
| Contrast | Text 4.5:1 (3:1 for bold text of 24px and up), icons 3:1 |
| One gold button, tap then know | One gold action per screen. A tap gives the verdict at once, with no submit step. |
| Tokens only | Raw colours live in `src/kit/tokens.css`. Every other file reads tokens (`npm run check:tokens`). |
| Friendly wording | See [AUTHORING.md](AUTHORING.md). |
| Reduced motion | Animations are skipped. |

## Money

One `Money` part draws a note (₹10 and up) or a coin (below ₹10) with its value, from tokens (`--note-fill`, `--note-edge`, `--note-ink`, the gold tokens). An amount goes up to ₹1,000, which prints as ₹1,000 with Indian digit grouping. A note grows wider to fit four digits, and a row of three pictures or amounts, one of them ₹1,000, still fits a 360px phone. A price is a `PriceTag`, a large ₹ amount on a tag, with no dots. Three cards in a row use a smaller tag so ₹1,000 fits.

## Tiers

Tier 1 orange (6 to 8), tier 2 blue (8 to 11), tier 3 magenta (11 to 15). The tier sets `--tier`, `--tier-light` and `--tier-dark` through `data-tier`. Everything else is one light theme.
