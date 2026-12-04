import { z } from 'zod'
import { ICON_NAMES } from './icon-names.js'
import { LIMITS, fillPlaceholders, isProgressStep, normalizeGame, payStepIndex, stepType } from './steps.js'
import { remainderFor } from './money.js'

// Content validation. Every message names the step and the limit and tells the author what to do.
// Use validateGame(game) for a whole game and validateSteps(steps, scenes, label) for samples.

// "Rs" is the old way to write rupees. It is matched as a whole word with this exact case, so words like "others" pass.
const FORBIDDEN = { exec: value => /\u2014|\bcourse\b/i.exec(value) ?? /\bRs\b/.exec(value) }
const BANNED = /\b(?:incorrect|wrong|mistakes?|fail(?:ed|s)?|bad|no)\b/i
const KINDS = ['amount', 'cards', 'list']
const len = value => [...String(value)].length

// {field} is replaced with a readable field name once the issue path is known.
const text = (max, advice) => z.string().refine(s => len(s) <= max, { error: issue => `{field} is ${len(issue.input)} characters (limit ${max}). ${advice}` })
const iconName = z.string().refine(name => ICON_NAMES.includes(name), { error: issue => `{field} uses the unknown icon "${issue.input}". Use a name listed in src/kit/icon-names.js, or remove the icon.` })
const fact = z.tuple([
  text(LIMITS.factLabel, 'Use a shorter label such as "Main account" or "Due Friday".'),
  text(LIMITS.factValue, 'Use a shorter value such as "₹1,250" or "Friday".'),
  z.string().optional()
]).rest(z.never())
const factList = z.array(fact).refine(list => list.length <= LIMITS.facts, { error: issue => `{field} has ${issue.input.length} facts (limit ${LIMITS.facts}). Keep the ${LIMITS.facts} the player needs, or move the rest to another scene step.` })
const optionLabel = text(LIMITS.option, 'Shorten the option. Use a picture or an icon for detail.')
// Whole numbers for prices, the wallet and the remainder choices. The largest amount is LIMITS.money (the wallet is one note, the change one coin).
const wholeNumber = (min, max, what) => z.number().refine(n => Number.isInteger(n) && n >= min && n <= max, { error: issue => `{field} is ${issue.input}, but ${what} is a whole number from ${min} to ${max}.` })
const price = wholeNumber(1, LIMITS.money, 'a price')
const stallVariant = z.enum(['a', 'b'], { error: '{field} must be "a" or "b".' })
const options = shape => z.array(shape).refine(list => list.length >= LIMITS.optionsMin && list.length <= LIMITS.optionsMax, { error: issue => `{field} count is ${issue.input.length} (allowed ${LIMITS.optionsMin} to ${LIMITS.optionsMax}). Add or remove options.` })

