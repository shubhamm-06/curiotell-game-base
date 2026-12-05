# CurioTell game base

A boilerplate for a phone-first CurioTell game for children: React, Vite, JavaScript and Tailwind. Kit version **3.1.0** (`src/kit/version.js`). It holds one placeholder game that passes every check. A copy of this folder is the starting point for any new game: one game per age group.

The game is the only page. It opens at `/` and builds to `dist/index.html`.

## Quick start

```sh
npm install
npm run dev          # open the address Vite prints
```

AI agents should start with [CLAUDE.md](CLAUDE.md). For the full order of work, see [docs/NEW-GAME.md](docs/NEW-GAME.md). The game lives in `src/content.js`. Run `npm run validate:content` after every edit.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts Vite |
| `npm run build:game` | Builds `dist/` |
| `npm run lint` | ESLint and the audio type check |
| `npm test` | Unit tests |
| `npm run validate:content` | Checks `src/content.js` against the limits and wording rules |
| `npm run validate:self-test` | Checks the validator itself on its own fixture game |
| `npm run check:tokens` | No raw colours outside `tokens.css` |
| `npm run check:play` | Plays the game and a fixture game in Chromium and measures every screen |
| `npm run check:game` | Runs content validation, then `check:play` |
| `npm run picture -- <3dicons-slug> <name>` | Downloads one front-facing 3dicons.co picture into `src/pictures/` (needs internet, build time only) |
| `npm run icon:add -- <name>` | Registers a Phosphor icon |
| `npm run copy:export` | Writes the game's copy to `docs/copy-review.md` and `.csv` for review (not committed) |
| `npm run check` | Lint, tests, tokens, validator, build and `check:play` |

Details: [docs/CHECKS.md](docs/CHECKS.md).

## Folder map

| Path | What is in it |
| --- | --- |
| `src/content.js` | The game: meta, steps and every line of child-facing copy |
| `src/pictures/` | PNG pictures, referenced by file name |
| `src/assets/audio/` | Sound files |
| `src/kit/` | The shell, the screens, the parts, audio, host bridge, analytics, tokens, content rules |
| `scripts/` | Content validation, the play check, picture and icon helpers, copy export |
| `docs/` | The guides below |
| `index.html`, `package.json` | The page title and the package name |

## Edit and leave alone

| Edit in a new game | Leave alone |
| --- | --- |
| `src/content.js` | The rest of `src/kit/` |
| `src/pictures/`, `src/assets/audio/` | `scripts/` |
| `src/kit/audio/events.js` (sound mappings only) | |
| `<title>` in `index.html`, `name` in `package.json` | `docs/` (except where a game keeps its own spec) |

`src/kit/audio/events.js` is the only kit file a game may edit, and only to map sounds. Keep every event the kit plays mapped. A game that needs something new changes the kit in the base project first. See [docs/KIT.md](docs/KIT.md#changing-the-kit).

## Fixed in every game

- One screen skeleton: top bar (close, progress, stars), question and play area as one centred group, guide row with Mira (never empty), one gold button. One centred column, 640px at most, no scrolling.
- Nothing is saved mid-game: close and refresh return to the intro. Only "completed" is stored.
- One light theme with the tier accent colour. One guide character, Mira (CC BY 4.0, credited on the end screen).
- No menu and no speaker button. The host can mute the game.
- Host integration: set `VITE_ALLOWED_PARENT_ORIGINS` (exact origins, comma separated, never `*`) in a local `.env`. See [.env.example](.env.example).

## Which doc to read when

| You want to | Read |
| --- | --- |
| Make a new game, from idea to release | [docs/NEW-GAME.md](docs/NEW-GAME.md) |
| Specify the game logic and exact copy before building | [docs/GAME-SPEC.md](docs/GAME-SPEC.md) |
| Write `src/content.js`: step types, fields, limits, wording | [docs/AUTHORING.md](docs/AUTHORING.md) |
| Review a screen, or decide how something should look | [docs/DESIGN-RULES.md](docs/DESIGN-RULES.md) |
| Add pictures, or check a licence or credit | [docs/ASSETS.md](docs/ASSETS.md) |
| Fix a failing check | [docs/CHECKS.md](docs/CHECKS.md) |
| Change the kit or add a step type | [docs/KIT.md](docs/KIT.md) |
