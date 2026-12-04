let armedUntil = 0
const installedDocuments = new WeakSet()
/** @type {typeof globalThis & {__CURIOTELL_TEST__?:boolean}} */
const runtimeFlags = globalThis

function guard(event) {
  if (Date.now() >= armedUntil) return
  event.preventDefault()
  event.stopPropagation()
  event.stopImmediatePropagation?.()
}

export function armTapGuard() {
  if (typeof document === 'undefined') return
  if (!installedDocuments.has(document)) {
    document.addEventListener('click', guard, true)
    installedDocuments.add(document)
  }
  const testMode = import.meta.env?.MODE === 'test' || runtimeFlags.__CURIOTELL_TEST__ === true
  armedUntil = Date.now() + (testMode ? 0 : 400)
}
