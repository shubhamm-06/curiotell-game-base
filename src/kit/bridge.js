import { setMuted } from './audio/engine.js'

let gameId = ''

/** @param {string} id */
export function setHostGameId(id) { gameId = String(id || '') }

function allowedOrigins() {
  return String(import.meta.env?.VITE_ALLOWED_PARENT_ORIGINS || '').split(',').map(value => value.trim()).filter(value => {
    if (!value || value === '*') return false
    try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && url.origin === value } catch { return false }
  })
}

/** @param {'ready'|'progress'|'complete'} type @param {Record<string, unknown>} [payload] */
export function host(type, payload = {}) {
  try {
    if (typeof window === 'undefined' || window.parent === window) return
    const message = { source: 'curiotell-game', game: gameId, type, payload }
    for (const origin of allowedOrigins()) {
      try { window.parent.postMessage(message, origin) } catch { /* host integration is optional */ }
    }
  } catch { /* host integration is optional */ }
}

/** @returns {() => void} */
export function listenToHost() {
  if (typeof window === 'undefined') return () => {}
  const origins = allowedOrigins()
  if (!origins.length) return () => {}
  const listener = event => {
    try {
      if (event.source !== window.parent || !origins.includes(event.origin)) return
      const message = event.data
      if (message?.source === 'curiotell-host' && message.type === 'init' && typeof message.muted === 'boolean') setMuted(message.muted)
    } catch { /* ignore malformed or inaccessible host messages */ }
  }
  window.addEventListener('message', listener)
  return () => window.removeEventListener('message', listener)
}
