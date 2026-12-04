let currentGameId = ''
let opened = false

/** @param {string} id */
export function setTrackGameId(id) { currentGameId = String(id || '') }

function analyticsFunction(win) {
  if (typeof win?.gtag === 'function') return win.gtag
  try {
    if (win?.parent && win.parent !== win && win.location.origin === win.parent.location.origin && typeof win.parent.gtag === 'function') return win.parent.gtag
  } catch { /* cross-origin parent */ }
  return null
}

/** @param {string} event @param {Record<string, unknown>} [params] @param {{id?:string,meta?:{id?:string}}} [game] */
export function track(event, params = {}, game = {}) {
  try {
    if (event === 'game_opened') { if (opened) return; opened = true }
    const gameId = game?.meta?.id || game?.id || currentGameId
    const win = globalThis.window
    const gtag = analyticsFunction(win)
    if (gtag) gtag('event', event, { ...params, game_id: gameId })
    if (import.meta.env?.DEV) win?.console?.debug?.(`[CurioTell] ${event}`, { ...params, gameId })
  } catch { /* analytics must never break play */ }
}
