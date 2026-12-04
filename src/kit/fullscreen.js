import { createElement, useEffect, useState } from 'react'

/** @returns {Promise<'entered'|'refused'|'unsupported'>} */
export async function requestFullscreen() {
  const element = globalThis.document?.documentElement
  /** @type {HTMLElement & {webkitRequestFullscreen?: () => Promise<void>}} */
  const legacyElement = element
  const request = element?.requestFullscreen || legacyElement?.webkitRequestFullscreen
  if (!request) return 'unsupported'
  try { await request.call(element); return 'entered' } catch { return 'refused' }
}

/** @returns {Promise<'exited'|'refused'|'unsupported'>} */
export async function exitFullscreen() {
  const doc = globalThis.document
  /** @type {Document & {webkitExitFullscreen?: () => Promise<void>}} */
  const legacyDocument = doc
  const exit = doc?.exitFullscreen || legacyDocument?.webkitExitFullscreen
  if (!exit) return 'unsupported'
  try { await exit.call(doc); return 'exited' } catch { return 'refused' }
}

/** @param {boolean} pointerCoarse @param {number} width @param {number} height */
export function shouldRotatePhone(pointerCoarse, width, height) { return Boolean(pointerCoarse && width > height && Math.min(width, height) < 500) }

export function useRotate() {
  const [rotate, setRotate] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const query = window.matchMedia('(pointer: coarse)')
    const update = () => setRotate(shouldRotatePhone(query.matches, window.innerWidth, window.innerHeight))
    update()
    window.addEventListener('resize', update)
    query.addEventListener?.('change', update)
    return () => { window.removeEventListener('resize', update); query.removeEventListener?.('change', update) }
  }, [])
  return rotate
}

export function RotateOverlay() {
  if (!useRotate()) return null
  return createElement('div', { role: 'alert', className: 'fixed inset-0 z-[100] grid place-items-center bg-page p-8 text-center text-ink' },
    createElement('p', { className: 'm-0 max-w-sm font-display text-2xl font-extrabold' }, 'Turn your phone upright to play.'))
}
