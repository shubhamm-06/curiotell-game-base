# Kit reference

For: a developer or AI agent who needs to know what the kit in `src/kit/` provides, what a game may touch and how to change the kit. The kit version is in `src/kit/version.js` and the Playground heading.

## Touch or leave alone

| In a game | Rule |
| --- | --- |
| `src/content.js` | Edit. This is the game. |
| `package.json` `name`, `index.html`, `preview.html`, `game.html` titles | Edit to name the game (see [NEW-GAME.md](NEW-GAME.md)) |
| `src/pictures/` | Add the pictures the game uses (see [ASSETS.md](ASSETS.md)) |
| `src/kit/` | Leave alone. Never edit it in a game. |
| `src/preview/`, `scripts/` | Leave alone. They read the kit and `src/content.js`. |

A game that needs something the kit does not do changes the kit in the base project and ports the change. See "Changing the kit".

## What the kit gives

| Area | Where | What |
| --- | --- | --- |
| Game engine | `GameShell.jsx` | Runs intro, steps, end and replay from `game` in `src/content.js` |
| Screens | `screens/Screens.jsx` | `IntroScreen`, `QuestionScreen`, `SceneScreen`, `LearnScreen`, `EndScreen` |
| Parts | `parts/Parts.jsx` | Top bar, progress, stars, chips, bubble, answer tiles, hint cloud, gold button |
| Content rules | `steps.js`, `schema.js` | `LIMITS` (every limit in one place) and `validateGame(game)` |
| Tokens | `tokens.css`, `kit.css` | Colours, tier colours, spacing and tablet variables |
| Palettes | `palettes.js`, `palette.js` | Five palettes, `applyPalette(id)` |
| Motion | `motion.js`, `motion-provider.jsx`, `celebrate.js` | Presets, reduced motion, confetti |
| Characters | `character.js`, `credits.js` | Six characters, three faces, the CC BY credit line |
| Pictures and icons | `pictures.js`, `icons.jsx`, `icon-names.js` | Picture lookup, Phosphor icon registry |
| Wording | `strings.js` | Button labels and fixed text: Play, Replay, Continue, Start, Next, Got it, Level complete |
| Fit and density | `fit.js`, `density.js` | The fit rule for a question screen and the hook that sets `main[data-density]` (0 to 3). See Density in [DESIGN-RULES.md](DESIGN-RULES.md). |

## Screens

| Screen | Props | Shows |
| --- | --- | --- |
| `IntroScreen` | `title`, `ageLabel`, `meta`, `illustration`, `onPlay` | Title, age label, picture, Play |
| `QuestionScreen` | `question`, `index`, `total`, `stars`, `phase`, `tapped`, `onPick`, `onContinue`, `onClose`, `faces` | Chip, character and bubble, note card, answers, hint cloud, Continue |
| `SceneScreen` | `lines`, `facts`, `index`, `total`, `stars`, `first`, `onContinue`, `onClose`, `faces` | Character with 1 or 2 bubbles, fact cards, Start or Next |
| `LearnScreen` | `term`, `text`, `example`, `index`, `total`, `stars`, `onContinue`, `onClose`, `faces` | "New word" chip, definition, optional example, Got it |
| `EndScreen` | `stars`, `total`, `line`, `onReplay`, `onNext` | Trophy, stars, end line, Replay, the character credit line |

## Parts

| Part | Props | Role |
| --- | --- | --- |
| `TopBar` | `total`, `current`, `stars`, `onClose` | Close, progress, star count |
| `ProgressSegments` | `total`, `current` | Progress, announced to screen readers |
| `StarCounter` | `count` | Accessible star count |
| `TypeChip`, `Pill` | `children` | Non-interactive labels |
| `Character` | `expression`, `faces`, `size`, `className` | `ask`, `happy` or `oops` face |
| `SpeechBubble` | `children`, `size`, `reserve`, `tail` | Bubble with a tier edge, ledge and tail. `size` is the length class. |
| `NoteCard` | `facts` | Question facts in a description list, 1 to 3 |
| `FactGrid` | `facts` | Scene facts as cards, 1 to 3 |
| `ExampleCard` | `icon`, `text` | Learn example |
| `AnswerTile` | `kind`, `label`, `img`, `icon`, `state`, `disabled`, `onClick` | One answer. Locks after a tap. |
| `AnswerGrid` | `kind`, `opts`, `states`, `onPick`, `locked` | The answers. Columns come from `kit.css`. |
| `VerdictStrip` | `verdict`, `line`, `index`, `reserve` | The hint cloud and live region. `reserve` is the longer feedback line, drawn invisibly before an answer so the slot has the cloud's height. |
| `PrimaryButton` | `variant`, `label`, `onClick` | The one gold button, or an inert disabled one |

