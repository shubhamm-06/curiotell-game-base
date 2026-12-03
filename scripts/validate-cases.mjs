// Deliberately bad content, one case per limit. Used by `npm run validate:content -- --self-test`
// and by `VALIDATE_BAD=<name> npm run validate:content` to run one bad case through the real command.
// Each case has bad(game), the text its message must contain, and fix(game) that applies the advice in that message.
// Writing a dash or other forbidden text here uses escapes, so this file stays free of them.
const words = 'Pick the best choice for your money plan today. '
const pad = n => words.repeat(Math.ceil(n / words.length)).slice(0, n).trimEnd().padEnd(n, 'x')
const step = (g, i) => g.steps[i]
const Q1 = 2 // the first question step in the default content (steps 0 and 1 are a scene and a learn step)
const sceneStep = (lines, extra = {}) => ({ type: 'scene', lines, ...extra })
const question = (n = 0) => ({ kind: 'amount', prompt: `Which choice number ${n}?`, opts: [{ label: 'Spend' }, { label: 'Save' }], right: [1], ok: 'Saving keeps money for later.', no: 'Think about the goal.' })

export const cases = [
  { name: 'question-91', expect: 'Step 3: question is 91 characters (limit 90). Put the setup in a scene step before it and keep only the question here.',
    bad: g => { step(g, Q1).prompt = pad(91) }, fix: g => { step(g, Q1).prompt = pad(90) } },
  { name: 'question-112', expect: 'Step 3: question is 112 characters (limit 90)',
    bad: g => { step(g, Q1).prompt = pad(112) }, fix: g => { g.steps.splice(Q1, 0, sceneStep(['Pick the best choice for your money plan today.'])); step(g, Q1 + 1).prompt = 'Which choice keeps money for later?' } },
  { name: 'scene-3-lines', expect: 'Step 1: scene has 3 lines (limit 2)',
    bad: g => { step(g, 0).lines = ['One.', 'Two.', 'Three.'] }, fix: g => { step(g, 0).lines = ['One.', 'Two.'] } },
  { name: 'scene-no-lines', expect: 'Step 1: scene has no lines',
    bad: g => { step(g, 0).lines = [] }, fix: g => { step(g, 0).lines = ['You have some money.'] } },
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
    bad: g => { step(g, Q1).facts = [[pad(17), '₹5']] }, fix: g => { step(g, Q1).facts = [[pad(16), '₹5']] } },
  { name: 'fact-value-11', expect: 'Step 3: fact 1 value is 11 characters (limit 10)',
    bad: g => { step(g, Q1).facts = [['Wallet', pad(11)]] }, fix: g => { step(g, Q1).facts = [['Wallet', pad(10)]] } },
  { name: 'facts-4', expect: 'Step 3: facts has 4 facts (limit 3)',
    bad: g => { delete step(g, Q1).scene; step(g, Q1).facts = [['A', '1'], ['B', '2'], ['C', '3'], ['D', '4']] }, fix: g => { step(g, Q1).facts = [['A', '1'], ['B', '2'], ['C', '3']] } },
  { name: 'facts-scene-plus-own-4', expect: 'Step 3: scene facts plus its own facts make 4 facts (limit 3)',
    bad: g => { step(g, Q1).facts = [['A', '1'], ['B', '2']] }, fix: g => { step(g, Q1).facts = [['A', '1']] } },
  { name: 'option-25', expect: 'Step 3: option 2 label is 25 characters (limit 24)',
    bad: g => { step(g, Q1).opts[1].label = pad(25) }, fix: g => { step(g, Q1).opts[1].label = pad(24) } },
  { name: 'options-1', expect: 'Step 3: options count is 1 (allowed 2 to 4)',
    bad: g => { step(g, Q1).opts = [{ label: 'Save' }]; step(g, Q1).right = [0] }, fix: g => { step(g, Q1).opts = [{ label: 'Spend' }, { label: 'Save' }]; step(g, Q1).right = [1] } },
  { name: 'options-5', expect: 'Step 3: options count is 5 (allowed 2 to 4)',
    bad: g => { step(g, Q1).opts = ['A', 'B', 'C', 'D', 'E'].map(label => ({ label })) }, fix: g => { step(g, Q1).opts = ['A', 'B', 'C', 'D'].map(label => ({ label })) } },
  { name: 'unknown-scene', expect: 'Step 3: scene "wallett" is not defined',
    bad: g => { step(g, Q1).scene = 'wallett' }, fix: g => { step(g, Q1).scene = 'wallet' } },
  { name: 'unknown-icon', expect: 'Step 2: example icon uses the unknown icon "rocket-ship"',
    bad: g => { step(g, 1).example.icon = 'rocket-ship' }, fix: g => { step(g, 1).example.icon = 'piggy-bank' } },
  { name: 'unknown-option-icon', expect: 'unknown icon "rocket-ship"',
    bad: g => { step(g, 4).opts[0].icon = 'rocket-ship' }, fix: g => { step(g, 4).opts[0].icon = 'book-open' } },
  { name: 'banned-word', expect: 'Step 3: question uses the word "wrong"',
    bad: g => { step(g, Q1).prompt = 'Which choice is wrong?' }, fix: g => { step(g, Q1).prompt = 'Which choice is not quite right?' } },
  { name: 'banned-word-scene', expect: 'Step 1: scene line 1 uses the word "bad"',
    bad: g => { step(g, 0).lines = ['That was a bad day.'] }, fix: g => { step(g, 0).lines = ['That was a hard day.'] } },
  { name: 'em-dash', expect: 'Step 3: question contains "\u2014"',
    bad: g => { step(g, Q1).prompt = 'Which choice \u2014 keeps money?' }, fix: g => { step(g, Q1).prompt = 'Which choice keeps money?' } },
  { name: 'the-word-course', expect: 'Step 2: definition contains "course"',
    bad: g => { step(g, 1).text = 'A course of saving helps.' }, fix: g => { step(g, 1).text = 'A habit of saving helps.' } },
  { name: 'too-few-questions', expect: 'Game: 2 question steps (minimum 3)',
    bad: g => { g.steps.pop() }, fix: g => { g.steps.push(question(9)) } },
  { name: 'too-many-questions', expect: 'Game: 11 question steps (maximum 10)',
    bad: g => { while (g.steps.filter(s => s.kind).length < 11) g.steps.push(question(g.steps.length)) }, fix: g => { while (g.steps.filter(s => s.kind).length > 10) g.steps.pop() } },
  { name: 'too-many-steps', expect: 'Game: 17 steps in total (limit 16)',
    bad: g => { while (g.steps.length < 17) g.steps.push(g.steps.length % 2 ? sceneStep(['Some setup.']) : question(g.steps.length)) }, fix: g => { while (g.steps.length > 16) g.steps.pop() } },
  { name: 'unknown-kind', expect: 'Step 3: kind must be one of "amount", "cards", "list", not "dropdown"',
    bad: g => { step(g, Q1).kind = 'dropdown' }, fix: g => { step(g, Q1).kind = 'amount' } },
  { name: 'right-outside', expect: 'Step 3: right index 5 is outside the 3 options',
    bad: g => { step(g, Q1).right = [5] }, fix: g => { step(g, Q1).right = [1] } },
  { name: 'missing-prompt', expect: 'Step 3: "prompt" is missing',
    bad: g => { delete step(g, Q1).prompt }, fix: g => { step(g, Q1).prompt = 'Which choice keeps money for later?' } },
  { name: 'unknown-field', expect: 'Step 3: unknown field "hint"',
    bad: g => { step(g, Q1).hint = 'x' }, fix: g => { delete step(g, Q1).hint } },
  { name: 'both-lists', expect: 'Game: both "steps" and "questions" are present',
    bad: g => { g.questions = [] }, fix: g => { delete g.questions } },
  { name: 'palette-unknown', expect: 'palette must be one of "slate", "candy", "jungle", "ocean", "space"',
    bad: g => { g.palette = 'candyy' }, fix: g => { g.palette = 'candy' } }
]

// These stay valid on purpose: the limits are inclusive and older content keeps working.
export const valid = [
  { name: 'prompt-exactly-90', make: g => { step(g, Q1).prompt = pad(90) } },
  { name: 'older questions list', make: g => { g.questions = g.steps.filter(s => s.kind); delete g.steps; delete g.scenes; g.questions.forEach(q => { delete q.scene }) } },
  { name: 'question with type omitted', make: g => { delete step(g, Q1).type } },
  { name: 'question with type "question"', make: g => { step(g, Q1).type = 'question' } },
  { name: 'scene without facts', make: g => { delete step(g, 0).scene } },
  { name: 'learn without example', make: g => { delete step(g, 1).example } },
  { name: 'palette space', make: g => { g.palette = 'space' } },
  { name: 'palette slate (the default)', make: g => { g.palette = 'slate' } }
]
