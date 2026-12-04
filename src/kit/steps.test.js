import { describe, expect, it } from 'vitest'
import { fillPlaceholders, glueAmounts } from './steps.js'

describe('glueAmounts', () => {
  it('keeps a comma or a full stop after an amount', () => {
    expect(glueAmounts('Yes! ₹5 is less than ₹8, so this stall charges less.')).toContain('₹8, so')
    expect(glueAmounts('You have ₹10.')).toBe('You have ₹10.')
  })
  it('keeps thousands grouping and glues an amount to the next word', () => {
    expect(glueAmounts('Pay ₹1,250 now')).toBe('Pay ₹1,250\u00a0now')
    expect(glueAmounts('You pay ₹10 for it')).toBe('You pay ₹10\u00a0for it')
  })
})

describe('fillPlaceholders', () => {
  it('fills {price} and {left} and leaves other text alone', () => {
    expect(fillPlaceholders('You paid ₹{price}. ₹{left} left.', { price: 5, left: 5 })).toBe('You paid ₹5. ₹5 left.')
  })
})