## Game state

The reducer keeps the step index, the tapped option, the phase and the star count.

| Phase | Meaning |
| --- | --- |
| `intro` | Intro screen |
| `answer` | A question waits for a tap |
| `right` | A right option was tapped. One star is earned. |
| `wrong` | A not-quite option was tapped. No star. The right answer is shown. |
| `view` | A scene or learn step is shown. No answers, no verdict, no star. |
| `end` | End screen |

Continue, Start, Next and Got it go to the next step. The last step leads to the end screen. Replay returns to the intro. Close returns to the intro from any step. Progress and stars count question steps only.

## Sounds

Sound files are discovered under `src/assets/audio/` by `audio/sounds.js`. The key for `sfx-tap.mp3` is `tap`; the key for `music-main.mp3` remains `music-main`. `audio/events.js` maps event names to discovered keys. The `audio/audio.test.js` tests fail when an event refers to a missing file or an effect is discovered but unused.

Games import the audio API from `src/kit/audio/`: `initAudio({ storageKey })`, `unlockAudio()`, `playEvent(name)`, `playBgm(key)`, `stopBgm()`, `pauseAll()`, `resumeAll()`, `setMuted(boolean)`, `useAudio()`, `loadSound(key)`, `loadAllSounds()`, and `SOUND_KEYS`. The `playEvent` JSDoc type is the keys of `AUDIO_EVENTS`. `loadSound` resolves `false` on missing, failed, or timed out files; `playEvent` throws for an unknown event in development. The engine catches storage failures, pauses on hidden tabs, and rate limits repeat events (60ms by default, 500ms for `coin.drop`). Missing music is a no-op. Settings are saved under the storage key passed by each game.

| Event | Sound key | Volume | Rate | Delay |
| --- | --- | --- | --- | --- |
| `ui.tap` | `tap` | 0.7 | 1 | 0 |
| `ui.confirm` | `handover` | 0.8 | 1 | 0 |
| `ui.select` | `tile-place` | 0.7 | 1 | 0 |
| `ui.hint` | `hint` | 0.8 | 1 | 0 |
| `ui.open` | `stall-open` | 0.8 | 1 | 0 |
| `plan.add` | `tile-place` | 0.8 | 1 | 0 |
| `plan.remove` | `tile-place` | 0.7 | 0.8 | 0 |
| `stamp.slam` | `tile-place` | 0.9 | 0.6 | 0 |
| `feedback.right` | `word-complete` | 0.8 | 1 | 180ms |
| `feedback.wrong` | `word-incorrect` | 0.6 | 1 | 180ms |
| `feedback.notFit` | `wrong-answer` | 0.7 | 1 | 180ms |
| `coin.drop` | `jar-fill` | 0.7 | 1 | 0 |
| `finish.celebrate` | `all-learned` | 0.9 | 1 | 0 |
| `finish.closed` | `round-closed` | 0.8 | 1 | 0 |

`GameShell` plays `ui.select` on answers, `feedback.right` or `feedback.wrong` after answers, `ui.confirm` on primary actions, and `finish.celebrate` at completion. It requests `music-main` after Play; absent music is ignored.

## Shared helpers

| Feature | File | Use |
| --- | --- | --- |
| Character, avatar and sprite faces | `character.js`, `credits.js` | Build character faces and show required credits. |
| Icon registry and icon generation | `icons.jsx`, `icon-names.js`, `scripts/add-icon.mjs` (`npm run icon:add -- <name>`) | Use registered Phosphor icons; run the icon script to register a new one. |
| Picture loading | `pictures.js` | `loadPicture` retries once, times out, and resolves false if the file cannot load. |
| Fullscreen and rotate check | `fullscreen.js` | `requestFullscreen`, `exitFullscreen`, `shouldRotatePhone`, `useRotate`, `RotateOverlay`. |
| Host bridge | `bridge.js` | Exact allowlisted `postMessage` origins; `ready`, `progress`, `complete`; host `init` can set mute. |
| Analytics | `track.js` | `track()` sends to `window.gtag` or same-origin parent gtag in try/catch, with game ID. |
| Save/load progress | `progress.js` | `setProgressStorageKey`, `loadProgress`, `saveProgress`; storage errors are caught. |
| Tap guard | `tapGuard.js` | `armTapGuard()` prevents rapid repeat taps. |
| Count-up | `useCountUp.js` | `useCountUp(value, duration, initialValue)` respects reduced motion. |
| Money | `money.js`, `steps.js` | `inr()` formats Indian rupees with the symbol first; amount copy uses the shared formatter. |
| Menu overlay | `MenuOverlay.jsx`, `parts/Parts.jsx` | Shared responsive menu and top bar. |
| Review prompt | Not included | No submission component is shipped until a destination and data handling are approved. Review copy is per-game metadata in `src/content.js`. |