const common = {
  type: z.literal('question').optional(),
  scene: z.string().optional(),
  facts: factList.optional(),
  retry: z.boolean().optional(),
  right: z.array(z.number().int().min(0)).min(1),
  guide: text(LIMITS.feedback, 'Shorten the line. It tells the child what to do before the first tap.'),
  ok: text(LIMITS.feedback, 'Shorten the line. It explains the answer in one sentence.'),
  no: text(LIMITS.feedback, 'Shorten the line. It explains the answer in one sentence.'),
  prompt: text(LIMITS.prompt, 'Put the setup in a scene step before it and keep only the question here.')
}
const question = {
  amount: z.object({ ...common, kind: z.literal('amount'), opts: options(z.object({ icon: iconName.optional(), label: optionLabel }).strict()) }).strict(),
  cards: z.object({ ...common, kind: z.literal('cards'), opts: options(z.object({ img: z.string().optional(), stall: stallVariant.optional(), item: z.string().optional(), icon: iconName.optional(), price: price.optional(), label: optionLabel }).strict().refine(option => option.img || option.stall, { error: '{field} needs a picture (img) or a stall (stall: "a" or "b").' })) }).strict(),
  list: z.object({ ...common, kind: z.literal('list'), opts: options(z.object({ img: z.string().optional(), icon: iconName.optional(), label: optionLabel }).strict()) }).strict()
}
// The picture of a scene: pictures with an optional caption, or an amount of money drawn as a note or a coin.
const artItem = z.union([z.object({ img: z.string(), label: z.string().optional() }).strict(), z.object({ stall: stallVariant, label: z.string().optional() }).strict(), z.object({ money: wholeNumber(1, LIMITS.money, 'an amount of money') }).strict()])
const guideLine = text(LIMITS.feedback, 'Shorten the line. It tells the child what to do.')
const sceneStep = z.object({
  type: z.literal('scene'),
  scene: z.string().optional(),
  art: z.array(artItem).min(1).refine(list => list.length <= LIMITS.art, { error: issue => `{field} has ${issue.input.length} items (limit ${LIMITS.art}). Keep the pictures the child needs and move the rest to another scene step.` }).optional(),
  guide: guideLine.optional(),
  facts: factList.optional(),
  lines: z.array(text(LIMITS.sceneLine, 'Shorten it, or split the idea across two scene steps.')).refine(list => list.length >= 1 && list.length <= LIMITS.sceneLines, { error: issue => issue.input.length === 0 ? '{field} has no lines. Add 1 or 2 lines.' : `{field} has ${issue.input.length} lines (limit ${LIMITS.sceneLines}). Split it into two scene steps, or move a definition into a learn step.` })
}).strict()
const learnStep = z.object({
  type: z.literal('learn'),
  guide: guideLine.optional(),
  term: text(LIMITS.term, 'Use one short word or phrase. One term per step.'),
  text: text(LIMITS.learnText, 'Keep the definition to one sentence. Put an example in the example card.'),
  example: z.object({ icon: iconName.optional(), text: text(LIMITS.exampleText, 'Shorten the example to one line.') }).strict().optional()
}).strict()

const exact = (shape, n, what) => z.array(shape).refine(list => list.length === n, { error: issue => `{field} count is ${issue.input.length}. A pay step has exactly ${n} ${what}.` })
const payItem = z.object({ img: z.string(), stall: stallVariant, label: optionLabel, price }).strict()
// These lines may hold {price} and {left}. Their length is checked after the placeholders are filled in, see payChecks.
const template = z.string()
const payStep = z.object({
  type: z.literal('pay'),
  line: text(LIMITS.prompt, 'Keep only the line that asks the child to pick and predict.'),
  guide: template, // before a pick
  ask: template, // after a pick
  hint: template, // after a not quite prediction
  ok: template, // after a right prediction
  result: template, // the question after Pay
  paidGuide: template, // the guide after Pay
  wallet: wholeNumber(1, LIMITS.money, 'the wallet'),
  items: exact(payItem, LIMITS.payItems, 'items'),
  choices: exact(wholeNumber(0, LIMITS.money, 'a remainder choice'), LIMITS.payChoices, 'remainder choices')
}).strict()
const compareStep = z.object({
  type: z.literal('compare'),
  heading: text(LIMITS.prompt, 'Use one short line that says what the child sees.'),
  compareLine: text(LIMITS.feedback, 'Shorten the line.'),
  pickLabel: text(LIMITS.pickLabel, 'Use a short label such as "Your pick".'),
  payText: template, // on each card, for example "Pay ₹{price}"
  leftText: template // on each card, for example "₹{left} left"
}).strict()

