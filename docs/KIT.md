# Kit reference

For: a developer or AI agent who needs to know what `src/kit/` provides. The kit version is in `src/kit/version.js` (2.1.0).

## Touch or leave alone

| In a game | Rule |
| --- | --- |
| `src/content.js`, `src/pictures/`, `src/assets/audio/` | Edit. This is the game. |
| `package.json` `name`, the `<title>` in `index.html` | Edit to name the game |
| `src/kit/`, `scripts/` | Leave alone. A game that needs something new changes the kit (see Changing the kit). |

## What the kit gives

| Area | Where | What |
| --- | --- | --- |
| Engine | `GameShell.jsx`, `gameState.js` | Runs intro, steps, end and replay from `game`. `gameState.js` is the pure reducer, with unit tests. |
| Skeleton | `parts/Frame.jsx` (`StepFrame`), `kit.css` | The one screen: top bar, stage (question and play area as one centred group), guide row, gold button |
| Screens | `screens/Screens.jsx`, `screens/PayScreens.jsx` | `IntroScreen`, `QuestionScreen`, `SceneScreen`, `LearnScreen`, `EndScreen`, `PayScreen`, `CompareScreen` |
| Parts | `parts/Parts.jsx`, `parts/Money.jsx` | `TopBar`, `Question`, `Guide`, `Character`, `AnswerGrid`, `PickCard`, `NoteCard`, `FactGrid`, `PrimaryButton`; `Money` (note or coin), `PriceTag`, `Sum`, `Blocks`, `RemainderRow`, `ResultCards`, `ArtRow` |
| Content rules | `steps.js`, `schema.js` | `LIMITS` and `validateGame(game)` |
| Tokens | `tokens.css`, `kit.css` | One light theme, the tier accent colours, the skeleton sizes |
| Motion | `motion.js`, `motion-provider.jsx`, `payFly.js`, `celebrate.js` | Presets, reduced motion, the Pay travel of the note, the change coin and the item (Web Animations), confetti |
| Character | `character.js`, `credits.js` | Mira, three faces, the CC BY credit line |
| Completion | `completion.js` | `markCompleted`, `isCompleted`: the only thing stored between visits |
| Wording | `strings.js` | Button labels and fixed text |
| Sound settings | `audio/` | Game sounds and music, saved settings, and the host mute (`setMuted`). The top bar has no sound controls. |
| Money | `money.js`, `pay.js` | `inr`, `remainderFor`, `moneyKind`; the right remainder is computed from the wallet and the price |

## Game state

| Phase | Meaning |
| --- | --- |
| `intro` | Intro screen. Play always starts at step 1. |
| `answer` | A question or a pay step waits for a tap |
| `right` | A right answer (one star), or on a pay step a right prediction waiting for Pay (no star yet) |
| `wrong` | A not quite tap on a question without `retry`. No star. |
| `view` | A scene, learn or compare step is shown |
| `paying` | Pay was tapped. The note, the change coin and the item are moving (one star). Taps and the gold button do nothing. |
| `paid` | The result cards are shown, the result line is the question, the button says Compare |
| `end` | End screen. `markCompleted()` runs once. |

A not quite tap on a `retry` question, or a not quite prediction, keeps the phase `answer` and sets `miss`. The compare step earns its star when it opens, so its progress segment and its star arrive together. Close, Replay and refresh return to the intro.

Enter and Space do what the gold button does, unless another button has focus. On windows 600px wide and up the keys 1 to 4 pick an answer, an item or a choice.

## Sounds

Files under `src/assets/audio/` are found by `audio/sounds.js`. The key of `sfx-tap.mp3` is `tap`; `music-main.mp3` stays `music-main`. `audio/events.js` maps event names to keys. Games call `playEvent(name)` from `src/kit/audio/`.

| Event | Sound key | Used for |
| --- | --- | --- |
| `ui.tap` | `tap` | Close |
| `ui.confirm` | `handover` | Play, Continue, Next |
| `ui.select` | `tile-place` | An answer, an item, a prediction |
| `ui.hint` | `hint` | A not quite try that keeps the step open |
| `feedback.right`, `feedback.wrong` | `word-complete`, `word-incorrect` | After an answer or a right prediction |
| `coin.drop` | `jar-fill` | Pay (the paying phase starts) |
| `finish.celebrate` | `all-learned` | End screen |

Other events in `events.js` are kept for other games. `audio.test.js` fails when an event points at a missing file.

## Helpers

| Feature | File | Use |
| --- | --- | --- |
| Host bridge | `bridge.js` | Allowlisted `postMessage` origins (`VITE_ALLOWED_PARENT_ORIGINS`, never `*`); `ready`, `progress`, `complete`; host `init` can mute |
| Analytics | `track.js` | `track()` to `window.gtag`, with the game id. Events: `game_opened`, `game_started`, `step_completed` (`step`, `tries`, `hint_used`, `seconds`), `game_quit`, `game_completed`, `replay_tapped` |
| Tap guard | `tapGuard.js` | Ignores clicks for 400ms after a screen change. `window.__CURIOTELL_TEST__ = true` switches it off (the play check does). |
| Pictures and icons | `pictures.js`, `icons.jsx`, `icon-names.js` | `loadPicture` retries once. Add an icon with `npm run icon:add -- <name>`. |
| Fullscreen and rotate | `fullscreen.js` | Fullscreen request and the rotate overlay |

## Changing the kit

Every game is a copy of the template, so a kit change made in one game exists only there. Change the kit in the template, run `npm run check`, raise `KIT_VERSION` and `package.json` `version`, add a [CHANGELOG](../CHANGELOG.md) entry, then copy the changed `src/kit/`, `scripts/` and `docs/` files into the games that need them.
