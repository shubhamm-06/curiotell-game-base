# Changelog

For: anyone who needs to know which kit version a game was built from.

## Kit 1.0.0: base for all games
- Audio module (src/kit/audio): sounds are found from src/assets/audio, one event table ties them to events, and GameShell plays them. Games call playEvent(name) only.
- Speech bubbles fill the row beside the character (no width cap on tablets), wrap with text-wrap: pretty, break only between words, and keep a rupee amount with the word before and after it ("a ₹60 toy") through non-breaking spaces added in code by glueAmounts. Padding is 10px 14px.
- Question facts use one accessible note card with up to three rows, responsive sizing and a delayed entrance.
- Question screens measure themselves and pack tighter through density levels 0 to 3, so the note card, answers and feedback never overlap on short screens, and the layout check tests every overlap pair at 12 sizes.

- Three step types in one flat list: question (amount, cards or list answers), scene (setup lines and balances) and learn (one new word with an example).
- Content validation with messages that name the step, the limit and what to do.
- Three age tiers (orange 6 to 8, blue 8 to 11, magenta 11 to 15), light and dark themes, and five colour palettes chosen per game.
- One layout for phones (from 375px wide) and tablets or desktops (from 600px wide) that never scrolls, with a single centered column.
- Six DiceBear Adventurer characters, a speech bubble, a hint cloud for feedback and tap-then-know answers.
- Motion presets with reduced and off modes, and canvas-confetti for correct answers and the end screen.
- Playground, one-screen preview and game entry points.
- Checks: lint, token, content, layout, flow, motion and palette checks, with built-in negative tests.
- Scripts to add Fluent Emoji pictures and to export the game copy for review.
