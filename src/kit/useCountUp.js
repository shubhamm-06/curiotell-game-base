import { useEffect, useRef, useState } from 'react'
/** @type {typeof globalThis & {__CURIOTELL_TEST__?:boolean}} */
const runtimeFlags = globalThis

/** @param {number} target @param {number} [ms] @param {unknown} [snapKey] */
export function useCountUp(target, ms = 450, snapKey) {
  const [value, setValue] = useState(0)
  const previous = useRef({ snapKey, value: 0 })
  useEffect(() => {
    const testMode = import.meta.env?.MODE === 'test' || runtimeFlags.__CURIOTELL_TEST__ === true
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const from = previous.current.snapKey !== snapKey ? 0 : previous.current.value
    previous.current.snapKey = snapKey
    if (testMode || reduced || ms <= 0) { previous.current.value = target; return undefined }
    let frame = 0
    let started = 0
    const step = now => {
      if (!started) started = now
      const progress = Math.min(1, (now - started) / ms)
      const eased = 1 - (1 - progress) ** 3
      const next = from + (target - from) * eased
      setValue(next)
      previous.current.value = next
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, ms, snapKey])
  const testMode = import.meta.env?.MODE === 'test' || runtimeFlags.__CURIOTELL_TEST__ === true
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  return Math.round(testMode || reduced || ms <= 0 ? target : value)
}
