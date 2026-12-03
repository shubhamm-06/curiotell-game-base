# Authoring: the content.js reference

For: whoever writes the content of a game. Read it before you edit `src/content.js`, and run `npm run validate:content` after every edit.

A game is one `game` object with some settings and a flat list of `steps`. There are three step types: question, scene and learn.

## Game fields

| Field | Required | Allowed values and limit |
| --- | --- | --- |
| `id` | yes | Text, 60 characters |
| `title` | yes | Text, 50 characters. Shown on the intro screen. |
| `tier` | yes | `'1'`, `'2'` or `'3'` (the age bands `'6-8'`, `'8-11'` and `'11-15'` are also accepted) |
| `palette` | no | An id from `src/kit/palettes.js`: `slate` (default), `candy`, `jungle`, `ocean`, `space` |
| `theme` | no | `'light'` or `'dark'` |
| `character` | no | `{ id: 'mira' }`. Ids: `mira` (default), `kabir`, `anaya`, `veer`, `zoya`, `dev`. An unknown id falls back to `mira` and logs a warning. |
| `ageLabel` | yes | Text, 24 characters, for example `'Ages 8 to 11'` |
| `introMeta` | yes | Text, 80 characters, the line under the title |
| `endLine` | yes | Text, 80 characters, shown on the end screen |
| `illustration` | yes | A picture name for the intro screen (see [ASSETS.md](ASSETS.md)) |
| `scenes` | no | A dictionary of fact sets reused across steps (see "Scenes and facts") |
| `steps` | yes | 3 to 10 question steps, 16 steps of all types at most |

An unknown field fails validation with `unknown field "..."`. The older name `questions` still works as an alias of `steps`.

## Step types

| Type | How you write it | Use it for |
| --- | --- | --- |
| question | `kind: 'amount'`, `'cards'` or `'list'` (no `type` needed) | One question with 2 to 4 answers |
| scene | `type: 'scene'` | Setup lines and balances. No answers. |
| learn | `type: 'learn'` | One new word with a definition and an optional example |

The progress bar and the star counter count question steps only. A scene or learn step never changes them and never earns a star. The button on the first scene of a game says "Start", later scenes say "Next", and a learn step says "Got it".

### Question

| Field | Required | Limit and rules |
| --- | --- | --- |
| `kind` | yes | `'amount'` (text answers, optional icon), `'cards'` (picture and label) or `'list'` (text answers, optional picture or icon) |
| `prompt` | yes | The question, 90 characters. Only the question: setup goes in a scene. |
| `opts` | yes | 2 to 4 options. Each has `label` (24 characters). `cards` options also need `img`. `icon` is optional (a name from `src/kit/icon-names.js`). `list` options may have `img`. |
| `right` | yes | Indexes of the right options, starting at 0, for example `[1]` |
| `ok` | yes | The hint after a right answer, 80 characters |
| `no` | yes | The hint after a not-quite answer, 80 characters. It also explains the right answer. |
| `scene` | no | A scene id. Its facts appear in the note card above the answers. |
| `facts` | no | Own facts, shown after the scene facts. Scene facts plus own facts: 3 at most. |
| `type` | no | The chip label. Leave it out for "Choose the correct answer". For a matching game use `'Match the following · 1 of 2'` (with the middle dot). Any other text fails validation. |

If one option has an icon, give every option of that question an icon.

Icon names: `coins`, `piggy-bank`, `wallet`, `bank`, `storefront`, `shopping-cart`, `shopping-bag`, `gift`, `hand-coins`, `hand-heart`, `handshake`, `receipt`, `tag`, `calculator`, `chart-line-up`, `target`, `lock`, `house`, `bus`, `pizza`, `book-open`, `star`, `trophy`, `lightbulb`, `check`, `check-circle`, `x`, `arrow-right`, `play`, `arrow-counter-clockwise`, `swap`, `backpack`, `ticket`, `bicycle`, `plant`, `scales`, `clock`, `calendar`, `question`, `sparkle`.

### Scene

| Field | Required | Limit and rules |
| --- | --- | --- |
| `type` | yes | `'scene'` |
| `lines` | yes | 1 or 2 lines, 80 characters each |
| `scene` | no | A scene id, to show its facts in the scene fact cards |
| `facts` | no | Own facts. Scene facts plus own facts: 3 at most. 1 or 2 facts sit in one row, 3 form a 2 by 2 grid. |

### Learn

