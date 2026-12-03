# New game: from copy to shipped

For: a developer or AI agent who has just copied this folder to build game number N. Follow the steps in order. Every step names its command and what you should see.

You need Node.js 20.19 or newer (22.13 or newer also works) and internet access (for `npm install` and for pictures).

## 1. Copy and rename the folder

1. Copy the whole project folder and rename the copy to the game, for example `money-game-04`.
2. In the copy, delete `node_modules`, `dist`, `shots` and `_tmp` if they exist, and delete `.git` if it exists. Run `git init` if the game should have its own history.

## 2. Name the package

1. In `package.json`, change `"name"` (it is `curiotell-game-kit`) to the game name, in lowercase with hyphens, for example `money-game-04`.
2. In `package-lock.json`, change the same name on line 2 and line 8.
3. Leave `"version"` alone. It is the kit version the game was built on (see [KIT.md](KIT.md)).

## 3. Install

```
npm install
npx playwright install chromium
```

The second command downloads the browser the checks use. Run it once per machine.

## 4. Write the content

Open `src/content.js` and replace the example with your game. It is the only file you edit for content. [AUTHORING.md](AUTHORING.md) lists every field, limit and wording rule, with one complete example for each tier.

| Decide | Field | Notes |
| --- | --- | --- |
| Title and age | `title`, `ageLabel`, `introMeta`, `endLine` | See the limits in AUTHORING.md |
| Tier | `tier` | `'1'` (ages 6 to 8), `'2'` (8 to 11) or `'3'` (11 to 15) |
| Palette | `palette` | `slate` (default), `candy`, `jungle`, `ocean` or `space` |
| Character | `character: { id }` | `mira`, `kabir`, `anaya`, `veer`, `zoya` or `dev` |
| Steps | `steps` | 3 to 10 question steps, 16 steps in all, mixed with scene and learn steps |

Keep the `id` of the game unique among your games.

## 5. Add the pictures

Every game needs `trophy` and `glowing_star` (end screen), a picture for `illustration` (intro) and a picture for every `img` in a cards question.

```
npm run picture -- "Trophy" "Glowing star" "Purse" "Convenience store"
```

The names are Fluent Emoji names. The files appear in `src/pictures/` as `trophy.png`, `glowing_star.png`, `purse.png` and `convenience_store.png`. In `content.js` use the file name without `.png`. More in [ASSETS.md](ASSETS.md).

## 6. Validate the content

```
npm run validate:content
```

Expected: `Content is valid (N steps, 28 samples).` A problem prints one line per issue that names the step, the limit and the fix. Repeat steps 4 and 6 until it is valid. The validator does not check that picture files exist: a missing picture shows only as a dashed box in the game and a console message.

## 7. Look at it

```
npm run dev
```

Vite prints the address (usually `http://localhost:5173/`).

| Page | Address | Use |
| --- | --- | --- |
| Playground | `/` | Kit sample screens. Pick the tier, palette, theme and character, and the size (375x667, 390x844, 768x1024 or 1280x720). It does not show your content. |
| Game | `/game.html` | Your game from `src/content.js`. Play it through. |

Check your own screens at phone and tablet size: open `/game.html`, open the browser developer tools, switch on the device toolbar and test 390x844 (phone) and 820x1180 (tablet), light and dark if the game offers a theme. Every screen must fit without scrolling. Add `?palette=<id>` to try a palette without editing `content.js`.

## 8. Run the checks

```
npm run check
npm run build:game
npm run check:flow
npm run check:layout
```

| Command | Proves |
| --- | --- |
| `npm run check` | Code style, no raw colours, content limits, the validator itself, motion, palettes |
| `npm run build:game` | The game builds into `dist/` |
| `npm run check:flow` | The built game plays from intro to end (needs the build first) |
| `npm run check:layout` | No scrolling, overlap or small targets at 12 sizes, with your content |

All four must exit without an error and print their success line. Times and failure messages are in [CHECKS.md](CHECKS.md). `check:layout` is the long one: if it runs out of memory, run it one size at a time, for example `LAYOUT_WORKERS=2 LAYOUT_SIZES=375x667 npm run check:layout`, once for each size listed in [DESIGN-RULES.md](DESIGN-RULES.md).

## 9. Build and export

```
npm run build:game
npm run copy:export
```

| Output | What it is |
| --- | --- |
| `dist/` | The shippable game. Host the folder on any static web server and open `game.html`. Opening `game.html` straight from disk does not work, because browsers block module scripts on `file://`. To try it locally, run `npx vite preview` and open `/game.html`. Paths are relative, so any folder on the server works. |
| `docs/copy-review.csv` and `docs/copy-review.md` | Every line of text in the game with its character count, for the person who reviews the wording. Generated, not committed. |

## 10. Release checklist

| Done | Check |
| --- | --- |
| [ ] | `npm run check`, `npm run check:flow` and `npm run check:layout` are green |
| [ ] | `npm run build:game` works and the built game plays from intro to end through `npx vite preview` |
| [ ] | No console errors on the intro, a question, a scene, a learn step and the end screen of `/game.html` |
| [ ] | No picture is missing (no dashed boxes, no `Unknown picture` in the console) |
| [ ] | No text is cut with an ellipsis (`check:layout` fails on it) |
| [ ] | The end screen shows the character credit line (CC BY 4.0), see [ASSETS.md](ASSETS.md) |
| [ ] | No banned words (`validate:content` fails on them), and the copy review has been read |
