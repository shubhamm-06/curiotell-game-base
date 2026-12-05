# Authoring a game

For: whoever writes `src/content.js`. Run `npm run validate:content` after every edit. Each message names the step and the limit and says what to do. Every limit is in `LIMITS` in `src/kit/steps.js`. The file ships with a placeholder game: replace every line.

## The game object

```js
export const game = {
  meta,                       // id, title, ageLabel, storage { done, audio }
  tier: '1',                  // '1' orange (ages 6 to 8), '2' blue (8 to 11), '3' magenta (11 to 15)
  introMeta: 'One line under the title (80 characters at most)',
  endLine: 'One line on the end screen (80)',
  illustration: 'placeholder', // a picture name: the picture on the intro screen
  scenes: { shared: { facts: [['Label', '10']] } },  // optional: facts that scene and question steps can share by id
  steps: [ /* 3 to 10 questions, 16 steps in all */ ]
}
```

`meta.title` is 50 characters at most, `meta.ageLabel` 24 (for example "Ages 6 to 8"), `meta.id` 60. The two storage keys are `curiotell.<id>.done.v1` and `curiotell.<id>.audio.v1`. There is no theme, palette or character field: the base has one light theme (the tier sets the accent colour) and one guide character.

## Steps

Every step is drawn on the same skeleton: top bar, **question**, **play area**, **guide row**, one gold button. The question and the play area form one group, centred in the height that is left. The guide row holds the character and a bubble that is never empty: before a tap it says what to do, after a tap it says why. See [DESIGN-RULES.md](DESIGN-RULES.md).

| Step | Fields | The question text is | The play area shows | Button |
| --- | --- | --- | --- | --- |
| question | `kind` (`amount`, `cards`, `list`), `prompt` (90), `guide` (80), `opts` (2 to 4), `right` (indexes), `ok` (80), `no` (80), optional `facts` (3), `scene`, `retry` | `prompt` | note card of facts, then the answers | Continue (grey until answered) |
| scene | `type: 'scene'`, `lines` (1 or 2, 80 each), optional `art` (1 to 3), `guide` (80), `scene`, `facts` | the lines | pictures or money, then fact cards | Start (first scene) or Next |
| learn | `type: 'learn'`, `term` (24), `text` (90), optional `example` `{ icon, text (80) }`, optional `guide` (80) | `text` | the term, the example | Got it |

Questions are the progress steps. They fill the progress bar, earn one star each and count toward the minimum of 3. Scene and learn steps never do.

- **Guide line.** A question's `guide` is said before the first tap, `ok` after a right tap and `no` after a not quite tap. A scene or learn step without a `guide` gets a default ("Read the story. Then tap Start.", "Read the new word. Then tap Got it."). Say what to do, not only what you see.
- **Story first.** Before the first question set up the situation: who, what is needed, the numbers. A scene's `art` is a list of 1 to 3 parts: `{ img, label? }` for a picture or `{ money: 500 }` for a note or a coin.
- **Options.** Labels are 24 characters at most.

| Kind | Option fields | Shown as |
| --- | --- | --- |
| `amount` | `{ label, icon? }` | A column of text tiles |
| `list` | `{ label, icon?, img? }` | A column of tiles with an optional icon or picture chip |
| `cards` | `{ img, label, price? }` | Picture cards, 2 to 4. `img` is required. A `price` (1 to 1000) shows a large price tag under the label. Give every card a price, or none. |

- `retry: true`: a not quite tap shows `no`, reveals nothing and keeps every option tappable. Without it a not quite tap shows the right answer.
- `right` lists the index of each right option, from 0.
- **Facts** are `[label (16), value (10), icon?]`. A question shows up to 3 in a note card, a scene in fact cards. Scene facts and a step's own facts together are 3 at most.
- Icon names are in `src/kit/icon-names.js`. Pictures are file names in `src/pictures/`, without `.png`.
- **Money:** whole rupees, 1 to 1000 (a price on a card, or `money` in a scene's `art`). Amounts print with Indian grouping (₹1,000). A note is drawn from ₹10 up, a coin below. Never show rows of ₹1 coins.

### Example

```js
{ type: 'scene', art: [{ img: 'placeholder' }, { money: 500 }], lines: ['Story line goes here.'], guide: 'Guide line goes here.' },
{ type: 'learn', term: 'Term', text: 'Definition goes here.', example: { icon: 'lightbulb', text: 'Example goes here.' } },
{
  kind: 'cards', retry: true,
  prompt: 'Question goes here?',
  guide: 'Say what to tap.',
  opts: [{ img: 'placeholder', label: 'Option A', price: 1000 }, { img: 'placeholder', label: 'Option B', price: 250 }],
  right: [1],
  ok: 'Say why it is right.',
  no: 'Give a hint. Then try again.'
}
```

## Wording rules

| Rule | Detail |
| --- | --- |
| Banned words | incorrect, wrong, mistake(s), fail(ed, s), bad, no. Say "not quite" or "try again". |
| No em dashes, no "course", no "Rs" | Use a comma, a full stop or the ₹ sign. |
| One idea per line | Put the setup in a scene step and keep only the question in the question. |
| Limits are errors | Text is never cut. Shorten it. |

`npm run copy:export` writes `docs/copy-review.md` and `.csv` for review (not committed).
