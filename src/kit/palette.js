// Applies a palette. The registry is src/kit/palettes.js. This file only turns anchors into CSS variables and sets the root attribute.
// Anchors become the plain tokens (--page, --surface, --line, --ink, --muted, --gold, --gold-ledge) and the --a-* anchor variables.
// tokens.css derives everything else from them. No attribute, or an unknown id, means the default palette (slate).
import { DEFAULT_PALETTE, PALETTES } from './palettes.js'

export const PALETTE_IDS = PALETTES.map(p => p.id)
const warned = new Set()

/** Returns a registered id, or null for "no palette" (the default look). An unknown id logs one console warning. */
export function resolvePalette(id) {
  if (id === undefined || id === null || id === '' || id === DEFAULT_PALETTE) return id === DEFAULT_PALETTE ? DEFAULT_PALETTE : null
  if (PALETTE_IDS.includes(id)) return id
  if (!warned.has(id)) { warned.add(id); console.warn(`[CurioTell] Unknown palette "${id}". Using "${DEFAULT_PALETTE}". Valid palettes: ${PALETTE_IDS.join(', ')}.`) }
  return null
}

const block = (set, withInkOnGold) => `--page:${set.page};--surface:${set.surface};--line:${set.line};--ink:${set.ink};--muted:${set.muted};--gold:${set.gold};--gold-ledge:${set.goldLedge};--a-t1:${set.tier1};--a-t2:${set.tier2};--a-t3:${set.tier3};--a-ok:${set.correct};--a-no:${set.notCorrect}${withInkOnGold ? `;--a-ink-on-gold:${set.ink}` : ''}`

/** The anchor CSS for every palette that is not built in. The doubled attribute raises specificity so load order never matters. */
export function paletteCss() {
  return PALETTES.filter(p => !p.builtin).map(p => `[data-palette="${p.id}"][data-palette]{${block(p.light, true)}}\n[data-palette="${p.id}"][data-palette][data-theme="dark"]{${block(p.dark, false)}}`).join('\n')
}

let installed = false
export function installPalettes() {
  if (installed || typeof document === 'undefined') return
  installed = true
  const style = document.createElement('style')
  style.id = 'palette-anchors'
  style.textContent = paletteCss()
  document.head.append(style)
}
installPalettes()

/** Sets or clears data-palette on the root element. Returns the id in use ('slate' when none). */
export function applyPalette(id, root = document.documentElement) {
  installPalettes()
  const resolved = resolvePalette(id)
  if (resolved) root.dataset.palette = resolved
  else delete root.dataset.palette
  return resolved ?? DEFAULT_PALETTE
}
