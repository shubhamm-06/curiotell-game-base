// Step helpers shared by the schema, the game shell, the screens and the checks.
// A game is a flat list of steps. A step is a question (default), a scene or a learn card.
import { inr } from './money.js'

/** Every content limit in one place. The schema, the validator messages and the layout check read these. */
export const LIMITS = {
  prompt: 90, // question text
  feedback: 80, // ok and no lines
  chip: 50, // question type chip
  sceneLine: 80,
  sceneLines: 2,
  term: 24,
  learnText: 90,
  exampleText: 80,
  factLabel: 16,
  factValue: 10,
  facts: 3, // facts on one screen, scene facts plus the step's own facts
  option: 24,
  optionsMin: 2,
  optionsMax: 4,
  questionsMin: 3,
  questionsMax: 10,
  steps: 16 // all step types together
}

/** Question text length classes, picked from the character count. No manual flag. */
export const CLASS_LIMITS = { short: 40, medium: 65, long: 90 }
/** Lines each class may take on a phone (375px and 390px wide). */
export const CLASS_LINES = { short: 3, medium: 3, long: 4 }
export function lengthClass(text = '') {
  const n = [...String(text)].length
  return n <= CLASS_LIMITS.short ? 'short' : n <= CLASS_LIMITS.medium ? 'medium' : 'long'
}

/**
 * Keeps rupee amounts from splitting across lines, without touching the copy. Display only: swaps a plain space for U+00A0
 * after a lone "a", "an" or "the" that is followed by a ₹ amount, and between a ₹ amount and the next word.
 * The ₹ stays attached to its number because the copy already writes "₹60".
 */
export function glueAmounts(text) {
  if (typeof text !== 'string') return text
  const formatted = text.replace(/₹\s*(-?[\d,]+)/gu, (_, amount) => inr(Number(amount.replaceAll(',', ''))))
  return formatted.replace(/(?<![\p{L}\p{N}])(a|an|the) (?=₹)/giu, '$1 ').replace(/(₹[\d.,]*\d) (?=\S)/gu, '$1 ')
}

/** 'scene' and 'learn' are step types. Everything else is a question, so older content keeps working. */
export function stepType(step) {
  return step?.type === 'scene' || step?.type === 'learn' ? step.type : 'question'
}

/** Accepts the older `questions` list as an alias of `steps`. */
export function normalizeGame(game) {
  const { questions, ...rest } = game
  return { ...rest, scenes: game.scenes ?? {}, steps: game.steps ?? questions ?? [] }
}

/** Scene facts first, then the step's own facts. */
export function resolveFacts(step, scenes = {}) {
  return [...(scenes?.[step?.scene]?.facts ?? []), ...(step?.facts ?? [])]
}

export function questionCount(steps) {
  return steps.filter(step => stepType(step) === 'question').length
}

/** Question steps before step `i`. This is the 0 based position of the next question. */
export function questionsBefore(steps, i) {
  return steps.slice(0, i).filter(step => stepType(step) === 'question').length
}

/**
 * Progress for the top bar at step `i`. Scene and learn steps never change it: they show the
 * position of the next question. After the last question the bar stays full.
 */
export function progressAt(steps, i, answered = false) {
  const total = questionCount(steps)
  const before = questionsBefore(steps, i)
  const isQuestion = stepType(steps[i]) === 'question'
  if (isQuestion) return { current: before, total, answered }
  return before >= total ? { current: Math.max(total - 1, 0), total, answered: true } : { current: before, total, answered: false }
}

/** Only the first scene of a game says Start. Every later scene says Next. */
export function isFirstScene(steps, i) {
  return stepType(steps[i]) === 'scene' && !steps.slice(0, i).some(step => stepType(step) === 'scene')
}
