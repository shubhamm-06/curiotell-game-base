// The one place a sound file is tied to an event. Games call playEvent(name) and never name a file.
// To attach a new sound: drop sfx-<name>.mp3 (or .wav) into src/assets/audio, then add one line here.
// sound: sound key (file name without "sfx-" and without the extension). volume: 0 to 1, multiplied by the sound's own default.
// rate: playback speed (1 is normal). delayMs: wait before the sound starts.

/**
 * @typedef {{ sound: string, volume: number, rate: number, delayMs: number }} AudioEventDef
 */

export const AUDIO_EVENTS = Object.freeze({
  'ui.tap': { sound: 'tap', volume: 0.7, rate: 1, delayMs: 0 },
  'ui.confirm': { sound: 'handover', volume: 0.8, rate: 1, delayMs: 0 },
  'ui.select': { sound: 'tile-place', volume: 0.7, rate: 1, delayMs: 0 },
  'ui.hint': { sound: 'hint', volume: 0.8, rate: 1, delayMs: 0 },
  // A panel, sheet or menu opens.
  'ui.open': { sound: 'stall-open', volume: 0.8, rate: 1, delayMs: 0 },
  'plan.add': { sound: 'tile-place', volume: 0.8, rate: 1, delayMs: 0 },
  'plan.remove': { sound: 'tile-place', volume: 0.7, rate: 0.8, delayMs: 0 },
  'stamp.slam': { sound: 'tile-place', volume: 0.9, rate: 0.6, delayMs: 0 },
  'feedback.right': { sound: 'word-complete', volume: 0.8, rate: 1, delayMs: 180 },
  'feedback.wrong': { sound: 'word-incorrect', volume: 0.6, rate: 1, delayMs: 180 },
  'feedback.notFit': { sound: 'wrong-answer', volume: 0.7, rate: 1, delayMs: 180 },
  'coin.drop': { sound: 'jar-fill', volume: 0.7, rate: 1, delayMs: 0 },
  'finish.celebrate': { sound: 'all-learned', volume: 0.9, rate: 1, delayMs: 0 },
  'finish.closed': { sound: 'round-closed', volume: 0.8, rate: 1, delayMs: 0 }
})

/** The event names. Use this type in JSDoc (`@param {AudioEventName} name`) so an editor flags a typo. @typedef {keyof typeof AUDIO_EVENTS} AudioEventName */

/** Minimum gap between two plays of the same event. Repeats inside the gap are dropped. */
export const DEFAULT_RATE_LIMIT_MS = 60
export const RATE_LIMIT_MS = Object.freeze({ 'coin.drop': 500 })

/** Default storage key. A game sets its own once, in initAudio({ storageKey }). */
export const DEFAULT_STORAGE_KEY = 'curiotell.audio.v1'
