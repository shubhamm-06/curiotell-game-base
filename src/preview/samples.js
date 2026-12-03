// Preview samples. Every sample is one step in the same shape as content.js, so the validator can check it.
// A question sample holds its options for all three kinds (amount, cards, list) so every kind can be previewed.
// `right` lists the right answers per kind, so the right answer always matches the question.
// Samples may use their own scenes. Pictures that are not downloaded show the dashed fallback box.
const text = labels => labels.map(label => ({ label }))
const withIcons = (labels, icons) => labels.map((label, i) => ({ icon: icons[i], label }))
const pictures = ['convenience_store', 'money_bag', 'trophy', 'glowing_star']
const cards = labels => labels.map((label, i) => ({ img: pictures[i % pictures.length], label }))
const all = labels => ({ amount: text(labels), cards: cards(labels), list: text(labels) })
const sameRight = right => ({ amount: right, cards: right, list: right })
const icons4 = ['shopping-cart', 'piggy-bank', 'gift', 'star']

// Stress text. 24 character labels and a feedback line close to the 80 character limit.
const long24 = ['A picture choice with 24', 'Another picture choice24', 'The third picture choice', 'Fourth picture choice 24']
const worstLine = 'This choice helps you make a careful plan with money and build a useful habit.'
const prompt = 'Which choice helps you save?'
const ok = 'Saving keeps money for later.'
const no = 'Think about the goal.'

// Scenes that samples share, in the same shape as the scenes dictionary in content.js.
export const sampleScenes = {
  'plan-wallet': { facts: [['Wallet', '₹80'], ['Account', '₹120']] },
  'plan-split': { facts: [['Main account', '₹700'], ['Second account', '₹0'], ['Work pay', '₹350']] }
}

// Save is the second option in every default list and the first card is the shop, so the right answers are:
const saveRight = sameRight([1])
const base = { type: 'question', tier: '2', prompt, ok, no }
const normalOpts = { amount: text(['Spend', 'Save', 'Share']), cards: [{ img: 'convenience_store', label: 'Spend it' }, { img: 'money_bag', label: 'Save it' }], list: text(['Spend', 'Save', 'Share']) }
const fourOpts = { amount: text(['Spend', 'Save', 'Share', 'Learn']), cards: [...normalOpts.cards, { img: 'trophy', label: 'A trophy' }, { img: 'glowing_star', label: 'A star' }], list: text(['Spend', 'Save', 'Share', 'Learn']) }
const iconOpts = { amount: withIcons(['Spend', 'Save', 'Share'], icons4), cards: normalOpts.cards.map((o, i) => ({ ...o, icon: icons4[i] })), list: withIcons(['Spend', 'Save', 'Share'], icons4) }
const worstOpts = { amount: text(long24.slice(0, 3)), cards: cards(long24.slice(0, 2)), list: text(long24.slice(0, 3)) }
const worst4Opts = all(long24)
const iconsWorstOpts = { amount: withIcons(long24, icons4), cards: worst4Opts.cards.map((o, i) => ({ ...o, icon: icons4[i] })), list: withIcons(long24, icons4) }

