import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadProgress, saveProgress, setProgressStorageKey } from './progress.js'

afterEach(() => { vi.unstubAllGlobals(); setProgressStorageKey('curiotell.test.save.v1') })

describe('progress storage', () => {
  it('returns a safe default for invalid JSON and invalid shapes', () => {
    setProgressStorageKey('curiotell.sample.save.v1')
    vi.stubGlobal('localStorage', { getItem: () => '{bad json' })
    expect(loadProgress()).toEqual({ stepIndex: 0, stars: 0 })
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ stepIndex: -1, stars: 3 }) })
    expect(loadProgress()).toEqual({ stepIndex: 0, stars: 0 })
  })
  it('saves only the progress shape', () => {
    const setItem = vi.fn()
    vi.stubGlobal('localStorage', { setItem })
    expect(saveProgress({ stepIndex: 2, stars: 1 })).toBe(true)
    expect(setItem).toHaveBeenCalledWith('curiotell.test.save.v1', '{"stepIndex":2,"stars":1}')
    expect(saveProgress({ stepIndex: -1, stars: 1 })).toBe(false)
  })
})
