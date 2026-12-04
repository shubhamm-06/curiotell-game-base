import { afterEach, describe, expect, it, vi } from 'vitest'
import { armTapGuard } from './tapGuard.js'

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs() })

describe('tap guard', () => {
  it('uses no delay in test mode', () => {
    let handler
    vi.stubGlobal('document', { addEventListener: (_name, callback, capture) => { handler = callback; expect(capture).toBe(true) } })
    armTapGuard()
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn(), stopImmediatePropagation: vi.fn() }
    handler(event)
    expect(event.preventDefault).not.toHaveBeenCalled()
  })
  it('blocks a fast second click for 400ms outside tests', () => {
    vi.stubEnv('MODE', 'development')
    let handler
    vi.stubGlobal('document', { addEventListener: (_name, callback) => { handler = callback } })
    vi.useFakeTimers(); vi.setSystemTime(1000)
    armTapGuard()
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn(), stopImmediatePropagation: vi.fn() }
    handler(event)
    expect(event.preventDefault).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(400)
    handler(event)
    expect(event.preventDefault).toHaveBeenCalledOnce()
  })
})
