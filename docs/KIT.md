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

## Events

`GameShell` logs events to the console as `[CurioTell] <event>` through `src/kit/track.js`, and posts one message to the host page when the game ends.

| Event | When |
| --- | --- |
| `game_opened` | Once when the game loads |
| `game_started` | Play tapped |
| `step_completed` | A question step finishes (`question`, `correct`). Scene and learn steps send nothing. |
| `game_quit` | Close tapped |
| `game_completed` | The end screen shows (`stars`, `questionCount`) |
| `replay_tapped` | Replay tapped |
| host message | `window.parent.postMessage({ event: 'complete', score: stars, max: questionCount }, '*')` |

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
| `--char`, `--bubble-max` | Character height and the bubble width limit on tablets |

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
