import { describe, expect, it } from 'vitest'
import { answeredIn, initial, phaseFor, reducer } from './gameState.js'
import { isProgressStep, progressAt, questionCount, stepType } from './steps.js'
import { steps } from './testGame.js'

// steps: 0 scene, 1 cards question with retry, 2 amount question, 3 learn, 4 list question
const run = (state, ...actions) => actions.reduce(reducer, state)
const playing = (index = 0) => ({ ...initial, index, phase: phaseFor(stepType(steps[index])) })
const pick = (index, correct, retry = false) => ({ type: 'PICK', index, correct, retry })
const next = state => ({ type: 'CONTINUE', count: steps.length, nextType: stepType(steps[state.index + 1]) })

describe('question with retry', () => {
  const q = steps[1]
  it('a not quite tap keeps the answer phase, reveals nothing and keeps every option tappable', () => {
    const state = run(playing(1), pick(1, false, true))
    expect(state).toMatchObject({ phase: 'answer', miss: true, tapped: 1, tries: 1, hintUsed: true, stars: 0, starred: false, misses: 1 })
    expect(run(state, pick(1, false, true))).toMatchObject({ phase: 'answer', tries: 2, misses: 2 })
  })
  it('a right tap after a miss gives the star and ends the hint', () => {
    const state = run(playing(1), pick(1, false, true), pick(0, q.right.includes(0), true))
    expect(state).toMatchObject({ phase: 'right', miss: false, stars: 1, tries: 2, hintUsed: true })
  })
  it('a right first tap uses no hint', () => {
    expect(run(playing(1), pick(0, true, true))).toMatchObject({ phase: 'right', hintUsed: false, tries: 1, stars: 1 })
  })
  it('taps are ignored once the question is answered', () => {
    const done = run(playing(1), pick(0, true, true))
    expect(run(done, pick(1, false, true))).toEqual(done)
  })
})

describe('question without retry', () => {
  it('a not quite tap ends the question with no star and no hint count', () => {
    expect(run(playing(2), pick(0, false))).toMatchObject({ phase: 'wrong', stars: 0, hintUsed: false, misses: 0 })
  })
})

describe('steps', () => {
  it('only questions are progress steps', () => {
    expect(steps.map(stepType)).toEqual(['scene', 'question', 'question', 'learn', 'question'])
    expect(steps.filter(isProgressStep)).toHaveLength(3)
    expect(questionCount(steps)).toBe(3)
  })
  it('a scene or learn step starts in view and a question starts in answer', () => {
    expect(playing(0).phase).toBe('view')
    expect(playing(1).phase).toBe('answer')
    expect(playing(3).phase).toBe('view')
  })
  it('the bar holds its place on scene and learn steps and stays full after the last question', () => {
    expect(progressAt(steps, 0)).toEqual({ current: 0, total: 3, answered: false })
    expect(progressAt(steps, 3)).toEqual({ current: 2, total: 3, answered: false })
    expect(progressAt(steps, 2, true)).toEqual({ current: 1, total: 3, answered: true })
  })
})

describe('stars and progress', () => {
  it('a full play earns one star per question and retries do not reduce them', () => {
    let state = run(playing(0), next(playing(0)))
    expect(state).toMatchObject({ index: 1, phase: 'answer' })
    state = run(state, pick(1, false, true), pick(0, true, true), next(state))
    expect(state).toMatchObject({ index: 2, phase: 'answer', stars: 1, tapped: null, tries: 0, hintUsed: false, miss: false, starred: false })
    state = run(state, pick(0, false), next(state))
    expect(state).toMatchObject({ index: 3, phase: 'view', stars: 1 })
    state = run(state, next(state))
    expect(state).toMatchObject({ index: 4, phase: 'answer' })
    state = run(state, pick(0, true), next(state))
    expect(state).toMatchObject({ phase: 'end', stars: 2 })
  })
  it('the bar fills when the question is right and not before', () => {
    expect(answeredIn(steps[1], 'right')).toBe(true)
    expect(answeredIn(steps[1], 'answer')).toBe(false)
    expect(answeredIn(steps[1], 'wrong')).toBe(false) // no star, so no fill
    expect(answeredIn(steps[0], 'view')).toBe(false)
    expect(answeredIn(steps[3], 'view')).toBe(false)
  })
})

describe('no mid-game resume', () => {
  it('replay and close return to the intro at step 1 with nothing kept', () => {
    const state = { ...playing(3), stars: 2 }
    expect(reducer(state, { type: 'REPLAY' })).toEqual(initial)
    expect(reducer(state, { type: 'CLOSE' })).toEqual(initial)
    expect(initial).toMatchObject({ index: 0, phase: 'intro', stars: 0 })
  })
})
