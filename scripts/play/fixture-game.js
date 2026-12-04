// A small game for check:play. It has every step type and every question kind, a question with 3 facts and 4 options,
// picture cards with 2, 3 and 4 options, and a pay and compare pair. The strings are realistic, not the longest the schema allows.
// It is validated with the same schema as a real game before it is played.
import { game as base } from '../../src/content.js'

export const game = {
  meta: { ...base.meta, id: 'play-fixture', title: 'Play check fixture', storage: { done: 'curiotell.play-fixture.done.v1', audio: 'curiotell.play-fixture.audio.v1', review: 'curiotell.play-fixture.review.v1' } },
  tier: '1',
  introMeta: 'Every step type and question kind.',
  endLine: 'Every step type was played.',
  illustration: 'purse',
  scenes: { shop: { facts: [['Wallet', '₹80'], ['Price', '₹35'], ['Saved', '₹20']] } },
  steps: [
    { type: 'scene', scene: 'shop', art: [{ img: 'purse', label: 'Purse' }, { money: 10 }, { stall: 'a', label: 'Market stall' }], lines: ['Mira is at the market.', 'She has money to spend and to keep.'], guide: 'Look at the purse, the note and the stall. Then tap Start.' },
    { type: 'learn', term: 'Change', text: 'Change is the money you get back after you pay.', guide: 'Read the new word. Then tap Got it.', example: { icon: 'coins', text: 'You pay ₹10 for a ₹7 toy and get ₹3 back.' } },
    { kind: 'amount', prompt: 'Mira pays ₹35 from her ₹80. How much is left?', guide: 'Read the facts. Tap the amount that is left.', facts: [['Wallet', '₹80'], ['Price', '₹35'], ['Saved', '₹20']], opts: [{ label: '₹35' }, { label: '₹45' }, { label: '₹55' }, { label: '₹115' }], right: [1], ok: 'Right. 80 take away 35 is 45.', no: 'Take 35 away from 80 and count.' },
    { kind: 'cards', retry: true, prompt: 'Which one is a good place to buy a puzzle?', guide: 'Look at the three pictures. Tap the shop.', opts: [{ stall: 'a', label: 'Corner shop' }, { img: 'purse', label: 'Wallet' }, { img: 'trophy', label: 'Prize' }], right: [0], ok: 'A shop sells puzzles.', no: 'Think about where things are sold.' },
    { kind: 'list', prompt: 'Which of these can you do with money?', guide: 'Read the four choices. Tap the one you can buy.', opts: [{ icon: 'piggy-bank', label: 'Save it' }, { img: 'puzzle', label: 'Buy a puzzle' }, { icon: 'gift', label: 'Give a gift' }, { icon: 'book-open', label: 'Read a book' }], right: [1], ok: 'You can buy a puzzle.', no: 'Pick the one you can buy.' },
    { kind: 'cards', prompt: 'Which stall charges the least?', guide: 'Look at all four price tags. Tap the least.', opts: [{ stall: 'a', item: 'puzzle', label: 'Stall A', price: 9 }, { stall: 'b', item: 'puzzle', label: 'Stall B', price: 6 }, { stall: 'a', item: 'puzzle', label: 'Stall C', price: 4 }, { stall: 'b', item: 'puzzle', label: 'Stall D', price: 7 }], right: [2], ok: '₹4 is the least.', no: 'Read all four price tags again.' },
    { type: 'scene', lines: ['Now it is time to shop.'], art: [{ stall: 'b' }] },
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
      items: [{ img: 'puzzle', stall: 'a', label: '₹5 puzzle', price: 5 }, { img: 'puzzle', stall: 'b', label: '₹8 puzzle', price: 8 }],
      choices: [2, 5, 8]
    },
    { type: 'compare', heading: 'Both choices work. Here is what changes.', compareLine: 'Same puzzle. The ₹5 stall leaves you ₹3 more.', pickLabel: 'Your pick', payText: 'Pay ₹{price}', leftText: '₹{left} left' }
  ]
}
