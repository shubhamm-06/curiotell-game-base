// Audio module. Games import from here and call playEvent(name) only, never a file name. See "Sounds" in README.md.
export { AUDIO_EVENTS, DEFAULT_STORAGE_KEY } from './events.js'
export { SOUND_KEYS, SOUNDS } from './sounds.js'
export { initAudio, unlockAudio, playEvent, playBgm, stopBgm, pauseAll, resumeAll, setMuted, isMuted, loadSound, loadAllSounds } from './engine.js'
export { useAudio } from './useAudio.js'
