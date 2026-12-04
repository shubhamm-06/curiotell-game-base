// Sound discovery. Every .mp3 or .wav under src/assets/audio is registered from its file name, so a new file needs no code change.
// File name rule: sfx-<name> for effects, music-<name> for music. Key: the file name without the extension and without "sfx-"
// (sfx-tap is "tap", music-main stays "music-main").
const found = import.meta.glob('../../assets/audio/**/*.{mp3,wav}', { query: '?url', import: 'default', eager: true })

export const DEFAULT_VOLUME = Object.freeze({ music: 0.3, sfx: 1 })

/** @param {string} path A file path or URL. @returns {string} */
export function soundKeyFromPath(path) {
  const file = String(path).split(/[/\\]/).pop().replace(/[.][^.]+$/, '')
  return file.startsWith('sfx-') ? file.slice('sfx-'.length) : file
}
/** @param {string} key @returns {'music'|'sfx'} */
export function soundKind(key) { return String(key).startsWith('music-') ? 'music' : 'sfx' }

/** @type {Record<string, { key: string, kind: 'music'|'sfx', url: string, volume: number }>} */
export const SOUNDS = Object.fromEntries(Object.entries(found).map(([path, url]) => {
  const key = soundKeyFromPath(path), kind = soundKind(key)
  return [key, { key, kind, url: String(url), volume: DEFAULT_VOLUME[kind] }]
}))

/** Every discovered sound key, for a loading screen. */
export const SOUND_KEYS = Object.freeze(Object.keys(SOUNDS))
