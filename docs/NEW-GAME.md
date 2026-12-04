# Start a new game

For: whoever builds the next CurioTell game.

**A new game is a copy of this folder with `src/content.js` and the pictures replaced.** Everything else stays. `src/content.js` holds a short sample (one step of each type) to replace.

## 1. Copy and install

Copy the folder, start its own git history (`git init`), then:

```sh
npm install
```

## 2. Write the spec, before any build

Write the game screen by screen first, in a table. One row per screen, intro and end included. Do not touch `src/content.js` or fetch a picture until the spec is done.

| Screen | Picture | Words | Tap | Result |
| --- | --- | --- | --- | --- |
| 1. Story | A wallet and a ₹10 note | "You want a puzzle." "You have ₹10 in your wallet." Guide: "Look at your wallet and your ₹10 note. Then tap Start." | Start | Next screen |
| 2. Question | Two stalls, each with a puzzle and a price tag | Question, guide before a tap, `ok` and `no` after a tap | A stall | Right: check and `ok`. Not quite: `no`, try again. |

- **Picture:** what is drawn, as a 3dicons name or a kit part (Stall, Money). **Words:** every line the child sees, including the guide before and after a tap. **Tap:** the one thing to tap. **Result:** what changes, and what the guide says why.
- The step type of each screen (scene, learn, question, pay, compare) goes next to its number. See [AUTHORING.md](AUTHORING.md) for the fields and limits.

## 3. Check every screen of the spec against the design principles

Go through every row against the eleven **Design principles** at the top of [DESIGN-RULES.md](DESIGN-RULES.md). Ask of each screen: does everything on it teach or can be tapped, does the guide say what to do and why, is the story set up before the first question, is there one idea, do counting aids wait for a not quite answer, does a result show only the result, are related things together, do the states look different, do things that differ look different, and would a 6 year old understand it alone? A screen that fails one is not ready: fix the spec, then build. The checks later catch only part of this.

## 4. Replace the content

1. Edit `src/content.js` to match the spec: `meta` (`id`, `title`, `ageLabel`, `sample: false`, the three storage keys `done`, `audio`, `review`), `tier`, `introMeta`, `endLine`, `illustration`, `scenes` and `steps`.
2. Name the game in `package.json` (`name`) and the `<title>` in `index.html`.
3. Do not copy screen code into the game and do not edit `src/kit/`. A game that needs something new changes the kit (see [KIT.md](KIT.md#changing-the-kit)).

## 5. Replace the pictures

`npm run picture -- <3dicons-slug> <output-name>` downloads one picture from 3dicons.co into `src/pictures/` (see [ASSETS.md](ASSETS.md)). Every game needs `trophy`, `glowing_star` and its `illustration`. A pay step also uses `backpack`. Delete the pictures the new game does not use.

Sounds go in `src/assets/audio/` (see [KIT.md](KIT.md#sounds)).

## 6. Check and build

```sh
npm run validate:content
npm run check
```

`npm run check` runs lint, tests, token check, content validation, the validator self-test, the build and `check:play`. `check:play` plays the new game at three sizes and fails on scroll, clipping, overlap, spacing, an empty card, an empty guide bubble or a dead gap. It also plays a fixture game, so the kit itself is checked on every step type.

Last, read every screen of the built game once more against the spec.

The build is `dist/`: host it on a static web server, with `index.html` at the root. Check the sounds on a device with audio on. The checks do not play sound.
