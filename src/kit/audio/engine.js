// Audio engine: one Howl per sound, created on first use, with settings, rate limits and tab-visibility handling.
// Missing or broken files are skipped. Unknown event names throw in DEV and warn once in production.
import { Howl, Howler } from 'howler'
import { AUDIO_EVENTS, DEFAULT_RATE_LIMIT_MS, DEFAULT_STORAGE_KEY, RATE_LIMIT_MS } from './events.js'
import { SOUNDS, SOUND_KEYS } from './sounds.js'

/** @typedef {import('./events.js').AudioEventName} AudioEventName */

const warned = new Set()
const warnedUnknown = new Set()
function warn(message) {
  if (!import.meta.env?.DEV || warned.has(message)) return
  warned.add(message)
  console.warn(`[CurioTell audio] ${message}`)
}

// ---- State ----
const state = {
  storageKey: DEFAULT_STORAGE_KEY,
  settings: { music: true, sfx: true },
  muted: false,
  paused: false,
  unlocked: false,
  initCount: 0,
  /** @type {Map<string, { howl: Howl, status: 'loading'|'loaded'|'failed', waiters: Array<(ok: boolean) => void> }>} */
  sounds: new Map(),
  /** @type {Map<string, number>} */
  lastPlayed: new Map(),
  /** @type {Set<ReturnType<typeof setTimeout>>} */
  timers: new Set(),
  /** @type {{ key: string, id: number|undefined }|null} */
  bgm: null,
  snapshot: { music: true, sfx: true },
  listeners: new Set()
}

// ---- Settings (localStorage, always inside try/catch) ----
function loadSettings() {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(state.storageKey) ?? 'null')
    if (saved && typeof saved === 'object') return { music: saved.music !== false, sfx: saved.sfx !== false }
  } catch { /* storage blocked or corrupt: use the defaults */ }
  return { music: true, sfx: true }
}
function saveSettings() {
  try { globalThis.localStorage?.setItem(state.storageKey, JSON.stringify(state.settings)) } catch { /* storage blocked: the setting lasts for this visit only */ }
}
function publish() {
  state.snapshot = { ...state.settings }
  state.listeners.forEach(listener => listener())
}
/** For useAudio. @param {() => void} listener */
export function subscribeAudio(listener) { state.listeners.add(listener); return () => state.listeners.delete(listener) }
export function getAudioSnapshot() { return state.snapshot }

// ---- Loading ----
function entry(key) {
  const sound = SOUNDS[key]
  if (!sound) { warn(`No sound file for "${key}".`); return null }
  let item = state.sounds.get(key)
  if (item?.status === 'failed') { try { item.howl.unload() } catch { /* already gone */ } state.sounds.delete(key); item = undefined } // a new request retries a failed file
  if (item) return item
  item = { howl: null, status: 'loading', waiters: [] }
  const settle = (status) => {
    item.status = status
    item.waiters.splice(0).forEach(done => done(status === 'loaded'))
  }
  try {
    item.howl = new Howl({
      src: [sound.url], loop: sound.kind === 'music', volume: sound.volume, preload: true,
      onload: () => settle('loaded'),
      onloaderror: (_id, error) => { warn(`Could not load "${key}" (${error}).`); settle('failed') }
    })
  } catch (error) { warn(`Could not create "${key}" (${error}).`); item.status = 'failed'; return item }
  state.sounds.set(key, item)
  return item
}

/**
 * Loads one sound. Resolves true when it is ready, false when the file failed (never rejects). Calling it again retries a failed file.
 * @param {string} key
 * @param {{timeoutMs?:number}} [options]
 * @returns {Promise<boolean>}
 */
export function loadSound(key, { timeoutMs = 10000 } = {}) {
  const item = entry(key)
  if (!item) return Promise.resolve(false)
  if (item.status === 'loaded') return Promise.resolve(true)
  if (item.status === 'failed') return Promise.resolve(false)
  if (item.howl?.state?.() === 'loaded') { item.status = 'loaded'; return Promise.resolve(true) }
  return new Promise(resolve => {
    const timer = setTimeout(() => {
      if (item.status !== 'loading') return
      item.status = 'failed'
      try { item.howl?.unload() } catch { /* timed out */ }
      item.waiters.splice(0).forEach(done => done(false))
    }, timeoutMs)
    item.waiters.push(ok => { clearTimeout(timer); resolve(ok) })
  })
}
/** Preloads every discovered file and retries each failure once. @param {{timeoutMs?:number}} [options] @returns {Promise<string[]>} */
export async function loadAllSounds({ timeoutMs = 10000 } = {}) {
  let result = await Promise.all(SOUND_KEYS.map(async key => ({ key, ok: await loadSound(key, { timeoutMs }) })))
  let failed = result.filter(item => !item.ok).map(item => item.key)
  if (failed.length) {
    const retry = failed
    result = await Promise.all(retry.map(async key => ({ key, ok: await loadSound(key, { timeoutMs }) })))
    failed = result.filter(item => !item.ok).map(item => item.key)
  }
  return failed
}

// ---- Effects ----
function canPlaySfx() { return !state.muted && !state.paused && state.settings.sfx }
function startSound(name, def) {
  if (!canPlaySfx()) return
  const item = entry(def.sound)
  if (!item || item.status === 'failed') return
  try {
    const id = item.howl.play()
    item.howl.volume(Math.min(1, Math.max(0, def.volume * SOUNDS[def.sound].volume)), id)
    item.howl.rate(def.rate, id)
  } catch (error) { warn(`Could not play "${name}" (${error}).`) }
}

/**
 * Plays the sound attached to an event. Repeats inside the rate limit (coin.drop 500ms, everything else 60ms) are dropped.
 * @param {AudioEventName} name
 * @returns {boolean} true when the event was accepted
 */
