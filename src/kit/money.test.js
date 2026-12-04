import { describe, expect, it } from 'vitest'
import { inr, moneyKind, remainderFor } from './money.js'

describe('inr', () => {
  it('places the rupee sign first and groups Indian digits', () => {
    expect(inr(2500)).toBe('₹2,500')
    expect(inr(-2500)).toBe('-₹2,500')
    expect(inr(1234567.9)).toBe('₹12,34,567')
  })
})

describe('remainderFor and moneyKind', () => {
  it('computes the remainder as wallet minus price for any wallet and price', () => {
    expect(remainderFor(10, 5)).toBe(5)
    expect(remainderFor(10, 8)).toBe(2)
    expect(remainderFor(7, 7)).toBe(0)
    for (let wallet = 1; wallet <= 10; wallet++) for (let price = 1; price <= wallet; price++) expect(remainderFor(wallet, price) + price).toBe(wallet)
  })
  it('draws the fewest pieces: the ₹10 wallet is one note, the change one coin', () => {
    expect(moneyKind(10)).toBe('note')
    expect(moneyKind(5)).toBe('coin')
    expect(moneyKind(2)).toBe('coin')
  })
})
