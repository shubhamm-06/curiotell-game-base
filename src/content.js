// SAMPLE GAME. Replace this file's meta and steps when starting a new game.
const id = 'money-adventure'
const title = 'Money Adventure'
const meta = Object.freeze({
  id,
  title,
  ageLabel: 'Ages 8 to 11',
  sample: true,
  storage: Object.freeze({
    save: `curiotell.${id}.save.v1`,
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

// A game is a flat list of steps. Run `npm run validate:content` after editing.
// Step types: question (default), scene, and learn. See docs/AUTHORING.md for fields and limits.
export const game = {
  meta,
  tier: '2',
  introMeta: 'Make smart choices as you explore.',
  endLine: 'Great choices build money skills.',
  illustration: 'purse',
  character: { id: 'mira' },
  scenes: { wallet: { facts: [['Wallet', '₹80'], ['Account', '₹120']] } },
  steps: [
    { type: 'scene', scene: 'wallet', lines: ['You have ₹80 in your wallet and ₹120 in your account.'] },
    { type: 'learn', term: 'Saving', text: 'Saving means keeping some money for later.', example: { icon: 'piggy-bank', text: 'You keep ₹20 of your pocket money for next month.' } },
    { kind: 'amount', type: 'Choose the correct answer', scene: 'wallet', prompt: 'Which choice keeps money for later?', opts: [{ label: 'Spend' }, { label: 'Save' }, { label: 'Share' }], right: [1], ok: 'Saving keeps money for later.', no: 'Think about the goal.' },
    { kind: 'cards', type: 'Choose the correct answer', prompt: 'Which place sells fresh fruit?', opts: [{ img: 'convenience_store', label: 'Small shop' }, { img: 'purse', label: 'A wallet' }], right: [0], ok: 'A small shop can sell fresh fruit.', no: 'A wallet holds money, not fruit.' },
    { kind: 'list', type: 'Match the following · 1 of 2', prompt: 'Which item is a need for school?', opts: [{ icon: 'book-open', label: 'Notebook' }, { icon: 'gift', label: 'Toy' }], right: [0], ok: 'A notebook helps with schoolwork.', no: 'A toy is fun, but it is not schoolwork.' }
  ]
}
