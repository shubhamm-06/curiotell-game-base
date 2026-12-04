# Start a new Curiotell game

This kit is a copyable React + Vite + JavaScript + Tailwind starter. It targets phone-first games for children aged 8 to 11. Keep the shared implementation in `src/kit/`; edit the game content and its metadata.

## 1. Copy and install

Copy this folder to a new project, initialize its own Git history if needed, then run:

```sh
npm install
```

## 2. Set game metadata and content

In `src/content.js`, update the `meta` block at the top: `id`, `title`, `ageLabel`, and the three per-game storage keys (`save`, `audio`, `review`). Set the title and child-facing review text there as appropriate. Then replace the sample `game.steps`, illustration, intro and ending copy below it. Keep IDs unique. See [AUTHORING.md](AUTHORING.md) for step types, limits, and wording rules.

The shared screens render the content structure. Add or change levels as data in `game.steps`; do not copy screen implementation into a game.

## 3. Add assets

Put pictures in `src/pictures/` and reference their names without the extension. Use `npm run picture -- "Trophy" "Market stall"` to generate licensed Fluent Emoji pictures; see [ASSETS.md](ASSETS.md).

Put audio files in `src/assets/audio/`. Effects use `sfx-<key>.mp3` or `.wav`; music uses `music-<key>.mp3` or `.wav`. Add an event mapping in `src/kit/audio/events.js`, then call the typed `playEvent('event.name')` API. See [KIT.md](KIT.md#sounds).

For a host integration, copy `.env.example` to `.env` and set `VITE_ALLOWED_PARENT_ORIGINS` to exact comma-separated origins. Never use `*`.

## 4. Check and build

```sh
npm run lint
npm test
npm run validate:content
npm run build:game
```

The build output is `dist/`. Host it on a static web server. For visual and audio checks, open `/game.html` in a browser and listen to the sounds on a device with audio enabled. The kit includes non-browser unit tests; this workflow does not claim browser verification.
