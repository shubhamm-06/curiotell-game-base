// The game state machine, kept apart from GameShell so it can be tested without a browser.
// Progress steps are question, pay and compare. Each earns one star. Retries never take a star back.
// Play always starts at step 1: nothing is saved between visits (see completion.js).
import { isProgressStep, stepType } from './steps.js'
import { isRightChoice } from './pay.js'

/**
 * @typedef {{index:number,tapped:number|null,tries:number,phase:string,stars:number,starred:boolean,hintUsed:boolean,misses:number,miss:boolean,choice:number|null,predicted:number|null}} GameState
 * phase: intro, answer, right (a right answer, or a right prediction waiting for Pay), wrong, view (scene, learn, compare),
 * paying (the money and the item are moving), paid, end.
 * starred: this step has already given its star. miss: a not quite hint is showing and the step is still open (retry and pay).
 * choice: the item picked on a pay step.
 */
export const initial = Object.freeze({ index: 0, tapped: null, tries: 0, phase: 'intro', stars: 0, starred: false, hintUsed: false, misses: 0, miss: false, choice: null, predicted: null })

export const phaseFor = type => (type === 'question' || type === 'pay' ? 'answer' : 'view')
const stepReset = { tapped: null, tries: 0, starred: false, hintUsed: false, miss: false, predicted: null }

/** @param {GameState} state @param {any} action @returns {GameState} */
export function reducer(state, action) {
  switch (action.type) {
    case 'PLAY': return { ...state, phase: phaseFor(action.nextType) }
    case 'PICK': {
      if (state.phase !== 'answer') return state
      const base = { ...state, tapped: action.index, tries: state.tries + 1 }
      if (action.correct) return { ...base, miss: false, phase: 'right', stars: state.stars + 1, starred: true }
      if (action.retry) return { ...base, miss: true, misses: state.misses + 1, hintUsed: true } // stays open: nothing is revealed and every option stays tappable
      return { ...base, phase: 'wrong' }
    }
    case 'PAY_ITEM': {
      if (state.phase !== 'answer' && state.phase !== 'right') return state // nothing changes once Pay is tapped
      if (action.item === state.choice) return state // tapping the pick again changes nothing
      return { ...state, choice: action.item, predicted: null, miss: false, phase: 'answer' }
    }
    case 'PAY_PREDICT': {
      if (state.phase !== 'answer' || state.choice === null) return state
      const base = { ...state, predicted: action.index, tapped: action.index, tries: state.tries + 1 }
      return isRightChoice(action.step, state.choice, action.index) ? { ...base, miss: false, phase: 'right' } : { ...base, miss: true, misses: state.misses + 1, hintUsed: true }
    }
    case 'PAY_PAY': {
      // Pay posts once: only a step holding a right prediction can pay, and paying leaves that phase, so taps while it moves do nothing.
      if (state.phase !== 'right' || state.choice === null || !isRightChoice(action.step, state.choice, state.predicted)) return state
      return { ...state, phase: 'paying', stars: state.stars + 1, starred: true }
    }
    case 'PAY_DONE': return state.phase === 'paying' ? { ...state, phase: 'paid' } : state
    case 'CONTINUE': {
      if (state.index + 1 >= action.count) return { ...state, phase: 'end' }
      // The compare step has nothing to answer: it earns its star as it opens, and its progress segment fills at the same moment.
      const compare = action.nextType === 'compare'
      return { ...state, ...stepReset, stars: state.stars + (compare ? 1 : 0), starred: compare, index: state.index + 1, choice: action.nextType === 'pay' ? null : state.choice, phase: phaseFor(action.nextType) }
    }
    case 'REPLAY':
    case 'CLOSE': return { ...initial }
    default: return state
  }
}

/** Whether the top bar fills the current step's segment. It fills at the same moment the step's star is earned. */
export function answeredIn(step, phase) {
  if (!isProgressStep(step)) return false
  const type = stepType(step)
  return type === 'pay' ? phase === 'paying' || phase === 'paid' : type === 'compare' ? phase === 'view' : phase === 'right'
}
