# Assets: pictures, character, fonts, icons, sound

For: whoever adds pictures to a game or needs the licence and credit for something in it.

| Asset | Source | Licence | Visible credit needed |
| --- | --- | --- | --- |
| Pictures | 3dicons.co by realvjy (`trophy`, `glowing_star`, and every picture added with `npm run picture`) | CC0 | No |
| Picture `placeholder` | Generated plain shape, no object | None needed | No |
| Character | DiceBear "Adventurer" style by Lisa Wischofsky | CC BY 4.0 | Yes, on the end screen |
| Fonts | Baloo 2 and Nunito through `@fontsource` | OFL 1.1 | No |
| Interface icons | Phosphor Bold through `@iconify-json/ph` | MIT | No |
| Sound | Files in `src/assets/audio/` | Check the source of each file | No |

## Pictures

Pictures are PNG files in `src/pictures/`, about 500px. Every game keeps only the pictures it uses.

**Every picture faces the child straight on.** The angle is "front", the style is "color": the type is `front-color`. Never use the "dynamic" (tilted) angle. `npm run picture` asks for `front-color` and nothing else. It checks that the file it got is a front-color file, and if an icon has no front version it stops with a message. Pick another icon then. Do not add a tilted picture by hand.

Pictures are downloaded once, at the time they are added, and saved in the folder. The game makes no picture requests at runtime.

| Step | Detail |
| --- | --- |
| Download | `npm run picture -- trophy trophy` (needs internet) |
| Arguments | The 3dicons slug (the icon name in its address on 3dicons.co) and the output name |
| File written | `src/pictures/trophy.png`: a 500px PNG, the file the site's own Download button gives for the front angle |
| Same name twice | Some names (for example `star`) belong to two icons. The command lists their ids. Run it again with one id: `npm run picture -- 17125d-star glowing_star` |
| Use in content.js | The file name without `.png`: `img: 'trophy'` or `illustration: 'trophy'` |
| Failure | The message names the step that failed. Nothing is saved, and the old picture stays. Do not resize a smaller preview to stand in for it. |

Pictures every game needs. `trophy` and `glowing_star` are already in the folder, recoloured gold after download (the site's own are silver and red). Keep them: downloading them again gives the site's colours.

| Picture | Where it shows | Command |
| --- | --- | --- |
| `trophy` | End screen | In the folder (gold) |
| `glowing_star` | End screen stars | In the folder (gold) |
| Your `illustration` | Intro screen | `npm run picture -- <slug> <name>` |

`placeholder.png` is a plain 500px rounded shape with no object. It stands in for the intro picture, scene art and cards until the real pictures are chosen. Delete it when nothing uses it.

A missing picture does not crash the game. It shows a dashed box with the name and logs `[CurioTell] Unknown picture: <name>` in the console. The release checklist requires no console errors, so no picture may be missing at release.

## Character

| Item | Detail |
| --- | --- |
| Package | `@dicebear/adventurer` with `@dicebear/core` |
| Character | `mira`, the only guide character. Defined in `src/kit/character.js`. |
| Faces | `ask`, `happy`, `oops`. The `oops` face is a curious one, never sad. |
| Licence | CC BY 4.0 |

The credit is part of the licence and must stay visible. The end screen shows this exact line, which lives in `src/kit/credits.js`:

```
Characters: remix of "Adventurer" by Lisa Wischofsky, licensed under CC BY 4.0.
```

Never remove or reword it in a game. If a game changes the line, change `src/kit/credits.js` in the base project and port it (see [KIT.md](KIT.md)).

## Fonts

| Font | Use | Files |
| --- | --- | --- |
| Baloo 2 | Display: titles, the question, amounts | weights 700 and 800 |
| Nunito | Body: labels, hints, buttons | weights 600, 700 and 800 |

They are imported at the top of `src/index.css` and bundled into the build, so a game needs no internet to show them.

## Icons

Interface icons are Phosphor Bold, imported as `~icons/ph/<name>-bold` in `src/kit/icons.jsx`. The names a game may use in content are listed in `src/kit/icon-names.js`. To add an icon, run `npm run icon:add -- <name>` in the base project: it adds the name to both files.

## Sound

Sound files go in `src/assets/audio/` and are mapped in `src/kit/audio/events.js`. See [KIT.md](KIT.md#sounds). Check the licence of each file you add.
