# Checks

For: a developer who runs the checks before shipping, or whose check just failed.

| Command | What it proves | Time |
| --- | --- | --- |
| `npm run lint` | ESLint (including the React hook rules) and the audio type check | 10 s |
| `npm test` | Unit tests: game state (retry, pay, stars, no resume), completion store, money, text helpers, audio, bridge, tracking | 1 s |
| `npm run validate:content` | `src/content.js` obeys the limits and the wording rules | 1 s |
| `npm run validate:self-test` | The validator itself: 78 bad cases fail with their message and pass after the fix, 14 valid edge cases pass. Runs on its own fixture game in `scripts/validate-cases.mjs` | 1 s |
| `npm run check:tokens` | No raw colour outside `src/kit/tokens.css` | 1 s |
| `npm run build:game` | Builds `dist/` | 2 s |
| `npm run check:play` | Plays the game and a fixture game in Chromium and measures every screen | about 45 s |
| `npm run check` | All of the above, in that order | about 1 minute |

## check:play

It builds the game and a fixture game (`scripts/play/`), serves them on a free port, and plays them in parallel Chromium contexts:

- The game at 360x640, 390x844 and 1366x768. It reads `src/content.js` and plays every step once for each item of the pay step. On the question it takes a not quite tap, then the right one. On the pay step it picks the other item first and switches, takes a not quite choice, a right choice, Pay and Compare. Then a Replay, a refresh and Close.
- The game at 360x640 with motion on (the Pay travel is timed and sampled: the ₹10 note must be flying, then gone) and at 390x844 with notch insets (top 47px, bottom 34px).
- The fixture game (every step type and question kind, a story with three pictures, a question with 3 facts and 4 options, cards with 2, 3 and 4 options, pay and compare) at the same sizes.

After every action it waits until nothing moves, then it measures. It fails on page scroll, anything outside the viewport, a child spilling out of its card or zone, clipped text, less than 12px above the top bar or 20px below the button and its ledge (plus insets), overlap between zones, console errors, and these design rules:

- an **empty card** (no words, picture, icon or money) or an **empty guide bubble**;
- a **dead gap**: more than 24px between the question and the play area, or the group not centred (spare height above and below differ by more than 2px);
- the top bar holds anything but the Close button, progress and stars;
- the stars and the filled progress segments differ (game runs);
- a removed part is back (price dots, coin tray, picked-item row, Change button).

It also checks the copy and the rules of each game screen against `src/content.js`: the story lines and pictures, the learn term, the question and guide lines before and after a tap, neutral against accent borders, the picture sum (note, minus, item, equals, ?), the choices, the block bar only after a not quite choice with `price` of 10 shaded, the choices not moving when it appears, the ? becoming the change coin, one post on Pay, the cards and sum gone after Pay, the two result cards, the result question, equal and aligned compare cards, and that only "completed" is stored.

It needs Chromium for Playwright. If it is missing, `check:play` runs `npx playwright install chromium` and goes on. There are no screenshots to review.

To check a new game, change `src/content.js` and run `npm run check:play`. The fixture game does not change.

## Not covered

- Sound is not played. Check it on a device with audio on.
- Real devices: notch insets are simulated by overriding `--sat` and `--sab`. Safari and Firefox are not run.
