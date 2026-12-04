import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Howler } from 'howler'
import { host, listenToHost, setHostGameId } from './bridge.js'

let parent
let listeners
let win
beforeEach(() => {
  parent = { postMessage: vi.fn() }
  listeners = {}
  win = { parent, addEventListener: (name, fn) => { listeners[name] = fn }, removeEventListener: vi.fn() }
  vi.stubGlobal('window', win)
  setHostGameId('test-game')
})
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

describe('host bridge', () => {
  it('sends nothing with an empty allowlist and never targets a wildcard', () => {
    vi.stubEnv('VITE_ALLOWED_PARENT_ORIGINS', '')
    host('ready', {})
    expect(parent.postMessage).not.toHaveBeenCalled()
    vi.stubEnv('VITE_ALLOWED_PARENT_ORIGINS', '*')
    host('ready', {})
    expect(parent.postMessage).not.toHaveBeenCalled()
  })
  it('sends the configured envelope only to exact allowed origins', () => {
    vi.stubEnv('VITE_ALLOWED_PARENT_ORIGINS', 'https://host.example, http://localhost:5174')
    host('progress', { step: 2 })
    expect(parent.postMessage).toHaveBeenCalledTimes(2)
    expect(parent.postMessage.mock.calls.map(([, origin]) => origin)).toEqual(['https://host.example', 'http://localhost:5174'])
    expect(parent.postMessage.mock.calls.every(([, origin]) => origin !== '*')).toBe(true)
    expect(parent.postMessage.mock.calls[0][0]).toEqual({ source: 'curiotell-game', game: 'test-game', type: 'progress', payload: { step: 2 } })
  })
  it('ignores messages from origins outside the allowlist', () => {
    vi.stubEnv('VITE_ALLOWED_PARENT_ORIGINS', 'https://host.example')
    const mute = vi.spyOn(Howler, 'mute')
    const stop = listenToHost()
    listeners.message({ source: parent, origin: 'https://other.example', data: { source: 'curiotell-host', type: 'init', muted: true } })
    expect(mute).not.toHaveBeenCalled()
    listeners.message({ source: parent, origin: 'https://host.example', data: { source: 'curiotell-host', type: 'init', muted: true } })
    expect(mute).toHaveBeenCalledWith(true)
    stop()
  })
})
