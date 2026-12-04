// Kit sample "Buy a puzzle". Ages 6 to 8, guided, about 2 minutes. Replace everything below when you start a new game (see docs/NEW-GAME.md).
// Steps: one of each type: scene, learn, question (with retry), pay, compare. Run `npm run validate:content` after editing.
// See docs/AUTHORING.md for step types, fields and limits.
const id = 'curiotell-kit-sample'
const title = 'Kit sample'
const meta = Object.freeze({
  id,
  title,
  ageLabel: 'Ages 6 to 8',
  sample: true,
  storage: Object.freeze({
    done: `curiotell.${id}.done.v1`,
    audio: `curiotell.${id}.audio.v1`,
    review: `curiotell.${id}.review.v1`
  }),
  reviewSubject: `${title} review`,
  reviewCopy: Object.freeze({
    question: { text: 'How was this game?', draft: true },
    rating: { text: 'Choose a star rating.', draft: true },
    more: { text: 'What did you like?', draft: true },
    placeholder: { text: 'Write a note (optional)', draft: true },
    send: { text: 'Send', draft: true },
    skip: { text: 'Skip', draft: true },
    thanks: { text: 'Thank you!', draft: true }
  })
})

export const game = {
  meta,
  tier: '1',
  introMeta: 'Two stalls, one puzzle. Pick a stall and pay.',
  endLine: 'A lower price leaves you more money in your wallet.',
  illustration: 'purse',
  steps: [
    // Story: who, what is needed, how much money.
    {
      type: 'scene',
      art: [{ img: 'purse' }, { money: 10 }],
      lines: ['You want a puzzle.', 'You have ₹10 in your wallet.'],
      guide: 'Look at your wallet and your ₹10 note. Then tap Start.'
    },
    // One new word, with an example.
    {
      type: 'learn',
      term: 'Price',
      text: 'A price is how much money a thing costs.',
      example: { icon: 'tag', text: 'A puzzle with a ₹4 tag costs ₹4.' },
      guide: 'Read the new word. Then tap Got it.'
    },
    // A question that lets the child try again. `guide` is said before a tap, `ok` and `no` after it.
    {
      kind: 'cards',
      retry: true,
      prompt: 'Which stall charges less for the puzzle?',
      guide: 'Look at both price tags. Tap the stall that asks for less.',
      opts: [{ stall: 'a', item: 'puzzle', label: 'Stall A', price: 4 }, { stall: 'b', item: 'puzzle', label: 'Stall B', price: 7 }],
      right: [0],
      ok: 'Yes! ₹4 is less than ₹7, so this stall charges less.',
      no: 'Read both prices. Which number is smaller?'
    },
    // Pick a puzzle, predict the change, pay. Each item names its stall variant: the first stall is always A (blue), the second B (green).
    // Lines may use {price} and {left}. The change is wallet minus price and is never written here. `choices` must hold every change.
    {
      type: 'pay',
      line: 'Pick a puzzle. How much will you have left?',
      guide: 'The puzzles are the same. You can pick either one.',
      ask: 'You give a ₹10 note. How much money comes back?',
      hint: 'Shaded blocks are paid. Count the blocks that are left.',
      ok: 'Yes! ₹10 take away ₹{price} leaves ₹{left}.',
      result: 'You paid ₹{price}. You have ₹{left} left.',
      paidGuide: 'The stall keeps ₹{price}. ₹{left} comes back to your wallet.',
      wallet: 10,
      items: [{ img: 'puzzle', stall: 'a', label: '₹4 puzzle', price: 4 }, { img: 'puzzle', stall: 'b', label: '₹7 puzzle', price: 7 }],
      choices: [3, 4, 6]
    },
    // Both outcomes side by side, from the same wallet.
    {
      type: 'compare',
      heading: 'Both choices work. Here is what changes.',
      compareLine: 'Same puzzle. The ₹4 stall leaves you ₹3 more.',
      pickLabel: 'Your pick',
      payText: 'Pay ₹{price}',
      leftText: '₹{left} left'
    }
  ]
}
