# CurioTell game template

A React, Vite, JavaScript and Tailwind template for phone-first CurioTell games for children. It holds a short sample game in `src/content.js`. Kit version **2.1.0**, in `src/kit/version.js`.

The game is the only page. It opens at `/` and builds to `dist/index.html`. Game content lives in `src/content.js`. Shared screens and helpers live in `src/kit/`.

## Run it

| Command | What it does |
| --- | --- |
| `npm install` | Installs the dependencies |
| `npm run dev` | Starts Vite. Open the address it prints. |
| `npm run build:game` | Builds `dist/` |
| `npm run lint` | ESLint and the audio type check |
| `npm test` | Unit tests |
| `npm run validate:content` | Checks `src/content.js` against the limits and wording rules |
| `npm run validate:self-test` | Checks the validator itself on its own fixture game |
| `npm run check:tokens` | No raw colours outside `tokens.css` |
| `npm run check:play` | Plays the game and a fixture game in Chromium and measures every screen (about 45 seconds) |
| `npm run picture -- <3dicons-slug> <name>` | Downloads one 3dicons.co picture into `src/pictures/` (needs internet, build time only) |
| `npm run check` | All of the above |

Details: [docs/CHECKS.md](docs/CHECKS.md).

## Start a new game

A new game is a copy of this folder with `src/content.js` and the pictures replaced. Write the screen by screen spec first. See [docs/NEW-GAME.md](docs/NEW-GAME.md).

## Code map

- `src/content.js`: the game: metadata, steps and every line of child-facing copy (a neutral sample until you replace it).
- `src/kit/`: the shell, the screens, the parts, audio, host bridge, analytics, tokens.
- `scripts/`: content validation, the play check, picture and icon helpers, copy export.
- `docs/`: [NEW-GAME](docs/NEW-GAME.md), [AUTHORING](docs/AUTHORING.md), [KIT](docs/KIT.md), [DESIGN-RULES](docs/DESIGN-RULES.md), [CHECKS](docs/CHECKS.md), [ASSETS](docs/ASSETS.md).

## Rules in one place

- Design principles: every screen is checked against the eleven in [docs/DESIGN-RULES.md](docs/DESIGN-RULES.md).
- One screen skeleton for every step: top bar, question and play area as one centred group, guide row (never empty), one gold button. One centred column, 640px at most.
- No screen scrolls. Nothing is saved mid-game: close and refresh return to the intro. Only "completed" is stored.
- One light theme with the tier accent colour, one guide character (Mira, CC BY 4.0, credited on the end screen).
- Top bar: close, progress and stars. Game sounds stay, and the host can mute them.
- Sounds: put `.mp3` or `.wav` files under `src/assets/audio/` (`sfx-<name>`, `music-<name>`) and map events in `src/kit/audio/events.js`. See [docs/KIT.md](docs/KIT.md#sounds).
- Host integration: set `VITE_ALLOWED_PARENT_ORIGINS` (exact origins, comma separated, never `*`) in a local `.env`. See [.env.example](.env.example).
