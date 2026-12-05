# Checks

For: a developer who runs the checks before shipping, or whose check just failed.

| Command | What it proves | Time |
| --- | --- | --- |
| `npm run lint` | ESLint (including the React hook rules) and the audio type check | 10 s |
| `npm test` | Unit tests: game state (retry, stars, no resume), completion store, money, text helpers, audio, bridge, tracking | 1 s |
| `npm run validate:content` | `src/content.js` obeys the limits and the wording rules | 1 s |
| `npm run validate:self-test` | The validator itself: 51 bad cases fail with their message and pass after the fix, 10 valid edge cases pass. Runs on its own fixture game in `scripts/validate-cases.mjs` | 1 s |
| `npm run check:tokens` | No raw colour outside `src/kit/tokens.css` | 1 s |
| `npm run build:game` | Builds `dist/` | 2 s |
| `npm run check:play` | Plays the game and a fixture game in Chromium and measures every screen | about 30 s |
| `npm run check:game` | Runs content validation, then `check:play` | about 30 s |
| `npm run check` | Lint, unit tests, tokens, content validation, validator self-test, build and `check:play` | about 1 minute |

## check:play

It builds the game and a fixture game (`scripts/play/`), serves them on a free port, and plays them in parallel Chromium contexts:

- The game at 360x640, 390x844 and 1366x768. It reads `src/content.js` and plays every step once. On a question with `retry` it takes a not quite tap, then the right one. Then a Replay, a refresh and Close.
- The game at 360x640 with motion on, and at 390x844 with notch insets (top 47px, bottom 34px).
- The fixture game (every step type and question kind, scenes with three pictures and amounts, a question with 3 facts and 4 options, cards with 2, 3 and 4 options, prices and money up to ₹1,000, a question without retry) at the same sizes.

After every action it waits until nothing moves, then it measures. It fails on page scroll, anything outside the viewport, a child spilling out of its card or zone, clipped text, less than 12px above the top bar or 20px below the button and its ledge (plus insets), overlap between zones, console errors, and these design rules:

- an **empty card** (no words, picture, icon or money) or an **empty guide bubble**;
- a **dead gap**: more than 24px between the question and the play area, or the group not centred (spare height above and below differ by more than 2px);
- the top bar holds anything but the Close button, progress and stars;
- the stars and the filled progress segments differ (game runs).

It also checks the copy and the rules of each game screen against `src/content.js`: the story lines and pictures, the money on a scene, the learn term, the question and guide lines before and after a tap, each card's picture, label and price, neutral borders on unselected cards, a check on the right card, the gold button label, and that only "completed" is stored.

It needs Chromium for Playwright. If it is missing, `check:play` runs `npx playwright install chromium` and goes on. There are no screenshots to review.

To check a new game, run `npm run check:game`. The fixture game does not change.

## Not covered

- Sound is not played. Check it on a device with audio on.
- Real devices: notch insets are simulated by overriding `--sat` and `--sab`. Safari and Firefox are not run.