const sceneDictionary = z.record(z.string().regex(/^[a-z0-9-]+$/i, 'Scene ids use letters, numbers and hyphens only.'), z.object({ facts: factList }).strict())
const gameShape = z.object({
  id: text(60, 'Shorten the id.'), title: text(50, 'Shorten the title.'),
  meta: z.object({
    id: text(60, 'Shorten the id.'), title: text(50, 'Shorten the title.'), ageLabel: text(24, 'Shorten the label.'), sample: z.boolean(),
    storage: z.object({ done: z.string(), audio: z.string(), review: z.string() }).strict(),
    reviewSubject: z.string(),
    reviewCopy: z.object(Object.fromEntries(['question', 'rating', 'more', 'placeholder', 'send', 'skip', 'thanks'].map(key => [key, z.object({ text: z.string(), draft: z.boolean() }).strict()]))).strict()
  }).strict(),
  tier: z.enum(['1', '2', '3', '6-8', '8-11', '11-15']),
  introMeta: text(80, 'Shorten the line.'), endLine: text(80, 'Shorten the line.'), ageLabel: text(24, 'Shorten the label.'), illustration: z.string(),
  scenes: sceneDictionary.optional(), steps: z.array(z.unknown())
}).strict()

const FIELD_NAMES = { line: 'line', guide: 'guide line', ask: 'guide line after a pick (ask)', hint: 'hint', paidGuide: 'guide line after Pay (paidGuide)', payText: 'pay text', leftText: 'left text', art: 'pictures', result: 'result line', heading: 'heading', compareLine: 'compare line', pickLabel: 'pick label', prompt: 'question', ok: 'correct feedback line (ok)', no: 'not correct feedback line (no)', term: 'term', text: 'definition', opts: 'options', lines: 'scene', facts: 'facts' }
function fieldName(path) {
  const [head, i, tail] = path
  if (head === 'opts' && typeof i === 'number') return tail === 'label' ? `option ${i + 1} label` : `option ${i + 1} ${tail ?? ''}`.trim()
  if (head === 'art' && typeof i === 'number') return `picture ${i + 1}${tail ? ` ${tail}` : ''}`
  if (head === 'lines' && typeof i === 'number') return `scene line ${i + 1}`
  if (head === 'items' && typeof i === 'number') return tail === 'label' ? `item ${i + 1} label` : tail === 'price' ? `item ${i + 1} price` : `item ${i + 1} ${[tail, path[3]].filter(Boolean).join(' ')}`.trim()
  if (head === 'choices' && typeof i === 'number') return `choice ${i + 1}`
  if (head === 'facts' && typeof i === 'number') return `fact ${i + 1} ${tail === 0 ? 'label' : tail === 1 ? 'value' : ''}`.trim()
  if (head === 'example') return i === 'text' ? 'example' : `example ${i ?? ''}`.trim()
  return FIELD_NAMES[head] ?? path.join('.')
}

function describe(issue) {
  const field = fieldName(issue.path)
  if (issue.code === 'unrecognized_keys') return `unknown field ${issue.keys.map(k => `"${k}"`).join(', ')}. Remove it or fix the spelling.`
  if (issue.code === 'invalid_type' && /received undefined/.test(issue.message)) return `"${issue.path.join('.') || 'a required field'}" is missing. Add it.`
  if (issue.code === 'invalid_type') return `${field} has the wrong kind of value (expected ${issue.expected}). Check content.js.`
  if (issue.code === 'invalid_value') return `${field} must be one of ${issue.values.map(v => `"${v}"`).join(', ')}.`
  if (issue.code === 'invalid_union' && issue.path[0] === 'art') return `picture ${Number(issue.path[1]) + 1} must be { img: "name" } or { money: 1 to ${LIMITS.money} }, not both and not anything else.`
  if (issue.code === 'too_small' && issue.origin === 'array') return `${field} needs at least ${issue.minimum} item${issue.minimum === 1 ? '' : 's'}. Add one.`
  return issue.message.replace('{field}', field)
}

function strings(value, path, visit) {
  if (typeof value === 'string') visit(value, path)
  else if (Array.isArray(value)) value.forEach((item, i) => strings(item, [...path, i], visit))
  else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) strings(item, [...path, key], visit)
}
// These fields are not shown to the player as sentences, so wording rules do not apply to them.
const QUIET = new Set(['kind', 'type', 'img', 'icon', 'scene', 'id', 'illustration', 'tier'])

