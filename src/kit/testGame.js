// Fixture steps for the unit tests of the retry, pay and compare logic. Tests use this, not src/content.js, so they keep working in any game.
export const steps = [
  { kind: 'cards', retry: true, prompt: 'Which stall charges less?', guide: 'Look at both price tags. Tap the stall that asks for less.', opts: [{ stall: 'a', item: 'puzzle', label: 'Stall A', price: 5 }, { stall: 'b', item: 'puzzle', label: 'Stall B', price: 8 }], right: [0], ok: 'Yes! ₹5 is less than ₹8, so this stall charges less.', no: 'Read both prices. Which number is smaller?' },
  { type: 'pay', line: 'Pick a puzzle. How much will you have left?', guide: 'The puzzles are the same. You can pick either one.', ask: 'You give a ₹10 note. How much money comes back?', hint: 'Shaded blocks are paid. Count the blocks that are left.', ok: 'Yes! ₹10 take away ₹{price} leaves ₹{left}.', result: 'You paid ₹{price}. You have ₹{left} left.', paidGuide: 'The stall keeps ₹{price}. ₹{left} comes back to your wallet.', wallet: 10, choices: [2, 5, 8],
    items: [{ img: 'puzzle', label: '₹5 puzzle', price: 5 }, { img: 'puzzle', label: '₹8 puzzle', price: 8 }] },
  { type: 'compare', heading: 'Both choices work. Here is what changes.', compareLine: 'Same puzzle. The ₹5 stall leaves you ₹3 more.', pickLabel: 'Your pick', payText: 'Pay ₹{price}', leftText: '₹{left} left' }
]
