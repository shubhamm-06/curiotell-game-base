# Authoring a game

For: whoever writes `src/content.js`. Run `npm run validate:content` after every edit. Each message names the step and the limit and says what to do. Every limit is in `LIMITS` in `src/kit/steps.js`.

## The game object

```js
export const game = {
  meta,                       // id, title, ageLabel, sample, storage { done, audio, review }, reviewSubject, reviewCopy
  tier: '1',                  // '1' orange (ages 6 to 8), '2' blue (8 to 11), '3' magenta (11 to 15)
  introMeta: 'One line under the title (80 characters at most)',
  endLine: 'One line on the end screen (80)',
  illustration: 'purse',      // a picture name
  scenes: { shop: { facts: [['Wallet', '₹80']] } },   // optional: facts that scene and question steps can share by id
  steps: [ /* 3 to 10 progress steps, 16 steps in all */ ]
}
```

There is no theme, palette or character field: the template has one light theme (the tier sets the accent colour) and one guide character.

## Steps

Every step is drawn on the same skeleton: top bar, **question**, **play area**, **guide row**, one gold button. The question and the play area form one group, centred in the height that is left. The guide row holds the character and a bubble that is never empty: before a tap it says what to do, after a tap it says why. See the Design principles in [DESIGN-RULES.md](DESIGN-RULES.md).

| Step | Fields | The question text is | The play area shows | Button |
| --- | --- | --- | --- | --- |
| question | `kind` (`amount`, `cards`, `list`), `prompt` (90), `guide` (80), `opts` (2 to 4), `right` (indexes), `ok` (80), `no` (80), optional `facts` (3), `scene`, `retry` | `prompt` | note card of facts, then the answers | Continue (grey until answered) |
| scene | `lines` (1 or 2, 80 each), optional `art` (1 to 3), `guide` (80), `scene`, `facts` | the lines | pictures or money, then fact cards | Start (first scene) or Next |
| learn | `term` (24), `text` (90), optional `example` `{ icon, text (80) }`, optional `guide` (80) | `text` | the term, the example | Got it |
| pay | `line` (90), `guide`, `ask`, `hint`, `ok` (80 each), `result` (90), `paidGuide` (80), `wallet` (1 to 10), `items` (exactly 2, each with `stall`), `choices` (exactly 3) | `line`, then `result` after Pay | cards, then sum and choices, then the result cards | Pay, then Compare |
| compare | `heading` (90), `compareLine` (80), `pickLabel` (16), `payText`, `leftText` | `heading` | both outcomes side by side | Next |

Question, pay and compare are the progress steps. They fill the progress bar, earn one star each and count toward the minimum of 3. Scene and learn steps never do.

- **Guide line.** A question's `guide` is said before the first tap, `ok` after a right tap and `no` after a not quite tap. A scene or learn step without a `guide` gets a default ("Read the story. Then tap Start."). Say what to do, not only what you see.
- **Story first.** Before the first question set up who, what is needed and how much money. A scene's `art` is a list of 1 to 3 parts: `{ img, label? }` for a picture, `{ stall: 'a', label? }` for a stall, or `{ money: 10 }` for a note or a coin.
- Options: `amount` has `{ label }`. `list` has `{ label, icon? , img? }`. `cards` has `{ img or stall, item?, label, price? }`. `stall: 'a'` or `'b'` draws a market stall (A blue and rounded, B green and pointed) instead of a picture. A `price` (1 to 10) shows a large price tag under the label, and `item` (a picture name) puts a small picture beside the tag, for example the puzzle a stall sells. Give every option a price, or none.
- `retry: true`: a not quite tap shows `no`, reveals nothing and keeps every option tappable. Without it a not quite tap shows the right answer.
- Option labels are 24 characters at most. Icon names are in `src/kit/icon-names.js`. Pictures are names in `src/pictures/`.
- Money: use whole rupees. The wallet is one note (up to ₹10) and the change one coin. Never write the change in content: it is computed.

### Pay and compare example

```js
{
  type: 'pay',
  line: 'Pick a puzzle. How much will you have left?',
  guide: 'The puzzles are the same. You can pick either one.',      // before a pick
  ask: 'You give a ₹10 note. How much money comes back?',           // after a pick
  hint: 'Shaded blocks are paid. Count the blocks that are left.',  // after a not quite choice, with the block bar
  ok: 'Yes! ₹10 take away ₹{price} leaves ₹{left}.',                // after a right choice
  result: 'You paid ₹{price}. You have ₹{left} left.',              // replaces the question after Pay
  paidGuide: 'The stall keeps ₹{price}. ₹{left} comes back to your wallet.',
  wallet: 10,
  items: [{ img: 'puzzle', stall: 'a', label: '₹4 puzzle', price: 4 }, { img: 'puzzle', stall: 'b', label: '₹7 puzzle', price: 7 }],  // stall: the variant shown on the result card. Keep the same variant for the same stall on every screen.
  choices: [3, 4, 6]          // must hold wallet minus each price. The remainder is never written: it is computed.
},
{ type: 'compare', heading: 'Both choices work. Here is what changes.', compareLine: 'Same puzzle. The ₹4 stall leaves you ₹3 more.', pickLabel: 'Your pick', payText: 'Pay ₹{price}', leftText: '₹{left} left' }
```

`guide`, `ask`, `hint`, `ok`, `result`, `paidGuide`, `payText` and `leftText` may use `{price}` and `{left}` only. Their length is checked with the numbers filled in, for each item. A compare step needs a pay step before it and shows both of that step's items. The block bar (10 blocks, `price` shaded) shows only after a not quite choice.

## Wording rules

| Rule | Detail |
| --- | --- |
| Banned words | incorrect, wrong, mistake(s), fail(ed, s), bad, no. Say "not quite" or "try again". |
| No em dashes, no "course", no "Rs" | Use a comma, a full stop or the ₹ sign. |
| One idea per line | Put the setup in a scene step and keep only the question in the question. |
| Limits are errors | Text is never cut. Shorten it. |

`src/content.js` holds a short sample with one step of each type. Replace it. `npm run copy:export` writes `docs/copy-review.md` and `.csv` for review (not committed).
