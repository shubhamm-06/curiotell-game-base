import { z } from 'zod'
import { ICON_NAMES } from './icon-names.js'
import { LIMITS, normalizeGame, stepType } from './steps.js'
import { PALETTES } from './palettes.js'

const PALETTE_IDS = PALETTES.map(p => p.id)

// Content validation. Every message names the step and the limit and tells the author what to do.
// Use validateGame(game) for a whole game and validateSteps(steps, scenes, label) for samples.

// "Rs" is the old way to write rupees. It is matched as a whole word with this exact case, so words like "others" pass.
const FORBIDDEN = { exec: value => /\u2014|\bcourse\b/i.exec(value) ?? /\bRs\b/.exec(value) }
const BANNED = /\b(?:incorrect|wrong|mistakes?|fail(?:ed|s)?|bad|no)\b/i
const KINDS = ['amount', 'cards', 'list']
const CHIP = /^Match the following · \d+ of \d+$/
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
const options = shape => z.array(shape).refine(list => list.length >= LIMITS.optionsMin && list.length <= LIMITS.optionsMax, { error: issue => `{field} count is ${issue.input.length} (allowed ${LIMITS.optionsMin} to ${LIMITS.optionsMax}). Add or remove options.` })

const common = {
  type: z.string().optional(),
  scene: z.string().optional(),
  facts: factList.optional(),
  right: z.array(z.number().int().min(0)).min(1),
  ok: text(LIMITS.feedback, 'Shorten the line. It explains the answer in one sentence.'),
  no: text(LIMITS.feedback, 'Shorten the line. It explains the answer in one sentence.'),
  prompt: text(LIMITS.prompt, 'Put the setup in a scene step before it and keep only the question here.')
}
const question = {
  amount: z.object({ ...common, kind: z.literal('amount'), opts: options(z.object({ icon: iconName.optional(), label: optionLabel }).strict()) }).strict(),
  cards: z.object({ ...common, kind: z.literal('cards'), opts: options(z.object({ img: z.string(), icon: iconName.optional(), label: optionLabel }).strict()) }).strict(),
  list: z.object({ ...common, kind: z.literal('list'), opts: options(z.object({ img: z.string().optional(), icon: iconName.optional(), label: optionLabel }).strict()) }).strict()
}
const sceneStep = z.object({
  type: z.literal('scene'),
  scene: z.string().optional(),
  facts: factList.optional(),
  lines: z.array(text(LIMITS.sceneLine, 'Shorten it, or split the idea across two scene steps.')).refine(list => list.length >= 1 && list.length <= LIMITS.sceneLines, { error: issue => issue.input.length === 0 ? '{field} has no lines. Add 1 or 2 lines.' : `{field} has ${issue.input.length} lines (limit ${LIMITS.sceneLines}). Split it into two scene steps, or move a definition into a learn step.` })
}).strict()
const learnStep = z.object({
  type: z.literal('learn'),
  term: text(LIMITS.term, 'Use one short word or phrase. One term per step.'),
  text: text(LIMITS.learnText, 'Keep the definition to one sentence. Put an example in the example card.'),
  example: z.object({ icon: iconName.optional(), text: text(LIMITS.exampleText, 'Shorten the example to one line.') }).strict().optional()
}).strict()

