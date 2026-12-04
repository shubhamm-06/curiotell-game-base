import { useSyncExternalStore } from 'react'
import { getAudioSnapshot, setMusicEnabled, setSfxEnabled, subscribeAudio } from './engine.js'

/** Music and sound settings for a settings screen: { music, sfx, setMusicEnabled, setSfxEnabled }. Saved in localStorage. */
export function useAudio() {
  const { music, sfx } = useSyncExternalStore(subscribeAudio, getAudioSnapshot, getAudioSnapshot)
  return { music, sfx, setMusicEnabled, setSfxEnabled }
}
