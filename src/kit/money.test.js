import { describe, expect, it } from 'vitest'
import { inr, moneyKind } from './money.js'
import { LIMITS } from './steps.js'

describe('inr', () => {
  it('places the rupee sign first and groups Indian digits', () => {
    expect(inr(2500)).toBe('₹2,500')
    expect(inr(-2500)).toBe('-₹2,500')
    expect(inr(1234567.9)).toBe('₹12,34,567')
  })
  it('prints the largest amount the limit allows with four digits and a comma', () => {
    expect(LIMITS.money).toBe(1000)
    expect(inr(LIMITS.money)).toBe('₹1,000')
  })
})

describe('moneyKind', () => {
  it('draws the fewest pieces: a note from ₹10 up and a coin below that', () => {
    expect(moneyKind(10)).toBe('note')
    expect(moneyKind(1000)).toBe('note')
    expect(moneyKind(9)).toBe('coin')
    expect(moneyKind(2)).toBe('coin')
  })
})
