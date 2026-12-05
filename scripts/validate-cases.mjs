// Deliberately bad content, one case per limit. Used by `npm run validate:content -- --self-test`
// and by `VALIDATE_BAD=<name> npm run validate:content` to run one bad case through the real command.
// Each case has bad(game), the text its message must contain, and fix(game) that applies the advice in that message.
// Writing a dash or other forbidden text here uses escapes, so this file stays free of them.
// The cases run on this fixed game, not on src/content.js, so the self-test checks the validator and keeps working whatever the game says.
// Steps: 0 scene, 1 learn, 2 amount question, 3 cards question, 4 list question.
export const fixture = {
  meta: { id: 'validator-fixture', title: 'Validator fixture', ageLabel: 'Ages X to Y', storage: { done: 'a', audio: 'b' } },
  tier: '2', introMeta: 'Intro line.', endLine: 'End line.', illustration: 'placeholder',
  scenes: { shared: { facts: [['Fact one', '10'], ['Fact two', '20']] } },
  steps: [
    { type: 'scene', scene: 'shared', lines: ['Scene line.'] },
    { type: 'learn', term: 'Term', text: 'Definition line.', example: { icon: 'lightbulb', text: 'Example line.' } },
    { kind: 'amount', scene: 'shared', prompt: 'Question line?', guide: 'Guide line.', opts: [{ label: 'Option A' }, { label: 'Option B' }, { label: 'Option C' }], right: [1], ok: 'Right line.', no: 'Not quite line.' },
    { kind: 'cards', prompt: 'Cards question line?', guide: 'Guide line.', opts: [{ img: 'placeholder', label: 'Option A' }, { img: 'placeholder', label: 'Option B' }], right: [0], ok: 'Right line.', no: 'Not quite line.' },
    { kind: 'list', prompt: 'List question line?', guide: 'Guide line.', opts: [{ icon: 'star', label: 'Option A' }, { icon: 'target', label: 'Option B' }], right: [0], ok: 'Right line.', no: 'Not quite line.' }
  ]
}

const words = 'Words that fill the space in one line. '
const pad = n => words.repeat(Math.ceil(n / words.length)).slice(0, n).trimEnd().padEnd(n, 'x')
const step = (g, i) => g.steps[i]
const Q1 = 2 // the first question step (steps 0 and 1 are a scene and a learn step)
const CARDS = 3
const sceneStep = (lines, extra = {}) => ({ type: 'scene', lines, ...extra })
const question = (n = 0) => ({ kind: 'amount', prompt: `Question number ${n}?`, guide: 'Guide line.', opts: [{ label: 'Option A' }, { label: 'Option B' }], right: [1], ok: 'Right line.', no: 'Not quite line.' })

