# Changelog

For: anyone who needs to know which kit version a game was built from.

## Kit 3.1.0

- Add a short agent guide and a game spec template keyed to `src/content.js`.
- Clarify which sound mappings a game can edit.
- Add `check:game`, shorten validator self-test output and drop obsolete play assertions.
- Fix icon registration for files with LF or CRLF line endings.

## Kit 3.0.0: a clean game boilerplate
Breaking for content, for `npm run picture` and for the removed code.
- **One mechanic removed.** The two step types of the earlier game are gone, with their screens, reducer phases, drawn parts, travel animation, tokens, CSS, strings, validator cases, tests and play checks. Steps are scene, learn and question (amount, cards, list, with retry).
- **Cards** require `img`. `price` stays optional and shows a price tag. A card has no other fields than `img`, `label` and `price`.
- **Money.** The limit is ₹1,000 (was ₹10), for a card price and for a note or coin in a scene. A note grows to fit four digits and prints as ₹1,000. A note is drawn from ₹10 up, a coin below.
- **Placeholder content.** `src/content.js` is a neutral game: "Game title", one scene, one learn step and three questions. The validator cases, the play fixture and the unit tests use neutral text too.
- **Meta.** `sample`, `reviewSubject`, `reviewCopy` and `storage.review` are removed, and so are the older `questions` alias and the `6-8`, `8-11` and `11-15` tier names: use `steps` and tiers `1`, `2`, `3`.
- **Pictures** are straight, never tilted. `npm run picture` downloads the 3dicons "front" angle in "color" style (`front-color`) and fails with a message if an icon has none. `trophy` and `glowing_star` are re-downloaded in the front angle and recoloured gold, so they read as a reward. `placeholder.png` is a plain shape for the intro, scenes and cards. The earlier game's pictures are deleted.
- **Sounds.** `audio/events.js` keeps generic events only: `ui.*`, `feedback.*`, `coin.drop`, `finish.celebrate`. The unused sound is deleted and the one with an old-game name is now `sfx-open.wav`.
- **Docs** are rewritten for the boilerplate. `docs/NEW-GAME.md` sets the order of work and `docs/KIT.md` lists the files to touch for a new step type.
