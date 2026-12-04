import { afterEach, describe, expect, it, vi } from 'vitest'
import { track, setTrackGameId } from './track.js'

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

describe('track', () => {
  it('does nothing safely when gtag is unavailable', () => {
    const win = { parent: null, console: { debug: vi.fn() } }
    win.parent = win
    vi.stubGlobal('window', win)
    setTrackGameId('sample-game')
    expect(() => track('game_started')).not.toThrow()
  })
  it('catches a throwing gtag and sends the game id without personal data', () => {
    const gtag = vi.fn(() => { throw Error('analytics unavailable') })
    const win = { gtag, parent: null, console: { debug: vi.fn() } }
    win.parent = win
    vi.stubGlobal('window', win)
    setTrackGameId('sample-game')
    expect(() => track('step_completed', { step: 1, tries: 1 })).not.toThrow()
    expect(gtag).toHaveBeenCalledWith('event', 'step_completed', { step: 1, tries: 1, game_id: 'sample-game' })
  })
})