export const cases = [
  { name: 'question-91', expect: 'Step 3: question is 91 characters (limit 90). Put the setup in a scene step before it and keep only the question here.',
    bad: g => { step(g, Q1).prompt = pad(91) }, fix: g => { step(g, Q1).prompt = pad(90) } },
  { name: 'question-112', expect: 'Step 3: question is 112 characters (limit 90)',
    bad: g => { step(g, Q1).prompt = pad(112) }, fix: g => { g.steps.splice(Q1, 0, sceneStep(['Setup line.'])); step(g, Q1 + 1).prompt = 'Question line?' } },
  { name: 'scene-3-lines', expect: 'Step 1: scene has 3 lines (limit 2)',
    bad: g => { step(g, 0).lines = ['One.', 'Two.', 'Three.'] }, fix: g => { step(g, 0).lines = ['One.', 'Two.'] } },
  { name: 'scene-no-lines', expect: 'Step 1: scene has no lines',
    bad: g => { step(g, 0).lines = [] }, fix: g => { step(g, 0).lines = ['Scene line.'] } },
  { name: 'scene-line-81', expect: 'Step 1: scene line 1 is 81 characters (limit 80)',
    bad: g => { step(g, 0).lines = [pad(81)] }, fix: g => { step(g, 0).lines = [pad(80)] } },
  { name: 'scene-line-2-long', expect: 'Step 1: scene line 2 is 95 characters (limit 80)',
    bad: g => { step(g, 0).lines = ['Short line.', pad(95)] }, fix: g => { step(g, 0).lines = ['Short line.', pad(80)] } },
  { name: 'learn-term-25', expect: 'Step 2: term is 25 characters (limit 24)',
    bad: g => { step(g, 1).term = pad(25) }, fix: g => { step(g, 1).term = pad(24) } },
  { name: 'learn-text-91', expect: 'Step 2: definition is 91 characters (limit 90)',
    bad: g => { step(g, 1).text = pad(91) }, fix: g => { step(g, 1).text = pad(90) } },
  { name: 'learn-example-81', expect: 'Step 2: example is 81 characters (limit 80)',
    bad: g => { step(g, 1).example.text = pad(81) }, fix: g => { step(g, 1).example.text = pad(80) } },
  { name: 'fact-label-17', expect: 'Step 3: fact 1 label is 17 characters (limit 16)',
    bad: g => { step(g, Q1).facts = [[pad(17), '5']] }, fix: g => { step(g, Q1).facts = [[pad(16), '5']] } },
  { name: 'fact-value-11', expect: 'Step 3: fact 1 value is 11 characters (limit 10)',
    bad: g => { step(g, Q1).facts = [['Label', pad(11)]] }, fix: g => { step(g, Q1).facts = [['Label', pad(10)]] } },
  { name: 'facts-4', expect: 'Step 3: facts has 4 facts (limit 3)',
    bad: g => { delete step(g, Q1).scene; step(g, Q1).facts = [['A', '1'], ['B', '2'], ['C', '3'], ['D', '4']] }, fix: g => { step(g, Q1).facts = [['A', '1'], ['B', '2'], ['C', '3']] } },
  { name: 'facts-scene-plus-own-4', expect: 'Step 3: scene facts plus its own facts make 4 facts (limit 3)',
    bad: g => { step(g, Q1).facts = [['A', '1'], ['B', '2']] }, fix: g => { step(g, Q1).facts = [['A', '1']] } },
  { name: 'option-25', expect: 'Step 3: option 2 label is 25 characters (limit 24)',
    bad: g => { step(g, Q1).opts[1].label = pad(25) }, fix: g => { step(g, Q1).opts[1].label = pad(24) } },
  { name: 'options-1', expect: 'Step 3: options count is 1 (allowed 2 to 4)',
    bad: g => { step(g, Q1).opts = [{ label: 'Option A' }]; step(g, Q1).right = [0] }, fix: g => { step(g, Q1).opts = [{ label: 'Option A' }, { label: 'Option B' }]; step(g, Q1).right = [1] } },
  { name: 'options-5', expect: 'Step 3: options count is 5 (allowed 2 to 4)',
    bad: g => { step(g, Q1).opts = ['A', 'B', 'C', 'D', 'E'].map(label => ({ label })) }, fix: g => { step(g, Q1).opts = ['A', 'B', 'C', 'D'].map(label => ({ label })) } },
  { name: 'unknown-scene', expect: 'Step 3: scene "shareed" is not defined',
    bad: g => { step(g, Q1).scene = 'shareed' }, fix: g => { step(g, Q1).scene = 'shared' } },
  { name: 'unknown-icon', expect: 'Step 2: example icon uses the unknown icon "rocket-ship"',
    bad: g => { step(g, 1).example.icon = 'rocket-ship' }, fix: g => { step(g, 1).example.icon = 'lightbulb' } },
  { name: 'unknown-option-icon', expect: 'unknown icon "rocket-ship"',
    bad: g => { step(g, 4).opts[0].icon = 'rocket-ship' }, fix: g => { step(g, 4).opts[0].icon = 'star' } },
  { name: 'banned-word', expect: 'Step 3: question uses the word "wrong"',
    bad: g => { step(g, Q1).prompt = 'Which choice is wrong?' }, fix: g => { step(g, Q1).prompt = 'Which choice is not quite right?' } },
  { name: 'banned-word-scene', expect: 'Step 1: scene line 1 uses the word "bad"',
    bad: g => { step(g, 0).lines = ['That was a bad day.'] }, fix: g => { step(g, 0).lines = ['That was a hard day.'] } },
  { name: 'em-dash', expect: 'Step 3: question contains "—"',
    bad: g => { step(g, Q1).prompt = 'Which choice — is right?' }, fix: g => { step(g, Q1).prompt = 'Which choice is right?' } },
  { name: 'the-word-course', expect: 'Step 2: definition contains "course"',
    bad: g => { step(g, 1).text = 'A course of steps helps.' }, fix: g => { step(g, 1).text = 'A habit of steps helps.' } },
  { name: 'too-few-questions', expect: 'Game: 2 question steps (minimum 3)',
    bad: g => { g.steps.pop() }, fix: g => { g.steps.push(question(9)) } },
  { name: 'too-many-questions', expect: 'Game: 11 question steps (maximum 10)',
    bad: g => { while (g.steps.filter(s => s.kind).length < 11) g.steps.push(question(g.steps.length)) }, fix: g => { while (g.steps.filter(s => s.kind).length > 10) g.steps.pop() } },
  { name: 'too-many-steps', expect: 'Game: 17 steps in total (limit 16)',
    bad: g => { while (g.steps.length < 17) g.steps.push(g.steps.length % 2 ? sceneStep(['Setup line.']) : question(g.steps.length)) }, fix: g => { while (g.steps.length > 16) g.steps.pop() } },
  { name: 'unknown-kind', expect: 'Step 3: kind must be one of "amount", "cards", "list", not "dropdown"',
    bad: g => { step(g, Q1).kind = 'dropdown' }, fix: g => { step(g, Q1).kind = 'amount' } },
  { name: 'right-outside', expect: 'Step 3: right index 5 is outside the 3 options',
    bad: g => { step(g, Q1).right = [5] }, fix: g => { step(g, Q1).right = [1] } },
  { name: 'missing-prompt', expect: 'Step 3: "prompt" is missing',
    bad: g => { delete step(g, Q1).prompt }, fix: g => { step(g, Q1).prompt = 'Question line?' } },
  { name: 'unknown-field', expect: 'Step 3: unknown field "hint"',
    bad: g => { step(g, Q1).hint = 'x' }, fix: g => { delete step(g, Q1).hint } },
  { name: 'question-chip-type', expect: 'Step 3: type must be one of "question"',
    bad: g => { step(g, Q1).type = 'Choose the correct answer' }, fix: g => { delete step(g, Q1).type } },
  { name: 'removed-game-field', expect: 'Game: unknown field "palette"',
    bad: g => { g.palette = 'candy' }, fix: g => { delete g.palette } },
  { name: 'removed-meta-field', expect: 'Game: unknown field "sample"',
    bad: g => { g.meta.sample = true }, fix: g => { delete g.meta.sample } },
  { name: 'removed-storage-key', expect: 'Game: unknown field "review"',
    bad: g => { g.meta.storage.review = 'c' }, fix: g => { delete g.meta.storage.review } },
  { name: 'tier-label', expect: 'Game: tier must be one of "1", "2", "3"',
    bad: g => { g.tier = '6-8' }, fix: g => { g.tier = '1' } },

  // ---- Retry and price tags ----
  { name: 'retry-not-boolean', expect: 'Step 3: retry has the wrong kind of value',
    bad: g => { step(g, Q1).retry = 'yes' }, fix: g => { step(g, Q1).retry = true } },
  { name: 'price-not-whole', expect: 'Step 4: option 1 price is 2.5, but a price is a whole number from 1 to 1000',
    bad: g => { step(g, CARDS).opts[0].price = 2.5; step(g, CARDS).opts[1].price = 3 }, fix: g => { step(g, CARDS).opts[0].price = 2 } },
  { name: 'price-0', expect: 'Step 4: option 1 price is 0, but a price is a whole number from 1 to 1000',
    bad: g => { step(g, CARDS).opts[0].price = 0; step(g, CARDS).opts[1].price = 3 }, fix: g => { step(g, CARDS).opts[0].price = 1 } },
  { name: 'price-1001', expect: 'Step 4: option 2 price is 1001, but a price is a whole number from 1 to 1000',
    bad: g => { step(g, CARDS).opts[0].price = 5; step(g, CARDS).opts[1].price = 1001 }, fix: g => { step(g, CARDS).opts[1].price = 1000 } },
  { name: 'price-on-some-options', expect: 'Step 4: only some options have a price',
    bad: g => { step(g, CARDS).opts[0].price = 5 }, fix: g => { step(g, CARDS).opts[1].price = 8 } },
  { name: 'price-on-amount-option', expect: 'Step 3: unknown field "price"',
    bad: g => { step(g, Q1).opts[0].price = 5 }, fix: g => { delete step(g, Q1).opts[0].price } },
  { name: 'cards-option-missing-img', expect: 'Step 4: "opts.0.img" is missing',
    bad: g => { delete step(g, CARDS).opts[0].img }, fix: g => { step(g, CARDS).opts[0].img = 'placeholder' } },
  { name: 'cards-unknown-field', expect: 'Step 4: unknown field "badge"',
    bad: g => { step(g, CARDS).opts[0].badge = 'a' }, fix: g => { delete step(g, CARDS).opts[0].badge } },

  // ---- Story screens, guide lines and pictures ----
  { name: 'question-guide-81', expect: 'Step 3: guide line is 81 characters (limit 80)',
    bad: g => { step(g, Q1).guide = pad(81) }, fix: g => { step(g, Q1).guide = pad(80) } },
  { name: 'question-missing-guide', expect: 'Step 3: "guide" is missing',
    bad: g => { delete step(g, Q1).guide }, fix: g => { step(g, Q1).guide = 'Guide line.' } },
  { name: 'scene-guide-81', expect: 'Step 1: guide line is 81 characters (limit 80)',
    bad: g => { step(g, 0).guide = pad(81) }, fix: g => { step(g, 0).guide = pad(80) } },
  { name: 'learn-guide-81', expect: 'Step 2: guide line is 81 characters (limit 80)',
    bad: g => { step(g, 1).guide = pad(81) }, fix: g => { step(g, 1).guide = pad(80) } },
  { name: 'scene-art-4', expect: 'Step 1: pictures has 4 items (limit 3)',
    bad: g => { step(g, 0).art = [{ img: 'placeholder' }, { img: 'placeholder' }, { img: 'placeholder' }, { img: 'placeholder' }] }, fix: g => { step(g, 0).art = [{ img: 'placeholder' }, { money: 10 }] } },
  { name: 'scene-art-money-and-picture', expect: 'Step 1: picture 2 must be { img: "name" } or { money: 1 to 1000 }',
    bad: g => { step(g, 0).art = [{ img: 'placeholder' }, { img: 'placeholder', money: 10 }] }, fix: g => { step(g, 0).art = [{ img: 'placeholder' }, { money: 10 }] } },
  { name: 'scene-art-money-1001', expect: 'Step 1: picture 1 money is 1001, but an amount of money is a whole number from 1 to 1000',
    bad: g => { step(g, 0).art = [{ money: 1001 }] }, fix: g => { step(g, 0).art = [{ money: 1000 }] } },
  { name: 'scene-art-unknown-shape', expect: 'Step 1: picture 1 must be { img: "name" } or { money: 1 to 1000 }',
    bad: g => { step(g, 0).art = [{ shape: 'a' }] }, fix: g => { step(g, 0).art = [{ img: 'placeholder' }] } }
]

// These stay valid on purpose: the limits are inclusive.
export const valid = [
  { name: 'prompt-exactly-90', make: g => { step(g, Q1).prompt = pad(90) } },
  { name: 'question with type omitted', make: g => { delete step(g, Q1).type } },
  { name: 'question with type "question"', make: g => { step(g, Q1).type = 'question' } },
  { name: 'scene without facts', make: g => { delete step(g, 0).scene } },
  { name: 'learn without example', make: g => { delete step(g, 1).example } },
  { name: 'question with retry', make: g => { step(g, Q1).retry = true } },
  { name: 'cards with a price on every option', make: g => { step(g, CARDS).retry = true; step(g, CARDS).opts[0].price = 5; step(g, CARDS).opts[1].price = 10 } },
  { name: 'cards with a price at the 1000 limit', make: g => { step(g, CARDS).opts[0].price = 1; step(g, CARDS).opts[1].price = 1000 } },
  { name: 'scene with a picture and money up to 1000', make: g => { step(g, 0).art = [{ img: 'placeholder', label: 'Label' }, { money: 1000 }, { money: 5 }]; step(g, 0).guide = 'Guide line.' } },
  { name: 'learn with a guide', make: g => { step(g, 1).guide = 'Guide line.' } }
]
