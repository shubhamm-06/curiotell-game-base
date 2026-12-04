import React from 'react'
const pictures = import.meta.glob('../pictures/*.png', { eager: true, query: '?url', import: 'default' })
const byName = Object.fromEntries(Object.entries(pictures).map(([path, url]) => [path.split('/').at(-1).replace('.png', ''), url]))
export function getPicture(name) { const key = String(name || '').toLowerCase().replaceAll(' ', '_'); if (byName[key]) return byName[key]; console.warn(`[CurioTell] Unknown picture: ${name}`); return null }
const pictureLoads = new Map()
function loadPictureOnce(src, timeoutMs) {
  return new Promise(resolve => {
    const image = new Image()
    let settled = false
    const finish = ok => { if (settled) return; settled = true; clearTimeout(timer); resolve(ok) }
    const timer = setTimeout(() => finish(false), timeoutMs)
    image.onload = () => finish(true)
    image.onerror = () => finish(false)
    image.src = src
    if (typeof image.decode === 'function') image.decode().then(() => finish(true), () => {})
  })
}
/** Loads a picture with one retry. Concurrent callers share the same request. @param {string} name @param {{timeoutMs?:number}} [options] @returns {Promise<boolean>} */
export function loadPicture(name, { timeoutMs = 7000 } = {}) {
  const key = String(name || '').toLowerCase().replaceAll(' ', '_')
  const src = byName[key]
  if (!src) { getPicture(name); return Promise.resolve(false) }
  if (pictureLoads.has(key)) return pictureLoads.get(key)
  const promise = (async () => {
    for (let attempt = 0; attempt < 2; attempt++) if (await loadPictureOnce(src, timeoutMs)) return true
    pictureLoads.delete(key)
    return false
  })()
  pictureLoads.set(key, promise)
  return promise
}
export function Picture({ name, alt = '', className = '' }) { const src = getPicture(name); return src ? React.createElement('img',{src,alt,className}) : React.createElement('span',{ 'aria-label':`Missing picture ${name}`,className:`picture-missing inline-flex min-w-0 max-w-full items-center justify-center overflow-hidden break-all text-center text-sm leading-tight ${className}` },name) }
