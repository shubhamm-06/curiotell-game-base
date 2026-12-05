# Kit reference

For: a developer or AI agent who needs to know what `src/kit/` provides. The kit version is in `src/kit/version.js` (3.1.0).

## Touch or leave alone

| In a game | Rule |
| --- | --- |
| `src/content.js`, `src/pictures/`, `src/assets/audio/` | Edit. This is the game. |
| `package.json` `name`, the `<title>` in `index.html` | Edit to name the game |
| `src/kit/audio/events.js` | The only kit file a game may edit, and only to map sounds. Keep every event the kit plays mapped. |
| The rest of `src/kit/`, `scripts/` | Leave alone. A game that needs something new changes the base project (see Changing the kit). |

## What the kit gives

| Area | Where | What |
| --- | --- | --- |
| Engine | `GameShell.jsx`, `gameState.js` | Runs intro, steps, end and replay from `game`. `gameState.js` is the pure reducer, with unit tests. |
| Skeleton | `parts/Frame.jsx` (`StepFrame`), `kit.css` | The one screen: top bar, stage (question and play area as one centred group), guide row, gold button |
| Screens | `screens/Screens.jsx` | `IntroScreen`, `QuestionScreen`, `SceneScreen`, `LearnScreen`, `EndScreen` |
| Parts | `parts/Parts.jsx`, `parts/Money.jsx` | `TopBar`, `Question`, `Guide`, `Character`, `AnswerGrid`, `PickCard`, `NoteCard`, `FactGrid`, `TermCard`, `ExampleCard`, `PrimaryButton`; `Money` (note or coin), `PriceTag`, `ArtRow` |
| Content rules | `steps.js`, `schema.js` | `LIMITS`, the step helpers and `validateGame(game)` |
| Tokens | `tokens.css`, `kit.css` | One light theme, the tier accent colours, the skeleton sizes |
| Motion | `motion.js`, `motion-provider.jsx`, `celebrate.js` | Presets, reduced motion, confetti |
| Character | `character.js`, `credits.js` | Mira, three faces, the CC BY credit line |
| Completion | `completion.js` | `markCompleted`, `isCompleted`: the only thing stored between visits |
| Wording | `strings.js` | Button labels and fixed text |
| Sound settings | `audio/` | Game sounds and music, saved settings, and the host mute (`setMuted`). The top bar has no sound controls. |
| Money | `money.js` | `inr` (Indian grouping, ₹1,000), `moneyKind` (a note from ₹10 up, a coin below) |

## Game state

| Phase | Meaning |
| --- | --- |
| `intro` | Intro screen. Play always starts at step 1. |
| `answer` | A question waits for a tap |
| `right` | A right answer (one star) |
| `wrong` | A not quite tap on a question without `retry`. No star. |
| `view` | A scene or learn step is shown |
| `end` | End screen. `markCompleted()` runs once. |

A not quite tap on a `retry` question keeps the phase `answer` and sets `miss`. Close, Replay and refresh return to the intro.

Enter and Space do what the gold button does, unless another button has focus. Escape closes. On windows 600px wide and up the keys 1 to 4 pick an answer.

## Sounds

Files under `src/assets/audio/` are found by `audio/sounds.js`. The key of `sfx-tap.mp3` is `tap`; `music-main.mp3` stays `music-main`. `audio/events.js` maps event names to keys. Games call `playEvent(name)` from `src/kit/audio/`. To add a sound, drop `sfx-<name>.mp3` or `.wav` into the folder and add one line to `events.js`.

| Event | Sound key | Used for |
| --- | --- | --- |
| `ui.tap` | `tap` | Close |
| `ui.confirm` | `handover` | Play, Continue, Next, Got it, Replay |
| `ui.select` | `tile-place` | An answer |
| `ui.hint` | `hint` | A not quite try that keeps a retry question open |
| `feedback.right`, `feedback.wrong` | `word-complete`, `word-incorrect` | After an answer |
| `finish.celebrate` | `all-learned` | End screen |
| `ui.open`, `feedback.notFit`, `coin.drop` | `open`, `wrong-answer`, `jar-fill` | Not played by the kit. Free for a game to use. |

`audio.test.js` fails when an event points at a missing file, and when a sound file is used by no event unless it is listed in `ALLOWED_UNUSED` (now empty). Every file in the folder is loaded when the game starts, so delete a sound the game does not use.

## Helpers

| Feature | File | Use |
| --- | --- | --- |
| Host bridge | `bridge.js` | Allowlisted `postMessage` origins (`VITE_ALLOWED_PARENT_ORIGINS`, never `*`); `ready`, `progress`, `complete`; host `init` can mute |
| Analytics | `track.js` | `track()` to `window.gtag`, with the game id. Events: `game_opened`, `game_started`, `step_completed` (`step`, `tries`, `hint_used`, `seconds`), `game_quit`, `game_completed`, `replay_tapped` |
| Tap guard | `tapGuard.js` | Ignores clicks for 400ms after a screen change. `window.__CURIOTELL_TEST__ = true` switches it off (the play check does). |
| Pictures and icons | `pictures.js`, `icons.jsx`, `icon-names.js` | `loadPicture` retries once. Add an icon with `npm run icon:add -- <name>`. |
| Fullscreen and rotate | `fullscreen.js` | Fullscreen request and the rotate overlay |

## Changing the kit

Every game is a copy of the base, so a kit change made in one game exists only there. Change the kit in the base project, run `npm run check`, raise `KIT_VERSION` and `package.json` `version`, add a [CHANGELOG](../CHANGELOG.md) entry, then copy the changed `src/kit/`, `scripts/` and `docs/` files into the games that need them.

## Adding a new step type

Touch these files, in this order. Keep it to one screen on the one skeleton.

1. `src/kit/steps.js`: `stepType` (name the type), `isProgressStep` (does it earn a star?), and any new `LIMITS`.
2. `src/kit/schema.js`: the zod shape for the step, the choice of schema in `validateSteps`, and `FIELD_NAMES` for readable messages.
3. `src/kit/screens/Screens.jsx`: the screen, built on `StepFrame`. New small parts go in `parts/Parts.jsx`, styles in `kit.css`, colours in `tokens.css`.
4. `src/kit/GameShell.jsx`: render the screen, preload its pictures, and handle its keys if it has any.
5. `src/kit/gameState.js`: `phaseFor`, `answeredIn`, and a reducer action only if the step needs a phase of its own.
6. `src/kit/strings.js` for fixed labels. The icon on the gold button comes from `LEFT_ICON` or `RIGHT_ICON` in `parts/Parts.jsx`.
7. Tests: `gameState.test.js` and the fixture steps in `testGame.js`.
8. Scripts: bad cases in `scripts/validate-cases.mjs`, rows in `scripts/copy-export.mjs`, a player for the step in `scripts/check-play.mjs`, and a step in `scripts/play/fixture-game.js`.
9. Docs: [AUTHORING.md](AUTHORING.md) and [CHECKS.md](CHECKS.md). Then raise `KIT_VERSION` and add a CHANGELOG entry.
