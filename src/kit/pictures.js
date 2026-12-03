import React from 'react'
const pictures = import.meta.glob('../pictures/*.png', { eager: true, query: '?url', import: 'default' })
const byName = Object.fromEntries(Object.entries(pictures).map(([path, url]) => [path.split('/').at(-1).replace('.png', ''), url]))
export function getPicture(name) { const key = String(name || '').toLowerCase().replaceAll(' ', '_'); if (byName[key]) return byName[key]; console.warn(`[CurioTell] Unknown picture: ${name}`); return null }
export function Picture({ name, alt = '', className = '' }) { const src = getPicture(name); return src ? React.createElement('img',{src,alt,className}) : React.createElement('span',{ 'aria-label':`Missing picture ${name}`,className:`picture-missing inline-flex min-w-0 max-w-full items-center justify-center overflow-hidden break-all text-center text-sm leading-tight ${className}` },name) }
