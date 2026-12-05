// The game state machine, kept apart from GameShell so it can be tested without a browser.
// Questions are the progress steps. Each earns one star. Retries never take a star back.
// Play always starts at step 1: nothing is saved between visits (see completion.js).
import { isProgressStep } from './steps.js'

/**
 * @typedef {{index:number,tapped:number|null,tries:number,phase:string,stars:number,starred:boolean,hintUsed:boolean,misses:number,miss:boolean}} GameState
 * phase: intro, answer (a question waits for a tap), right, wrong (a not quite tap on a question without retry), view (a scene or learn step), end.
 * starred: this step has already given its star. miss: a not quite hint is showing and the question is still open (retry).
 */
export const initial = Object.freeze({ index: 0, tapped: null, tries: 0, phase: 'intro', stars: 0, starred: false, hintUsed: false, misses: 0, miss: false })

export const phaseFor = type => (type === 'question' ? 'answer' : 'view')
const stepReset = { tapped: null, tries: 0, starred: false, hintUsed: false, miss: false }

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
    case 'CONTINUE': {
      if (state.index + 1 >= action.count) return { ...state, phase: 'end' }
      return { ...state, ...stepReset, index: state.index + 1, phase: phaseFor(action.nextType) }
    }
    case 'REPLAY':
    case 'CLOSE': return { ...initial }
    default: return state
  }
}

/** Whether the top bar fills the current step's segment. It fills at the same moment the step's star is earned. */
export function answeredIn(step, phase) {
  return isProgressStep(step) && phase === 'right'
}
