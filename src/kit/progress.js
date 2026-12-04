let storageKey = 'curiotell.default.save.v1'
const DEFAULT_PROGRESS = Object.freeze({ stepIndex: 0, stars: 0 })

/** @param {string} key */
export function setProgressStorageKey(key) { storageKey = String(key || 'curiotell.default.save.v1') }

function safeStorage() { try { return globalThis.localStorage } catch { return null } }
function validProgress(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value) && Number.isInteger(value.stepIndex) && value.stepIndex >= 0 && Number.isFinite(value.stars) && value.stars >= 0)
}
export function loadProgress() {
  try {
    const value = JSON.parse(safeStorage()?.getItem(storageKey) ?? 'null')
    return validProgress(value) ? { stepIndex: value.stepIndex, stars: value.stars } : { ...DEFAULT_PROGRESS }
  } catch { return { ...DEFAULT_PROGRESS } }
}
/** @param {{stepIndex:number,stars:number}} data @returns {boolean} */
export function saveProgress(data) {
  if (!validProgress(data)) return false
  try { safeStorage()?.setItem(storageKey, JSON.stringify({ stepIndex: data.stepIndex, stars: data.stars })); return true } catch { return false }
}
export { DEFAULT_PROGRESS }