export const samples = {
  // ---- Questions: the original samples ----
  normal: { ...base, opts: normalOpts, right: saveRight },
  facts: { ...base, facts: [['Goal', '₹30']], opts: normalOpts, right: saveRight },
  facts2: { ...base, facts: [['Goal', '₹30'], ['Saved', '₹10']], opts: normalOpts, right: saveRight },
  facts3: { ...base, tier: '3', prompt: 'Mina has ₹40 and wants a ₹60 toy. Which plan helps her get the toy sooner than the others?', facts: [['Save money later', '₹350'], ['Save first', '₹150'], ['Spend today', '₹500']], opts: normalOpts, right: saveRight },
  four: { ...base, opts: fourOpts, right: saveRight },
  icons: { ...base, opts: iconOpts, right: saveRight },
  // Stress samples use placeholder text, so any fixed right answer is arbitrary. The first option is used.
  worst: { ...base, prompt: 'Choose a thoughtful money decision for today now!!', facts: [['Important!', '12345678'], ['Save first', '₹1234567']], opts: worstOpts, right: sameRight([0]), ok: worstLine, no: worstLine },
  // 50 character question, four options with 24 character labels, no facts.
  worst4: { ...base, prompt: 'Choose a thoughtful money decision for today now!!', opts: worst4Opts, right: sameRight([0]), ok: worstLine, no: worstLine },
  iconsworst: { ...base, prompt: 'Choose a thoughtful money decision for today now!!', opts: iconsWorstOpts, right: sameRight([0]), ok: worstLine, no: worstLine },

  // ---- Questions: from the real plan ----
  // short class (25 characters)
  'plan-short': { ...base, tier: '1', prompt: 'Which stall charges less?', opts: all(['₹5 stall', '₹8 stall']), right: sameRight([0]), ok: 'The ₹5 stall costs less.', no: 'Compare the two prices again.' },
  // medium class (47 characters)
  'plan-medium': { ...base, tier: '2', prompt: 'In which move did you still own the same total?', facts: [['Wallet', '₹110'], ['Account', '₹90']], opts: all(['Moved it to my wallet', 'Paid the seller']), right: sameRight([0]), ok: 'Moving money keeps your total the same.', no: 'Paying the seller lowers your total.' },
  // 63 characters, so this one is still in the medium class. The long class starts at 66.
  'plan-long': { ...base, tier: '3', prompt: 'Can you commit to the ₹400 kit today and still repay on Monday?', facts: [['Cash', '₹500'], ['Might come', '₹250'], ['Due Monday', '₹200']], opts: all(['Yes, it fits', 'It does not fit', 'Wait for the job to pay']), right: sameRight([1]), ok: 'You would have ₹100 left but owe ₹200.', no: 'Count what you keep after the kit.' },
  // Layout stress: 88 characters (long class), three facts, four 24 character options. The right answer is arbitrary.
  'plan-max': { ...base, tier: '3', prompt: 'Mina has ₹40 and wants a ₹60 toy. Which plan helps her get the toy sooner than the others?', facts: [['Save money later', '₹350'], ['Save first', '₹150'], ['Spend today', '₹500']], opts: worst4Opts, right: sameRight([0]), ok: worstLine, no: worstLine },
  // The same beat authored correctly: one scene (plan-split-scene) and three short question steps that share it.
  'plan-split-1': { ...base, tier: '3', scene: 'plan-split', prompt: 'How much is in each account?', opts: all(['₹700 and ₹0', '₹350 and ₹350', '₹0 and ₹700']), right: sameRight([0]), ok: 'The main account has ₹700.', no: 'Look at the two accounts again.' },
  'plan-split-2': { ...base, tier: '3', scene: 'plan-split', prompt: 'How much did you earn for work?', opts: all(['₹200', '₹350', '₹700']), right: sameRight([1]), ok: 'Your work pay was ₹350.', no: 'Check the work pay again.' },
  'plan-split-3': { ...base, tier: '3', scene: 'plan-split', prompt: 'What needs to be paid back?', opts: all(['₹200', '₹350', '₹700']), right: sameRight([0]), ok: 'The loan due is ₹200.', no: 'Check the loan due again.' },
  // Youngest tier: a long 4 option list, and a question of exactly 90 characters.
  't1-long4': { ...base, tier: '1', prompt: 'Mina wants a toy next week. Which choice helps her save the most money?', opts: all(['Save a little every week', 'Keep it in a safe place!', 'Buy a toy right away now', 'Give it away to a friend']), right: sameRight([0]), ok: 'Saving a little each week adds up.', no: 'Think about what helps most.' },
  't1-90': { ...base, tier: '1', prompt: 'Mina has ₹40 and wants a ₹60 toy. Which plan helps her get the toy sooner than the others?', opts: all(['Save ₹5 each week', 'Spend it today']), right: sameRight([0]), ok: 'Saving each week gets her there.', no: 'Look at how the plan adds up.' },

  // Class boundaries: exactly 40 characters (short) and exactly 65 characters (medium), with the real text.
  'edge-40': { ...base, tier: '2', prompt: 'Which one helps you save the most money?', opts: all(['Spend', 'Save', 'Share']), right: saveRight },
  'edge-65': { ...base, tier: '2', prompt: 'Which choice helps you save the most money for a big goal sooner?', opts: all(['Spend', 'Save', 'Share']), right: saveRight },

  // ---- Scenes ----
  'plan-scene': { type: 'scene', tier: '2', scene: 'plan-wallet', lines: ['You have ₹80 in cash and ₹120 in an account.'] },
  'plan-scene-stress': { type: 'scene', tier: '3', lines: ['Thursday after school. You have two hours and ₹350 in cash.', 'You owe ₹200 on Friday morning.'], facts: [['Time', '2 hours'], ['Cash', '₹350'], ['Due Friday', '₹200']] },
  'plan-split-scene': { type: 'scene', tier: '3', scene: 'plan-split', lines: ['Your work pay came in today.', 'You also have a loan to pay back.'] },
  // Layout stress: two lines of about 80 characters, three facts at the label and value limits.
  'scene-worst': { type: 'scene', tier: '1', lines: ['On Thursday after school you have two hours, ₹350 in cash and a plan to make it.', 'You owe ₹200 on Friday morning, so think about what you can keep for yourself.'], facts: [['Second account', '₹98,765.50'], ['Main account', '₹12,345.00'], ['Due on Friday!!', '₹1,234,567']] },

  // ---- Learn cards ----
  'learn-refund': { type: 'learn', tier: '3', term: 'Refund', text: 'A refund gives you back some or all of what you paid.', example: { icon: 'receipt', text: 'You paid ₹120 for a book. The shop gives it back.' } },
  'learn-sale': { type: 'learn', tier: '3', term: 'Sale', text: 'A sale brings in money for something you sell.', example: { icon: 'tag', text: 'You sell a used book and get ₹250.' } },
  'learn-loan': { type: 'learn', tier: '3', term: 'Loan', text: 'A loan is money you borrow and agree to pay back.', example: { icon: 'handshake', text: 'You borrow ₹500 and give it back on Friday.' } },
  // No example card.
  'learn-plain': { type: 'learn', tier: '1', term: 'Saving', text: 'Saving means keeping some money for later.' },
  // Layout stress: a 24 character term, a 90 character definition and an 80 character example.
  'learn-worst': { type: 'learn', tier: '1', term: 'A tenant pays a landlord', text: 'A refund gives you back some or all of the money that you paid to a shop, a stall or site.', example: { icon: 'receipt', text: 'You paid ₹120 for a book, and the shop gave all of it back to you on Friday.' } }
}

export const sampleNames = Object.keys(samples)
export const sampleType = name => samples[name]?.type ?? 'question'

/** The sample as a step in content.js shape. Questions get the options and right answers for `kind`. */
export function sampleStep(name, kind = 'amount') {
  const sample = samples[name] ?? samples.normal
  if (sample.type !== 'question') { const { tier, ...step } = sample; void tier; return step }
  const { tier, opts, right, ...step } = sample
  void tier
  return { ...step, kind, opts: opts[kind], right: right[kind] }
}
