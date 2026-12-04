import { createContext, useContext, useMemo } from 'react'
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react'
import { presets, instantTransition } from './motion.js'

const MotionMode = createContext('full')

export function MotionProvider({ children }) {
  const mode = useMemo(() => {
    if (!import.meta.env.DEV) return 'system'
    const value = new URLSearchParams(window.location.search).get('motion')
    return ['full', 'reduced', 'off'].includes(value) ? value : 'system'
  }, [])
  const reducedMotion = mode === 'full' ? 'never' : mode === 'reduced' || mode === 'off' ? 'always' : 'user'
  return <MotionMode.Provider value={mode}><LazyMotion features={domAnimation} strict><MotionConfig reducedMotion={reducedMotion}>{children}</MotionConfig></LazyMotion></MotionMode.Provider>
}

export function useMotionMode() { return useContext(MotionMode) }

function instantize(value) {
  if (typeof value === 'function') return () => instantTransition
  if (Array.isArray(value)) return value.at(-1)
  if (!value || typeof value !== 'object') return value
  const next = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, instantize(item)]))
  if ('transition' in next) next.transition = instantTransition
  return next
}

export function useMotionPreset(id, part) {
  const mode = useMotionMode()
  const preset = presets[id]?.[part]
  return mode === 'off' ? instantize(preset) : preset
}

/** True when motion should be skipped: the dev override says so, or the player asked their system for reduced motion. */
export function useCalm() {
  const mode = useMotionMode()
  return mode === 'off' || mode === 'reduced' || (mode === 'system' && typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true)
}
