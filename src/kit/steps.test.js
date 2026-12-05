import { describe, expect, it } from 'vitest'
import { glueAmounts, isFirstScene, resolveFacts } from './steps.js'

describe('glueAmounts', () => {
  it('keeps a comma or a full stop after an amount', () => {
    expect(glueAmounts('Yes! ₹5 is more than ₹3, so go on.')).toContain('₹3, so')
    expect(glueAmounts('You have ₹10.')).toBe('You have ₹10.')
  })
  it('keeps thousands grouping and glues an amount to the next word', () => {
    expect(glueAmounts('Pay ₹1,250 now')).toBe('Pay ₹1,250\u00a0now')
    expect(glueAmounts('It costs ₹1000 in all')).toBe('It costs ₹1,000\u00a0in all')
  })
})

describe('resolveFacts', () => {
  it('puts the scene facts first and then the step facts', () => {
    const scenes = { one: { facts: [['A', '1']] } }
    expect(resolveFacts({ scene: 'one', facts: [['B', '2']] }, scenes)).toEqual([['A', '1'], ['B', '2']])
    expect(resolveFacts({ facts: [['B', '2']] }, scenes)).toEqual([['B', '2']])
    expect(resolveFacts({}, undefined)).toEqual([])
  })
})

describe('isFirstScene', () => {
  it('is true for the first scene only', () => {
    const steps = [{ type: 'learn' }, { type: 'scene' }, { type: 'scene' }]
    expect(steps.map((_, i) => isFirstScene(steps, i))).toEqual([false, true, false])
  })
})