Host origins are set with comma-separated exact origins in `VITE_ALLOWED_PARENT_ORIGINS`; `*` is ignored. Host messages use `{ source: 'curiotell-game', game, type, payload }`. The host sends `{ source: 'curiotell-host', type: 'init', muted: boolean }` from an allowlisted origin.

## Events

`track()` sends named events to a gtag function if available. It adds the game ID and catches analytics errors. Event names are `game_opened`, `game_started`, `step_completed`, `game_quit`, `game_completed`, and `replay_tapped`. No personal data is sent by the kit.
## URLs

| Page | URL | Use |
| --- | --- | --- |
| Playground | `/` (index.html) | Every screen, tier, theme, palette, character and motion setting, with controls |
| Preview | `/preview.html?screen=intro\|scene\|learn\|question\|end&sample=<name>&kind=amount\|cards\|list&phase=answer\|right\|wrong&tier=1\|2\|3&theme=light\|dark&palette=<id>` | One screen, used by the checks. Sample names are in `src/preview/samples.js`. |
| Game | `/game.html` | The game from `src/content.js`. `?palette=<id>` overrides the content. |

`?motion=full`, `?motion=reduced` and `?motion=off` work on the Playground and preview in development only.

## Tokens and palettes

| Item | Rule |
| --- | --- |
| Raw colours | Only in `tokens.css` and `palettes.js` (`npm run check:tokens`) |
| Palette | One entry in `PALETTES`: `id`, `name`, `description`, optional `suggestedTheme`, twelve anchors for `light` and `dark` |
| Selection | `palette` in `src/content.js`, or `?palette=<id>`. `applyPalette(id)` sets `data-palette` on the root. An unknown id keeps the default and logs one warning. |
| Derived colours | `tokens.css` derives tints, ledges, borders and fills from the anchors with `color-mix` |
| Slate | The default, defined in `tokens.css` and mirrored in `palettes.js`. `scripts/palette-baseline.json` is its fixture. |

Details and the colour rules are in [DESIGN-RULES.md](DESIGN-RULES.md).

## Tablet layout

| Variable (in `kit.css`) | Value |
| --- | --- |
| Breakpoint | 600px. `kit.css` and `index.css` repeat it in every tablet media query, and `@theme{--breakpoint-md:600px}` sets Tailwind `md:` from the same number. Change all of them together. |
| `--col-max` | 640px |
| `--gutter` | 24px, 32px from 600px, 48px from 768px, 64px from 1024px |
| `--char` | Character height on tablets (the bubble fills the rest of the row) |

Put every zone of a screen in a `.col` and add no horizontal padding or `max-w` to it. Tailwind variants `short` (under 600px wide and under 700px tall) and `tight` (600px wide and up, under 800px tall) switch the compact values.

## Motion

| Rule | Detail |
| --- | --- |
| Where | All timings, springs and variants are in `src/kit/motion.js` |
| Wrapper | `MotionProvider` (strict `LazyMotion`, `domAnimation`, reduced-motion support) wraps the game and the preview |
| Components | Use `m` components from `motion/react-m` |
| Screen changes | Preset B1 fades screens. Bubbles use A2 and cards use A5. |
| Adding an animation | Add a named preset in `motion.js`, use it on an `m` component, add a row to the Playground Motion panel and a case to `scripts/check-motion.mjs` |

## Changing the kit

Every game is a copy of the base project, so a kit change made in one game exists only in that game. Never fork the kit copy silently.

| Step | What to do |
| --- | --- |
| 1. Decide | If the need is wording, tier, palette, character or steps, it is content: use `src/content.js`. If it needs new screens, parts, tokens, limits or checks, it is a kit change. |
| 2. Fix it in the base project | Open the base project (the folder every game was copied from), change `src/kit/` there and run all checks (see [CHECKS.md](CHECKS.md)). |
| 3. Version | Raise `KIT_VERSION` in `src/kit/version.js` and the `version` in `package.json`, and add an entry to [CHANGELOG.md](../CHANGELOG.md). |
| 4. Port | Copy the changed files in `src/kit/` (and any changed `scripts/` and `docs/` files) into each game that needs them, then run its checks. |
| 5. Record | Note the kit version a game was built on in its own README. |

To request a change without making it, write down the screen, the size and the content that fail, and the exact check output, and send it to the owner of the base project.