// Placeholders: {price} and {left}. Length is checked with the placeholders filled in, for each item.
const PLACEHOLDERS = /\{([^}]*)\}/g
function templateChecks(owner, fields, pay, add, i) {
  for (const [name, max] of Object.entries(fields)) {
    const value = owner[name]
    if (typeof value !== 'string') continue
    const unknown = [...value.matchAll(PLACEHOLDERS)].map(match => match[1]).filter(key => key !== 'price' && key !== 'left')
    if (unknown.length) { add(i, `${FIELD_NAMES[name] ?? name} uses {${unknown[0]}}. Only {price} and {left} can be used.`); continue }
    for (const item of pay.items) {
      const filled = fillPlaceholders(value, { price: item.price, left: remainderFor(pay.wallet, item.price) })
      if (len(filled) > max) add(i, `${FIELD_NAMES[name] ?? name} is ${len(filled)} characters for the ${item.label} (limit ${max}). Shorten it.`)
    }
  }
}
// Checks that need more than one field of a pay step.
function payChecks(step, add, i) {
  const remainders = step.items.map(item => remainderFor(step.wallet, item.price))
  step.items.forEach((item, k) => {
    if (item.price > step.wallet) add(i, `item ${k + 1} costs ₹${item.price}, more than the wallet (₹${step.wallet}). Lower the price or raise the wallet.`)
  })
  if (new Set(step.choices).size !== step.choices.length) add(i, 'choices must be different from each other. Change the repeated choice.')
  step.choices.forEach((value, k) => { if (value > step.wallet) add(i, `choice ${k + 1} is ₹${value}, more than the wallet (₹${step.wallet}). Use an amount the wallet can hold.`) })
  templateChecks(step, { guide: LIMITS.feedback, ask: LIMITS.feedback, hint: LIMITS.feedback, ok: LIMITS.feedback, paidGuide: LIMITS.feedback, result: LIMITS.result }, step, add, i)
  remainders.forEach((value, k) => { if (!step.choices.includes(value)) add(i, `item ${k + 1} leaves ₹${value}, but ₹${value} is not one of the choices. Add it to choices so the item can be answered.`) })
}
// A compare step needs the pay step before it: it shows both of that step's items.
function compareChecks(steps, step, i, add) {
  const at = payStepIndex(steps, i)
  if (at < 0) return add(i, 'compare needs a pay step before it. Add a pay step earlier in steps.')
  if (Array.isArray(steps[at].items)) templateChecks(step, { payText: LIMITS.pickLabel + 8, leftText: LIMITS.pickLabel + 8 }, steps[at], add, i)
}

/**
 * Checks a list of steps. `label(i)` names the step in messages ("Step 4" for a game, a sample name for samples).
 * @returns {{message:string,step:number|null}[]}
 */
