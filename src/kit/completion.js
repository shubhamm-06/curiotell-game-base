// The only thing the game remembers between visits: that it was completed once. There is no mid-game resume.
// Step, stars and the chosen item are never stored. Anything an older version saved is ignored.
let storageKey = null

/** Sets the localStorage key. The shell calls this with meta.storage.done. @param {string} key */
export function setCompletionKey(key) { storageKey = key }

/** True once the game has been finished on this device. */
export function isCompleted() {
  try { return storageKey !== null && globalThis.localStorage?.getItem(storageKey) === '1' } catch { return false }
}

/** Records that the game was finished. Safe when storage is blocked. */
export function markCompleted() {
  try { if (storageKey !== null) globalThis.localStorage?.setItem(storageKey, '1') } catch { /* storage is blocked, the game still works */ }
}
