import { describe, expect, it } from 'vitest'
import { shouldRotatePhone } from './fullscreen.js'

describe('phone rotation rule', () => {
  it('only requests portrait for a coarse-pointer phone in landscape', () => {
    expect(shouldRotatePhone(true, 844, 390)).toBe(true)
    expect(shouldRotatePhone(false, 844, 390)).toBe(false)
    expect(shouldRotatePhone(true, 1180, 820)).toBe(false)
    expect(shouldRotatePhone(true, 390, 844)).toBe(false)
  })
})