export function validateSteps(steps, scenes = {}, label = i => `Step ${i + 1}`) {
  const issues = []
  const add = (i, message) => issues.push({ step: i + 1, message: `${label(i)}: ${message}` })
  const known = Object.keys(scenes)
  steps.forEach((step, i) => {
    if (!step || typeof step !== 'object') return add(i, 'is not an object. Write each step as { ... } in content.js.')
    const type = stepType(step)
    let schema
    if (type === 'question') {
      schema = question[step.kind]
      if (!schema) return add(i, `kind must be one of ${KINDS.map(k => `"${k}"`).join(', ')}${step.kind ? `, not "${step.kind}"` : ''}. For a setup or a definition use type "scene" or "learn".`)
    } else schema = type === 'scene' ? sceneStep : type === 'learn' ? learnStep : type === 'pay' ? payStep : compareStep
    const result = schema.safeParse(step)
    if (!result.success) for (const issue of result.error.issues) add(i, describe(issue))
    if (type !== 'learn' && step.scene !== undefined && !known.includes(step.scene)) add(i, `scene "${step.scene}" is not defined. Add it to scenes in content.js, or fix the id.${known.length ? ` Known scenes: ${known.join(', ')}.` : ' There are no scenes yet.'}`)
    if (type !== 'learn') {
      const total = (scenes[step.scene]?.facts?.length ?? 0) + (Array.isArray(step.facts) ? step.facts.length : 0)
      if (total > LIMITS.facts) add(i, `scene facts plus its own facts make ${total} facts (limit ${LIMITS.facts}). Remove facts, or split the beat into more steps.`)
    }
    if (type === 'question' && Array.isArray(step.right) && Array.isArray(step.opts)) for (const r of step.right) if (r >= step.opts.length) add(i, `right index ${r} is outside the ${step.opts.length} options. Use 0 to ${step.opts.length - 1}.`)
    if (type === 'question' && Array.isArray(step.opts)) {
      const priced = step.opts.filter(option => option && option.price !== undefined).length
      if (priced > 0 && priced < step.opts.length) add(i, 'only some options have a price. If one option has a price, give every option of that question a price.')
    }
    if (type === 'pay' && result.success) payChecks(step, add, i)
    if (type === 'compare' && result.success) compareChecks(steps, step, i, add)
    strings(step, [], (value, path) => {
      if (QUIET.has(path[0]) || path.at(-1) === 'icon' || path.at(-1) === 'img') return
      const name = fieldName(path)
      const banned = BANNED.exec(value)
      if (banned) add(i, `${name} uses the word "${banned[0]}". Use friendlier wording, for example "not quite" or "try again".`)
      const forbidden = FORBIDDEN.exec(value)
      if (forbidden) add(i, `${name} contains "${forbidden[0].trim()}". Do not use em dashes, the word "course" or "Rs". Use a comma, a full stop or the ₹ sign.`)
    })
  })
  return issues
}

/** Validates a whole game. Accepts `steps` or the older `questions`. Returns an array of issues, empty when valid. */
export function validateGame(input) {
  const issues = []
  const game = normalizeGame(input)
  const add = message => issues.push({ step: null, message: `Game: ${message}` })
  if (input.steps && input.questions) add('both "steps" and "questions" are present. Keep only "steps".')
  const { steps, ...rest } = game
  const result = gameShape.safeParse({ ...rest, id: rest.meta?.id ?? rest.id, title: rest.meta?.title ?? rest.title, ageLabel: rest.meta?.ageLabel ?? rest.ageLabel, steps })
  if (!result.success) for (const issue of result.error.issues) issues.push({ step: null, message: `Game: ${describe(issue)}` })
  strings(rest, [], (value, path) => {
    if (QUIET.has(path[0])) return
    const banned = BANNED.exec(value), forbidden = FORBIDDEN.exec(value)
    if (path[0] === 'scenes') { if (banned) add(`scenes.${path.join('.').replace(/^scenes\./, '')} uses the word "${banned[0]}". Use friendlier wording.`); return }
    if (banned) add(`${path.join('.')} uses the word "${banned[0]}". Use friendlier wording.`)
    if (forbidden) add(`${path.join('.')} contains "${forbidden[0].trim()}". Do not use em dashes, the word "course" or "Rs ".`)
  })
  if (!Array.isArray(steps)) return issues
  issues.push(...validateSteps(steps, game.scenes))
  const questions = steps.filter(isProgressStep).length
  if (questions < LIMITS.questionsMin) add(`${questions} question step${questions === 1 ? '' : 's'} (minimum ${LIMITS.questionsMin}). Add more question steps. Scene and learn steps do not count.`)
  if (questions > LIMITS.questionsMax) add(`${questions} question steps (maximum ${LIMITS.questionsMax}). Remove some, or split the game in two.`)
  if (steps.length > LIMITS.steps) add(`${steps.length} steps in total (limit ${LIMITS.steps}). Remove scene or learn steps, or split the game in two.`)
  return issues
}
