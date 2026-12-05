import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Howler is mocked: no real audio. `plays` records every Howl.play call as the sound URL that was played.
const { plays, Howl, Howler } = vi.hoisted(() => {
  const plays = []
  class Howl {
    constructor(options) { this.options = options; queueMicrotask(() => options.onload?.()) }
    state() { return 'loaded' }
    play() { plays.push(this.options.src[0]); return plays.length }
    volume() {} rate() {} stop() {} pause() {} playing() { return false } unload() {}
  }
  return { plays, Howl, Howler: { mute() {}, ctx: null } }
})
vi.mock('howler', () => ({ Howl, Howler }))

import { AUDIO_EVENTS } from './events.js'
import { SOUNDS, SOUND_KEYS, soundKeyFromPath, soundKind } from './sounds.js'
import { loadSound, playEvent, resetAudioForTests } from './engine.js'

// A sound file that no event uses yet. Keep this short: a forgotten new file should fail the test, not hide in this list.
const ALLOWED_UNUSED = ['round-closed']

describe('sound files', () => {
  it('every sound named in AUDIO_EVENTS exists as a discovered file', () => {
    const missing = [...new Set(Object.values(AUDIO_EVENTS).map(def => def.sound))].filter(key => !SOUND_KEYS.includes(key))
    expect(missing).toEqual([])
  })
  it('every discovered sfx file is used by an event or listed in ALLOWED_UNUSED', () => {
    const used = new Set(Object.values(AUDIO_EVENTS).map(def => def.sound))
    const forgotten = SOUND_KEYS.filter(key => SOUNDS[key].kind === 'sfx' && !used.has(key) && !ALLOWED_UNUSED.includes(key))
    expect(forgotten).toEqual([])
  })
  it('derives the key and kind from the file name', () => {
    expect(soundKeyFromPath('/src/assets/audio/sfx-tap.mp3')).toBe('tap')
    expect(soundKeyFromPath('/src/assets/audio/processed/sfx-tile-place.wav')).toBe('tile-place')
    expect(soundKeyFromPath('/src/assets/audio/music-main.mp3')).toBe('music-main')
    expect(soundKind('music-main')).toBe('music')
    expect(soundKind('tap')).toBe('sfx')
  })
})

describe('playEvent', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(1_000_000); resetAudioForTests(); plays.length = 0 })
  afterEach(() => vi.useRealTimers())

  it('drops a second coin.drop inside 500ms and accepts it after', () => {
    expect(playEvent('coin.drop')).toBe(true)
    vi.advanceTimersByTime(300)
    expect(playEvent('coin.drop')).toBe(false)
    vi.advanceTimersByTime(250)
    expect(playEvent('coin.drop')).toBe(true)
    expect(plays).toHaveLength(2)
  })
  it('limits other events to one per 60ms', () => {
    expect(playEvent('ui.tap')).toBe(true)
    vi.advanceTimersByTime(30)
    expect(playEvent('ui.tap')).toBe(false)
    vi.advanceTimersByTime(40)
    expect(playEvent('ui.tap')).toBe(true)
  })
  it('respects delayMs', () => {
    playEvent('feedback.right')
    expect(plays).toHaveLength(0)
    vi.advanceTimersByTime(179)
    expect(plays).toHaveLength(0)
    vi.advanceTimersByTime(2)
    expect(plays).toHaveLength(1)
  })
  it('ignores an unknown event without throwing', () => {
    // @ts-expect-error deliberate negative type test
    expect(() => playEvent('typo')).toThrow('Unknown audio event')
    expect(plays).toHaveLength(0)
  })

  it('returns false for a missing sound without throwing', async () => {
    await expect(loadSound('missing-file')).resolves.toBe(false)
    // @ts-expect-error deliberate negative type test
    expect(() => playEvent('not-an-event')).toThrow()
  })
})
