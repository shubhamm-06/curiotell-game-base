// Step helpers shared by the schema, the game shell, the screens and the checks.
// A game is a flat list of steps. A step is a question (the default), a scene or a learn card.
import { inr } from './money.js'

/** Every content limit in one place. The schema and the validator messages read these. */
export const LIMITS = {
  prompt: 90, // question text
  feedback: 80, // guide, ok and no lines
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
  money: 1000, // the largest amount of money: a price on a card, or a note or coin in a scene's art. It prints as ₹1,000
  art: 3 // pictures or amounts on a scene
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

/** 'scene' and 'learn' are step types. Everything else is a question. */
export function stepType(step) {
  return step?.type === 'scene' || step?.type === 'learn' ? step.type : 'question'
}

/** Questions are the progress steps: they fill the progress bar, count toward the 3 step minimum and earn one star. Scene and learn steps never do. */
export function isProgressStep(step) {
  return stepType(step) === 'question'
}

/** Scene facts first, then the step's own facts. */
export function resolveFacts(step, scenes = {}) {
  return [...(scenes?.[step?.scene]?.facts ?? []), ...(step?.facts ?? [])]
}

/** Number of question steps. */
export function questionCount(steps) {
  return steps.filter(isProgressStep).length
}

/** Question steps before step `i`. This is the 0 based position of the next one. */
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
  if (isProgressStep(steps[i])) return { current: before, total, answered }
  return before >= total ? { current: Math.max(total - 1, 0), total, answered: true } : { current: before, total, answered: false }
}

/** Only the first scene of a game says Start. Every later scene says Next. */
export function isFirstScene(steps, i) {
  return stepType(steps[i]) === 'scene' && !steps.slice(0, i).some(step => stepType(step) === 'scene')
}
