import { describe, expect, it } from 'vitest'
import { inr } from './money.js'

describe('inr', () => {
  it('places the rupee sign first and groups Indian digits', () => {
    expect(inr(2500)).toBe('₹2,500')
    expect(inr(-2500)).toBe('-₹2,500')
    expect(inr(1234567.9)).toBe('₹12,34,567')
  })
})