const sceneDictionary = z.record(z.string().regex(/^[a-z0-9-]+$/i, 'Scene ids use letters, numbers and hyphens only.'), z.object({ facts: factList }).strict())
const gameShape = z.object({
  id: text(60, 'Shorten the id.'), title: text(50, 'Shorten the title.'),
  meta: z.object({
    id: text(60, 'Shorten the id.'), title: text(50, 'Shorten the title.'), ageLabel: text(24, 'Shorten the label.'), sample: z.boolean(),
    storage: z.object({ save: z.string(), audio: z.string(), review: z.string() }).strict(),
    reviewSubject: z.string(),
    reviewCopy: z.object(Object.fromEntries(['question', 'rating', 'more', 'placeholder', 'send', 'skip', 'thanks'].map(key => [key, z.object({ text: z.string(), draft: z.boolean() }).strict()]))).strict()
  }).strict(),
  tier: z.enum(['1', '2', '3', '6-8', '8-11', '11-15']), theme: z.enum(['light', 'dark']).optional(), palette: z.enum(PALETTE_IDS).optional(),
  character: z.object({ id: z.string().optional(), seed: z.string().optional(), options: z.record(z.string(), z.unknown()).optional() }).strict().optional(),
  introMeta: text(80, 'Shorten the line.'), endLine: text(80, 'Shorten the line.'), ageLabel: text(24, 'Shorten the label.'), illustration: z.string(),
  scenes: sceneDictionary.optional(), steps: z.array(z.unknown())
}).strict()

const FIELD_NAMES = { prompt: 'question', ok: 'correct feedback line (ok)', no: 'not correct feedback line (no)', term: 'term', text: 'definition', opts: 'options', lines: 'scene', facts: 'facts' }
function fieldName(path) {
  const [head, i, tail] = path
  if (head === 'opts' && typeof i === 'number') return tail === 'label' ? `option ${i + 1} label` : `option ${i + 1} ${tail ?? ''}`.trim()
  if (head === 'lines' && typeof i === 'number') return `scene line ${i + 1}`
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
  if (issue.code === 'too_small' && issue.origin === 'array') return `${field} needs at least ${issue.minimum} item${issue.minimum === 1 ? '' : 's'}. Add one.`
  return issue.message.replace('{field}', field)
}

function strings(value, path, visit) {
  if (typeof value === 'string') visit(value, path)
  else if (Array.isArray(value)) value.forEach((item, i) => strings(item, [...path, i], visit))
  else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) strings(item, [...path, key], visit)
}
// These fields are not shown to the player as sentences, so wording rules do not apply to them.
const QUIET = new Set(['kind', 'type', 'img', 'icon', 'scene', 'id', 'illustration', 'tier', 'theme', 'palette', 'seed', 'character'])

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
    } else schema = type === 'scene' ? sceneStep : learnStep
    const result = schema.safeParse(step)
    if (!result.success) for (const issue of result.error.issues) add(i, describe(issue))
    // Chip label of a question. "question" or no value means the default chip.
    if (type === 'question' && step.type && step.type !== 'question' && step.type !== 'Choose the correct answer' && !CHIP.test(step.type)) add(i, `type "${step.type}" is not a chip label. Leave type out, or use "question".`)
    if (type !== 'learn' && step.scene !== undefined && !known.includes(step.scene)) add(i, `scene "${step.scene}" is not defined. Add it to scenes in content.js, or fix the id.${known.length ? ` Known scenes: ${known.join(', ')}.` : ' There are no scenes yet.'}`)
    if (type !== 'learn') {
      const total = (scenes[step.scene]?.facts?.length ?? 0) + (Array.isArray(step.facts) ? step.facts.length : 0)
      if (total > LIMITS.facts) add(i, `scene facts plus its own facts make ${total} facts (limit ${LIMITS.facts}). Remove facts, or split the beat into more steps.`)
    }
    if (type === 'question' && Array.isArray(step.right) && Array.isArray(step.opts)) for (const r of step.right) if (r >= step.opts.length) add(i, `right index ${r} is outside the ${step.opts.length} options. Use 0 to ${step.opts.length - 1}.`)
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
  const questions = steps.filter(step => stepType(step) === 'question').length
  if (questions < LIMITS.questionsMin) add(`${questions} question step${questions === 1 ? '' : 's'} (minimum ${LIMITS.questionsMin}). Add more question steps. Scene and learn steps do not count.`)
  if (questions > LIMITS.questionsMax) add(`${questions} question steps (maximum ${LIMITS.questionsMax}). Remove some, or split the game in two.`)
  if (steps.length > LIMITS.steps) add(`${steps.length} steps in total (limit ${LIMITS.steps}). Remove scene or learn steps, or split the game in two.`)
  return issues
}
