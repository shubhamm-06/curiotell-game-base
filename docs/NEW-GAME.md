# Start a new game

For: whoever builds the next CurioTell game. One game per age group.

**A new game is a copy of this folder with `src/content.js`, the pictures and the sounds replaced.** Everything in `src/kit/` and `scripts/` stays. The folder holds a placeholder game that passes every check, so it is always playable.

## Order of work

Do the steps in this order. Do not start a step before the one above it is signed off.

| # | Step | Output | Done when |
| --- | --- | --- | --- |
| 1 | **Game logic, written up.** What the child learns, what they do, what is right and why, what a not quite answer shows. One page, no screens yet. | A written logic | Someone who did not write it can explain it back |
| 2 | **Rough playable.** The spec below turned into `src/content.js` with `placeholder` pictures and the sample sounds. No copywriting polish. | A game that plays from intro to end | It plays end to end and `npm run validate:content` passes |
| 3 | **Copywriting.** Every line of child-facing text. A reviewer signs off the flow and the text together. | Signed-off copy | The reviewer has read every screen of the rough playable, not only the copy sheet |
| 4 | **Visual lock on 3 key screens.** Pick the intro, one question and the end screen (or the three that carry the game). Fix their pictures and look. | Three screens, locked | The reviewer has approved all three |
| 5 | **Build.** Real pictures and sounds in, the rest of the screens follow the locked three. `npm run check` passes. | The built game in `dist/` | `npm run check` passes with nothing skipped |
| 6 | **Revision 1.** Everyone plays it and writes down every issue. All issues go back in one batch. | One batch of fixes | One list, fixed once |
| 7 | **Revision 2, played together in a meet.** The team plays it through live. | A release decision | No issue is left that a child would trip on |

## Set up

Copy the folder, start its own git history (`git init`), then:

```sh
npm install
```

## Spec table

One row per screen, intro and end included. Do not fetch a picture until the spec is done.

| Screen | Step type | Picture | Words | Tap | Result |
| --- | --- | --- | --- | --- | --- |
| 1. Intro | (intro) | | Title, age label, intro line | Play | Step 1 |
| 2. | scene / learn / question | | Every line the child sees, including the guide before and after a tap | | What changes, and what the guide says why |
| 3. | | | | | |
| End | (end) | Trophy and stars | End line | Replay | Back to the intro |

- **Step type:** scene, learn, or question with its kind (amount, cards, list). See [AUTHORING.md](AUTHORING.md) for fields and limits.
- **Picture:** what is drawn, as a 3dicons name or a kit part (a note or a coin for money). **Words:** every line, including the guide before and after a tap. **Tap:** the one thing to tap. **Result:** what changes.

Check every row against [DESIGN-RULES.md](DESIGN-RULES.md). A screen that breaks a principle is not ready: fix the spec, then build.

## Copy

Write the child-facing text in `src/content.js` (see [AUTHORING.md](AUTHORING.md)). Run `npm run validate:content` after every edit. `npm run copy:export` writes the whole copy to `docs/copy-review.md` and `.csv` for the reviewer.

## Edit

1. `src/content.js`: `meta` (`id`, `title`, `ageLabel`, the two storage keys), `tier`, `introMeta`, `endLine`, `illustration`, `scenes` (optional) and `steps`.
2. Name the game in `package.json` (`name`) and the `<title>` in `index.html`.
3. Pictures: `npm run picture -- <3dicons-slug> <output-name>` (see [ASSETS.md](ASSETS.md)). Every game needs `trophy`, `glowing_star` and its `illustration`. Delete `placeholder.png` once nothing uses it.
4. Sounds go in `src/assets/audio/` (see [KIT.md](KIT.md#sounds)).
5. Do not copy screen code into the game and do not edit `src/kit/`. A game that needs something new changes the base project (see [KIT.md](KIT.md#changing-the-kit)).

## Check

```sh
npm run validate:content
npm run check
```

`npm run check` runs lint, tests, the token check, content validation, the validator self-test, the build and `check:play`. `check:play` plays the game and a fixture game at three sizes and fails on scroll, clipping, overlap, spacing, an empty card, an empty guide bubble or a dead gap. Last, read every screen of the built game against the spec.

The build is `dist/`: host it on a static web server with `index.html` at the root. Check the sounds on a device with audio on. The checks do not play sound.