| Field | Required | Limit and rules |
| --- | --- | --- |
| `type` | yes | `'learn'` |
| `term` | yes | One word or short phrase, 24 characters. One term per step. |
| `text` | yes | The definition, 90 characters, one sentence |
| `example` | no | `{ icon, text }`. `text` is 80 characters. `icon` is optional (from `icon-names.js`). |

### Scenes and facts

`scenes` holds balances you use in several steps. A step uses one with `scene: 'wallet'`. A fact is `[label, value]`, with an optional third `icon` name. Values are displayed exactly as written. If omitted, the card uses the `coins` icon. Unknown fact icons fall back to `coins` and log one console warning.

```js
scenes: { wallet: { facts: [['Wallet', '₹80'], ['Account', '₹120']] } }
```

Scene ids use letters, numbers and hyphens only.

## All limits

| What | Limit |
| --- | --- |
| Question (`prompt`) | 90 characters |
| Option label | 24 characters, 2 to 4 options |
| Context: scene line | 80 characters, 1 or 2 lines |
| Context: learn definition, example | 90, 80 characters |
| Hint (`ok`, `no`) | 80 characters |
| Fact label, fact value | 16, 10 characters |
| Facts on one screen | 1 to 3 |
| Fact icon | Optional registry name from `src/kit/icon-names.js`; defaults to `coins` |
| Learn term | 24 characters |
| Question steps | 3 to 10 |
| All steps | 16 |

Over a limit is a validation error, never a cut. Text is never truncated or clipped.

Question text picks its own size from its length. You do not set it.

| Class | Length | Text size on a phone |
| --- | --- | --- |
| short | up to 40 characters | 24px |
| medium | 41 to 65 characters | 20px |
| long | 66 to 90 characters | 18px |

## Wording rules

| Rule | Detail |
| --- | --- |
| Friendly wording | Feedback encourages. Say what to look at again, not what went wrong. Use "not quite" and "try again". |
| Banned words | `incorrect`, `wrong`, `mistake`, `mistakes`, `fail`, `failed`, `fails`, `bad` and `no`. The validator rejects them in any text the player reads. |
| No "course" | The word "course" is rejected too. |
| No em dashes | Use a comma or a full stop. |
| Rupees | Write the sign `₹`, never `Rs`. |
| One idea per screen | A screen asks one thing, defines one word or sets one scene. |
| Say numbers once | Put amounts in scene facts. The question points at them: "How much is in each account?" |

Split a long beat. A beat with a setup, a definition and a question is three steps: a scene, a learn and a question. A beat with several sub-answers is one scene and several short questions that share its scene id. Never write one long question with several parts. The tier 3 example below is this pattern.

## Writing for each tier

| Tier | Ages | Colour | What the example below does |
| --- | --- | --- | --- |
| 1 | 6 to 8 | Orange | Short questions (the first is 25 characters), one idea per screen, two to four plain options, a learn card without an example, no facts |
| 2 | 8 to 11 | Blue | A scene with two balances shown as cards, a learn card with an example, all three question kinds |
| 3 | 11 to 15 | Magenta | A learn card with an example, a scene with three facts, three short questions that share it |

## Pictures

`img` and `illustration` take a picture name such as `'convenience_store'` (lowercase, underscores). The file must exist in `src/pictures/`. A missing picture shows a dashed box with its name and logs `Unknown picture` in the console. Add pictures with the script in [ASSETS.md](ASSETS.md). The end screen always needs `trophy` and `glowing_star`.

## Worked example: tier 1

Pictures used: `purse` (the intro).

```js
export const game = {
  id: 'little-savers', title: 'Little Savers', tier: '1', palette: 'candy', character: { id: 'kabir' },
  ageLabel: 'Ages 6 to 8', introMeta: 'Help Mina save for a toy.', endLine: 'Great choices build money skills.', illustration: 'purse',
  steps: [
    { type: 'learn', term: 'Saving', text: 'Saving means keeping some money for later.' },
    { kind: 'amount', prompt: 'Which stall charges less?', opts: [{ label: '₹5 stall' }, { label: '₹8 stall' }], right: [0], ok: 'The ₹5 stall costs less.', no: 'Compare the two prices again.' },
    { kind: 'amount', prompt: 'Mina has ₹40 and wants a ₹60 toy. Which plan helps her get the toy sooner than the others?', opts: [{ label: 'Save ₹5 each week' }, { label: 'Spend it today' }], right: [0], ok: 'Saving each week gets her there.', no: 'Look at how the plan adds up.' },
    { kind: 'amount', prompt: 'Mina wants a toy next week. Which choice helps her save the most money?', opts: [{ label: 'Save a little every week' }, { label: 'Keep it in a safe place!' }, { label: 'Buy a toy right away now' }, { label: 'Give it away to a friend' }], right: [0], ok: 'Saving a little each week adds up.', no: 'Think about what helps most.' }
  ]
}
```

