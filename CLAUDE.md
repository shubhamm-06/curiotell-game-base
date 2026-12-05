# CurioTell game kit

Build a playable CurioTell game from an approved spec using the shared kit.

## Building a game

Read these in order:

1. [docs/GAME-SPEC.md](docs/GAME-SPEC.md)
2. [docs/AUTHORING.md](docs/AUTHORING.md)
3. The [Design principles](docs/DESIGN-RULES.md#design-principles) section only
4. `src/content.js`

Read [docs/ASSETS.md](docs/ASSETS.md) only when adding pictures.

A game may edit only `src/content.js`, `src/pictures/`, `src/assets/audio/`,
`src/kit/audio/events.js` (sound mappings only), the `<title>` in `index.html`,
and `name` in `package.json`. Keep every event the kit plays mapped.

Leave the rest of `src/kit/`, `scripts/`, `package-lock.json`, `node_modules/`,
`dist/`, and `CHANGELOG.md` closed unless needed. Read `docs/KIT.md` only for a
kit change and `docs/CHECKS.md` only when a check fails.

Use the spec's child-facing text exactly. Do not invent story, steps or features.
If the spec is missing something, breaks a limit or needs a kit change, stop and say so.

For `rough`, use `placeholder.png` and existing sounds. For `final`, use real
pictures and sounds.

After editing content, run `npm run validate:content`. Run `npm run check:game`
once at the end. If sounds changed, also run `npm test`. No screenshots or extra
browser checks.

## Changing the base

Read [docs/KIT.md](docs/KIT.md) and run `npm run check`.

Keep the final report short. List files changed, check results, spec gaps and
what to look at by eye.
