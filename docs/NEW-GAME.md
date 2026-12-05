# Start a new game

For: whoever builds the next CurioTell game. One game per age group.

**A new game is a copy of this folder with `src/content.js`, the pictures and the sounds replaced.** The only kit file a game may edit is `src/kit/audio/events.js`, and only to map sounds. Keep every event the kit plays mapped. The folder holds a placeholder game that passes every check, so it is always playable.

## Order of work

Do the steps in this order. Do not start a step before the one above it is signed off.

| # | Step | Output | Done when |
| --- | --- | --- | --- |
| 1 | **Game logic, written up.** What the child learns, what they do, what is right and why, what a not quite answer shows. One page, no screens yet. | A written logic | Someone who did not write it can explain it back |
| 2 | **Rough playable.** The [game spec](GAME-SPEC.md) turned into `src/content.js` with `placeholder` pictures and the sample sounds. No copywriting polish. | A game that plays from intro to end | It plays end to end and `npm run validate:content` passes |
| 3 | **Copywriting.** Every line of child-facing text. A reviewer signs off the flow and the text together. | Signed-off copy | The reviewer has read every screen of the rough playable, not only the copy sheet |
| 4 | **Visual lock on 3 key screens.** Pick the intro, one question and the end screen (or the three that carry the game). Fix their pictures and look. | Three screens, locked | The reviewer has approved all three |
| 5 | **Build.** Real pictures and sounds in, the rest of the screens follow the locked three. | The built game in `dist/` | `npm run check:game` passes, and `npm test` passes if sounds changed |
| 6 | **Revision 1.** Everyone plays it and writes down every issue. All issues go back in one batch. | One batch of fixes | One list, fixed once |
| 7 | **Revision 2, played together in a meet.** The team plays it through live. | A release decision | No issue is left that a child would trip on |

## Set up

Copy the folder, start its own git history (`git init`), then:

```sh
npm install
```

## Spec

Fill in [GAME-SPEC.md](GAME-SPEC.md) before fetching pictures. See
[AUTHORING.md](AUTHORING.md) for fields and limits. Review each screen against
the [design principles](DESIGN-RULES.md#design-principles) before building.

## Copy

Write the child-facing text in `src/content.js` (see [AUTHORING.md](AUTHORING.md)). Run `npm run validate:content` after every edit. `npm run copy:export` writes the whole copy to `docs/copy-review.md` and `.csv` for the reviewer.

## Edit

1. `src/content.js`: `meta` (`id`, `title`, `ageLabel`, the two storage keys), `tier`, `introMeta`, `endLine`, `illustration`, `scenes` (optional) and `steps`.
2. Name the game in `package.json` (`name`) and the `<title>` in `index.html`.
3. Pictures: `npm run picture -- <3dicons-slug> <output-name>` (see [ASSETS.md](ASSETS.md)). Every game needs `trophy`, `glowing_star` and its `illustration`. Delete `placeholder.png` once nothing uses it.
4. Sounds go in `src/assets/audio/` (see [KIT.md](KIT.md#sounds)).
5. A game that needs new screen code or other kit features changes the base project first (see [KIT.md](KIT.md#changing-the-kit)).

## Check

After editing content, run `npm run validate:content`. Run `npm run check:game` once at the end. `check:game` validates content, then builds and plays the game and fixture game in Chromium. If sounds changed, also run `npm test`. Last, read every screen of the built game against the spec.

The build is `dist/`: host it on a static web server with `index.html` at the root. Check the sounds on a device with audio on. The checks do not play sound.