export function playEvent(name) {
  const def = AUDIO_EVENTS[name]
  if (!def) {
    const message = `Unknown audio event "${name}".`
    if (import.meta.env?.DEV) throw new Error(message)
    if (!warnedUnknown.has(message)) { warnedUnknown.add(message); console.warn(`[CurioTell audio] ${message}`) }
    return false
  }
  if (!canPlaySfx()) return false
  const now = Date.now(), last = state.lastPlayed.get(name)
  if (last !== undefined && now - last < (RATE_LIMIT_MS[name] ?? DEFAULT_RATE_LIMIT_MS)) return false
  state.lastPlayed.set(name, now)
  if (def.delayMs > 0) {
    const timer = setTimeout(() => { state.timers.delete(timer); startSound(name, def) }, def.delayMs)
    state.timers.add(timer)
  } else startSound(name, def)
  return true
}

// ---- Music ----
// state.bgm is what the game asked for. syncBgm makes the speakers match it and the settings, mute, pause and unlock state.
function syncBgm() {
  const want = state.bgm
  if (!want) return
  const item = entry(want.key)
  if (!item || item.status === 'failed') return
  const shouldPlay = state.unlocked && state.settings.music && !state.paused
  try {
    const playing = want.id !== undefined && item.howl.playing(want.id)
    if (shouldPlay && !playing) {
      want.id = item.howl.play(want.id)
      item.howl.volume(SOUNDS[want.key].volume, want.id)
    } else if (!shouldPlay && playing) item.howl.pause(want.id)
  } catch (error) { warn(`Could not play "${want.key}" (${error}).`) }
}
/** Starts looping music (it waits for the first user gesture). Missing music files are a no-op. @param {string} [key] */
export function playBgm(key = 'music-main') {
  if (!SOUNDS[key]) { warn(`No music file for "${key}".`); return }
  if (state.bgm?.key === key) { syncBgm(); return }
  stopBgm()
  state.bgm = { key, id: undefined }
  syncBgm()
}
export function stopBgm() {
  const want = state.bgm
  state.bgm = null
  if (!want) return
  try { state.sounds.get(want.key)?.howl.stop() } catch { /* nothing to stop */ }
}

// ---- Settings, mute, pause ----
/** @param {boolean} on */
export function setMusicEnabled(on) { state.settings = { ...state.settings, music: Boolean(on) }; saveSettings(); publish(); syncBgm() }
/** @param {boolean} on */
export function setSfxEnabled(on) {
  state.settings = { ...state.settings, sfx: Boolean(on) }
  saveSettings(); publish()
  if (!on) { state.timers.forEach(clearTimeout); state.timers.clear(); stopAllSfx() }
}
function stopAllSfx() {
  for (const [key, item] of state.sounds) if (SOUNDS[key]?.kind === 'sfx') { try { item.howl.stop() } catch { /* nothing to stop */ } }
}
/** Host mute (not saved): silences everything without changing the player's settings. @param {boolean} muted */
export function setMuted(muted) { state.muted = Boolean(muted); try { Howler.mute(state.muted) } catch { /* no audio context */ } publish() }
/** True when the host muted the game or the player turned Sounds off. */
export function isMuted() { return state.muted || !state.settings.sfx }
/** Pauses the music and stops effects. Also runs when the tab is hidden. */
export function pauseAll() {
  state.paused = true
  state.timers.forEach(clearTimeout); state.timers.clear()
  stopAllSfx(); syncBgm()
}
export function resumeAll() { state.paused = false; syncBgm() }
/** Call on the first user gesture: browsers block audio before one. initAudio() already listens for it. */
export function unlockAudio() {
  if (state.unlocked) return
  state.unlocked = true
  try { if (Howler.ctx?.state === 'suspended') Howler.ctx.resume() } catch { /* the context resumes on the next gesture */ }
  syncBgm()
}

// ---- Setup ----
const GESTURES = ['pointerdown', 'keydown', 'touchstart']
/**
 * Starts the audio: loads the saved settings, unlocks on the first gesture, pauses when the tab is hidden.
 * @param {{ storageKey?: string }} [options] storageKey: set once per game (default "curiotell.audio.v1").
 * @returns {() => void} cleanup
 */
export function initAudio({ storageKey } = {}) {
  if (storageKey) state.storageKey = storageKey
  state.settings = loadSettings()
  publish()
  state.initCount++
  const gesture = () => { unlockAudio(); GESTURES.forEach(type => document.removeEventListener(type, gesture, true)) }
  const visibility = () => (document.hidden ? pauseAll() : resumeAll())
  if (typeof document !== 'undefined') {
    GESTURES.forEach(type => document.addEventListener(type, gesture, true))
    document.addEventListener('visibilitychange', visibility)
  }
  return () => {
    if (typeof document !== 'undefined') {
      GESTURES.forEach(type => document.removeEventListener(type, gesture, true))
      document.removeEventListener('visibilitychange', visibility)
    }
    state.timers.forEach(clearTimeout); state.timers.clear()
    state.initCount--
    if (state.initCount <= 0) { stopBgm(); stopAllSfx() } // the browser stays unlocked once the player has tapped
  }
}

/** Test helper: forget everything. */
export function resetAudioForTests() {
  state.timers.forEach(clearTimeout); state.timers.clear()
  state.sounds.clear(); state.lastPlayed.clear(); state.bgm = null
  Object.assign(state, { storageKey: DEFAULT_STORAGE_KEY, settings: { music: true, sfx: true }, muted: false, paused: false, unlocked: false, initCount: 0 })
  state.snapshot = { music: true, sfx: true }
  warned.clear()
  warnedUnknown.clear()
}
