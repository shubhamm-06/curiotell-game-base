import { describe, expect, it } from 'vitest'
import { answeredIn, initial, reducer } from './gameState.js'
import { correctChoiceIndex, isRightChoice, remainderOf } from './pay.js'
import { isProgressStep, progressAt, questionCount, stepType } from './steps.js'
import { steps } from './testGame.js'

// steps: question (retry, prices), pay, compare
const pay = steps[1]
const run = (state, ...actions) => actions.reduce(reducer, state)
const playing = (index = 0) => ({ ...initial, index, phase: stepType(steps[index]) === 'compare' ? 'view' : 'answer' })
const choose = item => ({ type: 'PAY_ITEM', item })
const predict = index => ({ type: 'PAY_PREDICT', index, step: pay })

describe('remainder logic (pay step)', () => {
  it('is wallet minus price for the chosen item, computed from the content', () => {
    expect(remainderOf(pay, 0)).toBe(5)
    expect(remainderOf(pay, 1)).toBe(2)
    expect(pay.choices[correctChoiceIndex(pay, 0)]).toBe(5)
    expect(pay.choices[correctChoiceIndex(pay, 1)]).toBe(2)
  })
  it('follows the wallet and the price, nothing is hardcoded', () => {
    const other = { wallet: 9, choices: [1, 4, 6], items: [{ price: 5 }, { price: 3 }] }
    expect(remainderOf(other, 0)).toBe(4)
    expect(remainderOf(other, 1)).toBe(6)
    expect(isRightChoice(other, 0, 1)).toBe(true)
    expect(isRightChoice(other, 1, 1)).toBe(false)
    expect(isRightChoice(other, 1, 2)).toBe(true)
  })
  it('accepts only the remainder of the chosen item, so the same tap is right for one item and not quite for the other', () => {
    expect(isRightChoice(pay, 0, pay.choices.indexOf(5))).toBe(true)
    expect(isRightChoice(pay, 1, pay.choices.indexOf(5))).toBe(false)
    expect(isRightChoice(pay, 1, pay.choices.indexOf(2))).toBe(true)
    expect(isRightChoice(pay, 0, -1)).toBe(false)
  })
})

describe('pay step flow', () => {
  it('a not quite prediction shows the hint, stays open and allows a retry', () => {
    const state = run(playing(1), choose(1), predict(pay.choices.indexOf(8)))
    expect(state).toMatchObject({ phase: 'answer', miss: true, hintUsed: true, tries: 1, misses: 1 })
    const again = run(state, predict(pay.choices.indexOf(5)))
    expect(again).toMatchObject({ phase: 'answer', miss: true, tries: 2, misses: 2 })
    const right = run(again, predict(pay.choices.indexOf(2)))
    expect(right).toMatchObject({ phase: 'right', miss: false, tries: 3, hintUsed: true, stars: 0 })
  })
  it('switching the pick clears the prediction and the hint, and tapping the same pick changes nothing', () => {
    let state = run(playing(1), choose(0), predict(pay.choices.indexOf(8)))
    expect(state.miss).toBe(true)
    expect(run(state, choose(0))).toEqual(state)
    state = run(state, choose(1))
    expect(state).toMatchObject({ choice: 1, predicted: null, miss: false, phase: 'answer' })
    state = run(playing(1), choose(0), predict(pay.choices.indexOf(5)))
    expect(state.phase).toBe('right')
    state = run(state, choose(1))
    expect(state).toMatchObject({ choice: 1, predicted: null, phase: 'answer' })
    expect(run(state, { type: 'PAY_PAY', step: pay }).phase).toBe('answer')
  })
  it('Pay needs a right prediction', () => {
    const noPick = run(playing(1), { type: 'PAY_PAY', step: pay })
    expect(noPick.phase).toBe('answer')
    const miss = run(playing(1), choose(0), predict(pay.choices.indexOf(8)), { type: 'PAY_PAY', step: pay })
    expect(miss).toMatchObject({ phase: 'answer', stars: 0 })
  })
  it('Pay posts once and taps are ignored while it moves', () => {
    const ready = run(playing(1), choose(0), predict(pay.choices.indexOf(5)))
    const paying = run(ready, { type: 'PAY_PAY', step: pay })
    expect(paying).toMatchObject({ phase: 'paying', stars: 1, starred: true, choice: 0 })
    expect(run(paying, { type: 'PAY_PAY', step: pay }, { type: 'PAY_PAY', step: pay })).toEqual(paying)
    expect(run(paying, choose(1), predict(0))).toEqual(paying)
    const paid = run(paying, { type: 'PAY_DONE' })
    expect(paid).toMatchObject({ phase: 'paid', stars: 1 })
    expect(run(paid, { type: 'PAY_PAY', step: pay }, { type: 'PAY_DONE' }, choose(1))).toEqual(paid)
    expect(run(ready, { type: 'PAY_PAY', step: pay }, { type: 'PAY_PAY', step: pay }).stars).toBe(1)
    expect(run(ready, { type: 'PAY_DONE' })).toEqual(ready)
  })
  it('the star is one per step whatever the number of tries', () => {
    const state = run(playing(1), choose(1), predict(pay.choices.indexOf(8)), predict(pay.choices.indexOf(5)), predict(pay.choices.indexOf(2)), { type: 'PAY_PAY', step: pay })
    expect(state).toMatchObject({ stars: 1, tries: 3, hintUsed: true })
  })
})