## Worked example: tier 2

This is `src/content.js` as shipped in the base. It uses all three step types and all three question kinds. Pictures used: `purse` (the intro) and `convenience_store`.

```js
export const game = {
 id:'money-adventure', title:'Money Adventure', tier:'2', introMeta:'Make smart choices as you explore.', endLine:'Great choices build money skills.', ageLabel:'Ages 8 to 11', illustration:'purse', character:{id:'mira'},
 scenes:{ wallet:{ facts:[['Wallet','₹80'],['Account','₹120']] } },
 steps:[
  {type:'scene',scene:'wallet',lines:['You have ₹80 in your wallet and ₹120 in your account.']},
  {type:'learn',term:'Saving',text:'Saving means keeping some money for later.',example:{icon:'piggy-bank',text:'You keep ₹20 of your pocket money for next month.'}},
  {kind:'amount',type:'Choose the correct answer',scene:'wallet',prompt:'Which choice keeps money for later?',opts:[{label:'Spend'},{label:'Save'},{label:'Share'}],right:[1],ok:'Saving keeps money for later.',no:'Think about the goal.'},
  {kind:'cards',type:'Choose the correct answer',prompt:'Which place sells fresh fruit?',opts:[{img:'convenience_store',label:'Small shop'},{img:'purse',label:'A wallet'}],right:[0],ok:'A small shop can sell fresh fruit.',no:'A wallet holds money, not fruit.'},
  {kind:'list',type:'Match the following · 1 of 2',prompt:'Which item is a need for school?',opts:[{icon:'book-open',label:'Notebook'},{icon:'gift',label:'Toy'}],right:[0],ok:'A notebook helps with schoolwork.',no:'A toy is fun, but it is not schoolwork.'}
 ]
}
```

## Worked example: tier 3

Pictures used: `purse` (the intro).

```js
export const game = {
  id: 'work-pay-plan', title: 'Work Pay Plan', tier: '3', palette: 'ocean', character: { id: 'zoya' },
  ageLabel: 'Ages 11 to 15', introMeta: 'Plan your pay and your loan.', endLine: 'Great choices build money skills.', illustration: 'purse',
  scenes: { 'plan-split': { facts: [['Main account', '₹700'], ['Second account', '₹0'], ['Work pay', '₹350']] } },
  steps: [
    { type: 'learn', term: 'Loan', text: 'A loan is money you borrow and agree to pay back.', example: { icon: 'handshake', text: 'You borrow ₹500 and give it back on Friday.' } },
    { type: 'scene', scene: 'plan-split', lines: ['Your work pay came in today.', 'You also have a loan to pay back.'] },
    { kind: 'amount', scene: 'plan-split', prompt: 'How much is in each account?', opts: [{ label: '₹700 and ₹0' }, { label: '₹350 and ₹350' }, { label: '₹0 and ₹700' }], right: [0], ok: 'The main account has ₹700.', no: 'Look at the two accounts again.' },
    { kind: 'amount', scene: 'plan-split', prompt: 'How much did you earn for work?', opts: [{ label: '₹200' }, { label: '₹350' }, { label: '₹700' }], right: [1], ok: 'Your work pay was ₹350.', no: 'Check the work pay again.' },
    { kind: 'amount', scene: 'plan-split', prompt: 'What needs to be paid back?', opts: [{ label: '₹200' }, { label: '₹350' }, { label: '₹700' }], right: [0], ok: 'The loan due is ₹200.', no: 'Check the loan due again.' }
  ]
}
```

## Validation

`npm run validate:content` checks `src/content.js` and prints one line per problem. Each line names the step, the limit and what to do.

| Message | Fix |
| --- | --- |
| `Step 4: question is 112 characters (limit 90). Put the setup in a scene step before it and keep only the question here.` | Move the setup to a scene |
| `Step 1: scene has 3 lines (limit 2). Split it into two scene steps, or move a definition into a learn step.` | Split the scene |
| `Step 3: scene "wallett" is not defined. Add it to scenes in content.js, or fix the id. Known scenes: wallet.` | Fix the id |
| `Game: palette must be one of "slate", "candy", "jungle", "ocean", "space".` | Use a listed palette |
| `Game: 2 question steps (minimum 3). Add more question steps. Scene and learn steps do not count.` | Add questions |

Details of every check are in [CHECKS.md](CHECKS.md).
