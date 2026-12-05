// Placeholder game. Replace every line below when you start a new game (see docs/NEW-GAME.md).
// Steps: a scene, a learn card and three questions (amount, cards, list). Run `npm run validate:content` after editing.
// See docs/AUTHORING.md for the step types, fields and limits.
const id = 'curiotell-game'
const meta = Object.freeze({
  id,
  title: 'Game title',
  ageLabel: 'Ages X to Y',
  storage: Object.freeze({
    done: `curiotell.${id}.done.v1`,
    audio: `curiotell.${id}.audio.v1`
  })
})

export const game = {
  meta,
  tier: '1', // '1' orange (ages 6 to 8), '2' blue (8 to 11), '3' magenta (11 to 15)
  introMeta: 'One line about the game goes here.', // under the title on the intro screen
  endLine: 'One line about the idea of the game goes here.', // on the end screen
  illustration: 'placeholder', // the picture on the intro screen: a file name in src/pictures/
  steps: [
    // Scene: the story. Replace the lines and the picture. `art` may hold 1 to 3 pictures or amounts of money, for example { money: 500 }.
    {
      type: 'scene',
      art: [{ img: 'placeholder' }],
      lines: ['Story line goes here.'],
      guide: 'Guide line goes here. Say what to do.'
    },
    // Learn: one new word with an example. Replace the term, the definition and the example, or delete the example.
    {
      type: 'learn',
      term: 'Term',
      text: 'Definition goes here.',
      example: { icon: 'lightbulb', text: 'Example goes here.' },
      guide: 'Guide line goes here. Say what to do.'
    },
    // Question, amount: tiles with text. Replace the question, the options and the lines. `right` lists the index of each right option.
    // `guide` is said before a tap, `ok` after a right tap and `no` after a not quite tap.
    {
      kind: 'amount',
      prompt: 'Amount question goes here?',
      guide: 'Guide line goes here. Say what to tap.',
      opts: [{ label: 'Option A' }, { label: 'Option B' }, { label: 'Option C' }],
      right: [1],
      ok: 'Right answer line goes here.',
      no: 'Not quite line goes here.'
    },
    // Question, cards, with retry: a not quite tap shows `no` and the child can try again. Replace the pictures and the labels.
    // Add price: 10 to every card of the question to show a price tag.
    {
      kind: 'cards',
      retry: true,
      prompt: 'Cards question goes here?',
      guide: 'Guide line goes here. Say what to tap.',
      opts: [{ img: 'placeholder', label: 'Option A' }, { img: 'placeholder', label: 'Option B' }],
      right: [0],
      ok: 'Right answer line goes here.',
      no: 'Try again line goes here.'
    },
    // Question, list: tiles with an optional icon or picture. Replace the question, the options and the lines.
    {
      kind: 'list',
      prompt: 'List question goes here?',
      guide: 'Guide line goes here. Say what to tap.',
      opts: [{ icon: 'star', label: 'Option A' }, { icon: 'target', label: 'Option B' }, { icon: 'tag', label: 'Option C' }],
      right: [2],
      ok: 'Right answer line goes here.',
      no: 'Not quite line goes here.'
    }
  ]
}
