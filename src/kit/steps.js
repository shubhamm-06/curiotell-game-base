// Step helpers shared by the schema, the game shell, the screens and the checks.
// A game is a flat list of steps. A step is a question (default), a scene or a learn card.
import { inr } from './money.js'

/** Every content limit in one place. The schema and the validator messages read these. */
export const LIMITS = {
  prompt: 90, // question text
  feedback: 80, // ok and no lines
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
  steps: 16, // all step types together
  money: 10, // the largest wallet, price and remainder. The wallet is one note, the change one coin
  art: 3, // pictures or amounts on a scene
  payItems: 2, // items on a pay step
  payChoices: 3, // remainder choices on a pay step
  result: 90, // the pay result line, after {price} and {left} are filled in. It becomes the question text after Pay
  pickLabel: 16 // compare "your pick" label
}

/**
 * Keeps rupee amounts from splitting across lines, without touching the copy. Display only: swaps a plain space for U+00A0
 * after a lone "a", "an" or "the" that is followed by a ₹ amount, and between a ₹ amount and the next word.
 * The ₹ stays attached to its number because the copy already writes "₹60".
 */
export function glueAmounts(text) {
  if (typeof text !== 'string') return text
  const formatted = text.replace(/₹\s*(-?\d(?:[\d,]*\d)?)/gu, (_, amount) => inr(Number(amount.replaceAll(',', ''))))
  return formatted.replace(/(?<![\p{L}\p{N}])(a|an|the) (?=₹)/giu, '$1 ').replace(/(₹[\d.,]*\d) (?=\S)/gu, '$1 ')
}

/** 'scene', 'learn', 'pay' and 'compare' are step types. Everything else is a question, so older content keeps working. */
export function stepType(step) {
  return step?.type === 'scene' || step?.type === 'learn' || step?.type === 'pay' || step?.type === 'compare' ? step.type : 'question'
}

/** Question, pay and compare steps are the progress steps: they fill the progress bar, count toward the 3 step minimum and earn one star. Scene and learn steps never do. */
export function isProgressStep(step) {
  const type = stepType(step)
  return type === 'question' || type === 'pay' || type === 'compare'
}

/** Index of the pay step that a compare step at `i` belongs to: the nearest pay step before it, or -1. */
export function payStepIndex(steps, i) {
  for (let k = i - 1; k >= 0; k--) if (stepType(steps[k]) === 'pay') return k
  return -1
}

/** Replaces {price} and {left} in the pay result line. */
export function fillPlaceholders(text, values) {
  return String(text).replace(/\{(price|left)\}/g, (_, key) => String(values[key]))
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

/** Progress steps (question, pay and compare). */
export function questionCount(steps) {
  return steps.filter(isProgressStep).length
}

/** Progress steps before step `i`. This is the 0 based position of the next one. */
export function questionsBefore(steps, i) {
  return steps.slice(0, i).filter(isProgressStep).length
}

/**
 * Progress for the top bar at step `i`. Scene and learn steps never change it: they show the
 * position of the next question. After the last question the bar stays full.
 */
export function progressAt(steps, i, answered = false) {
  const total = questionCount(steps)
  const before = questionsBefore(steps, i)
  const isQuestion = isProgressStep(steps[i])
  if (isQuestion) return { current: before, total, answered }
  return before >= total ? { current: Math.max(total - 1, 0), total, answered: true } : { current: before, total, answered: false }
}

/** Only the first scene of a game says Start. Every later scene says Next. */
export function isFirstScene(steps, i) {
  return stepType(steps[i]) === 'scene' && !steps.slice(0, i).some(step => stepType(step) === 'scene')
}