describe('question with retry', () => {
  const q = steps[0]
  it('a not quite tap keeps the answer phase, reveals nothing and keeps every option tappable', () => {
    const state = run(playing(0), { type: 'PICK', index: 1, correct: false, retry: true })
    expect(state).toMatchObject({ phase: 'answer', miss: true, tapped: 1, tries: 1, hintUsed: true, stars: 0, starred: false })
    const second = run(state, { type: 'PICK', index: 1, correct: false, retry: true })
    expect(second).toMatchObject({ phase: 'answer', tries: 2 })
  })
  it('a right tap after a miss gives the star and ends the hint', () => {
    const state = run(playing(0), { type: 'PICK', index: 1, correct: false, retry: true }, { type: 'PICK', index: 0, correct: q.right.includes(0), retry: true })
    expect(state).toMatchObject({ phase: 'right', miss: false, stars: 1, tries: 2, hintUsed: true })
  })
  it('a question without retry still ends on a not quite tap, as before', () => {
    expect(run(playing(0), { type: 'PICK', index: 1, correct: false, retry: false })).toMatchObject({ phase: 'wrong', stars: 0, hintUsed: false })
  })
  it('a right first tap uses no hint', () => {
    expect(run(playing(0), { type: 'PICK', index: 0, correct: true, retry: true })).toMatchObject({ phase: 'right', hintUsed: false, tries: 1 })
  })
})

describe('compare step', () => {
  it('earns its star as it opens, and the progress segment fills at the same moment', () => {
    const opened = run({ ...playing(1), choice: 1, stars: 2, phase: 'paid' }, { type: 'CONTINUE', count: 3, nextType: 'compare', fromType: 'pay' })
    expect(opened).toMatchObject({ index: 2, phase: 'view', choice: 1, stars: 3, starred: true })
    expect(answeredIn(steps[2], opened.phase)).toBe(true)
  })
  it('leaving it adds nothing and ends the game', () => {
    expect(run({ ...playing(2), choice: 1, stars: 3, starred: true }, { type: 'CONTINUE', count: 3, nextType: 'question', fromType: 'compare' })).toMatchObject({ phase: 'end', stars: 3 })
  })
})

describe('progress steps and stars', () => {
  it('question, pay and compare are progress steps, so all three count toward the minimum', () => {
    expect(steps.map(stepType)).toEqual(['question', 'pay', 'compare'])
    expect(steps.every(isProgressStep)).toBe(true)
    expect(questionCount(steps)).toBe(3)
    expect(isProgressStep({ type: 'scene' })).toBe(false)
    expect(isProgressStep({ type: 'learn' })).toBe(false)
    expect(progressAt(steps, 1)).toEqual({ current: 1, total: 3, answered: false })
  })
  it('a full play earns three stars and retries do not reduce them', () => {
    let state = run(playing(0), { type: 'PICK', index: 1, correct: false, retry: true }, { type: 'PICK', index: 0, correct: true, retry: true })
    state = run(state, { type: 'CONTINUE', count: 3, nextType: 'pay' })
    expect(state).toMatchObject({ index: 1, phase: 'answer', choice: null, starred: false, tries: 0, hintUsed: false })
    state = run(state, choose(1), predict(pay.choices.indexOf(8)), predict(pay.choices.indexOf(2)), { type: 'PAY_PAY', step: pay })
    expect(state).toMatchObject({ phase: 'paying', stars: 2 })
    state = run(state, { type: 'PAY_DONE' }, { type: 'CONTINUE', count: 3, nextType: 'compare', fromType: 'pay' })
    expect(state).toMatchObject({ index: 2, phase: 'view', choice: 1, stars: 3 })
    state = run(state, { type: 'CONTINUE', count: 3, nextType: 'question', fromType: 'compare' })
    expect(state).toMatchObject({ phase: 'end', stars: 3 })
  })
  it('the bar fills for each type when its step is done', () => {
    expect(answeredIn(steps[0], 'right')).toBe(true)
    expect(answeredIn(steps[0], 'answer')).toBe(false)
    expect(answeredIn(steps[0], 'wrong')).toBe(false) // no star, so no fill
    expect(answeredIn(steps[1], 'right')).toBe(false)
    expect(answeredIn(steps[1], 'paying')).toBe(true)
    expect(answeredIn(steps[1], 'paid')).toBe(true)
    expect(answeredIn(steps[2], 'view')).toBe(true)
    expect(answeredIn({ type: 'scene' }, 'view')).toBe(false)
  })
})

describe('no mid-game resume', () => {
  it('replay and close return to the intro at step 1 with nothing kept', () => {
    const state = { ...playing(2), choice: 1, stars: 3, phase: 'view' }
    expect(reducer(state, { type: 'REPLAY' })).toEqual(initial)
    expect(reducer(state, { type: 'CLOSE' })).toEqual(initial)
    expect(initial).toMatchObject({ index: 0, phase: 'intro', stars: 0, choice: null })
  })
})
