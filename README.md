# CurioTell Game Kit

A reusable React, Vite, JavaScript and Tailwind starter for phone-first games for children aged 8 to 11. Game content lives in `src/content.js`; shared screens and helpers live in `src/kit/`.

## Start and ship

- `npm install` installs dependencies.
- `npm run dev` starts the Vite server. Open `/game.html` for the sample game or `/` for the kit playground.
- `npm run lint` runs ESLint and the audio TypeScript check.
- `npm test` runs unit tests.
- `npm run validate:content` checks game content.
- `npm run build:game` creates the shippable `dist/` folder.

See [docs/NEW-GAME.md](docs/NEW-GAME.md) for the copy-and-build steps. Edit the game's title, ID, age label, storage keys, and review copy in the `meta` block at the top of `src/content.js`; edit its levels and copy in `game.steps` below it. Add illustrations under `src/pictures/` and sounds under `src/assets/audio/`.

## Code map

- `src/content.js`: sample game metadata, steps, and child-facing copy.
- `src/kit/`: shared game shell, screens, components, audio, host bridge, analytics, progress, layout, and visual tokens.
- `src/preview/`: playground and screen preview.
- `scripts/`: content and style checks, asset helper, and export tools.
- `docs/`: authoring, design, assets, checks, and kit reference.

## Sounds

Drop `.mp3` or `.wav` files anywhere under `src/assets/audio/`. Vite discovers them automatically. Name effects `sfx-<name>`; the key strips `sfx-` (`sfx-tap.mp3` becomes `tap`). Music keeps its full name (`music-main.mp3` becomes `music-main`). Add event mappings in `src/kit/audio/events.js`; call `playEvent('event.name')` in game code. `playBgm('music-main')` is optional and safely does nothing if that file is absent. Audio settings use a per-game key set with `initAudio({ storageKey })` and are stored safely in localStorage. The complete API and event table are in the [Sounds section of the kit reference](docs/KIT.md#sounds).

Configure exact parent origins with `VITE_ALLOWED_PARENT_ORIGINS` in a local `.env` file, as a comma-separated list. Wildcard origins are ignored. See [.env.example](.env.example).
