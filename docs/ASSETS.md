# Assets: pictures, characters, fonts, icons, sound

For: whoever adds pictures to a game or needs the licence and credit for something in it.

| Asset | Source | Licence | Visible credit needed |
| --- | --- | --- | --- |
| Pictures | Microsoft Fluent Emoji (3D) | MIT | No |
| Characters | DiceBear "Adventurer" style by Lisa Wischofsky | CC BY 4.0 | Yes, on the end screen |
| Fonts | Baloo 2 and Nunito through `@fontsource` | OFL 1.1 | No |
| Interface icons | Phosphor Bold through `@iconify-json/ph` | MIT | No |
| Sound | Not built yet | | |

## Pictures

Pictures are PNG files in `src/pictures/`. The folder is empty in the base, so every game downloads the pictures it uses.

| Step | Detail |
| --- | --- |
| Download | `npm run picture -- "Convenience store" "Purse"` (needs internet) |
| Name to give | The Fluent Emoji name as it appears in the Fluent Emoji repository, with its capital letter and spaces, in quotes |
| File written | `src/pictures/convenience_store.png`: lowercase, spaces become underscores |
| Use in content.js | The file name without `.png`: `img: 'convenience_store'` or `illustration: 'purse'` |
| Failure | `Could not fetch <name>: 404 Not Found (<url>)`. The name is wrong. Browse the Fluent Emoji repository on GitHub for the exact folder name. |

Pictures every game needs:

| Picture | Where it shows | Command |
| --- | --- | --- |
| `trophy` | End screen | `npm run picture -- "Trophy"` |
| `glowing_star` | End screen stars | `npm run picture -- "Glowing star"` |
| Your `illustration` | Intro screen | `npm run picture -- "Purse"` |

A missing picture does not crash the game. It shows a dashed box with the name and logs `[CurioTell] Unknown picture: <name>` in the console. The release checklist requires no console errors, so no picture may be missing at release.

## Characters

| Item | Detail |
| --- | --- |
| Package | `@dicebear/adventurer` with `@dicebear/core` |
| Roster | `mira` (default), `kabir`, `anaya`, `veer`, `zoya`, `dev`. Defined in `src/kit/character.js`. |
| Faces | `ask`, `happy`, `oops`. The `oops` face is a curious one, never sad. |
| Choose one | `character: { id: 'kabir' }` in `src/content.js` |
| Licence | CC BY 4.0 |

The credit is part of the licence and must stay visible. The end screen shows this exact line, which lives in `src/kit/credits.js`:

```
Characters: remix of "Adventurer" by Lisa Wischofsky, licensed under CC BY 4.0.
```

Never remove or reword it in a game. If a game changes the line, change `src/kit/credits.js` in the base project and port it (see [KIT.md](KIT.md)).

## Fonts

| Font | Use | Files |
| --- | --- | --- |
| Baloo 2 | Display: titles, question text of the short and medium classes, amounts | weights 700 and 800 |
| Nunito | Body: labels, hints, buttons | weights 700 and 800 |

They are imported at the top of `src/index.css` and bundled into the build, so a game needs no internet to show them.

## Icons

Interface icons are Phosphor Bold, imported as `~icons/ph/<name>-bold` in `src/kit/icons.jsx`. The names a game may use in content are listed in `src/kit/icon-names.js` (see the list in [AUTHORING.md](AUTHORING.md)). To add an icon, add it to both files in the base project.

## Sound

Sound: not built yet. The owner will supply sound effects and background music; files will go in `public/audio/` (reserved, empty).
