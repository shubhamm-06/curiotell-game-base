// The fit rule for a question screen. One function, used by the density hook (src/kit/density.js) and by scripts/check-layout.mjs.
// It must stay self-contained (no imports, no outer variables), because the check sends its source text into the browser.
//
// Blocks: type chip, dialogue, note card, every answer tile, hint cloud (when visible), Continue button.
// A screen fits when:
//  1. no two blocks overlap on both axes (side by side tiles in a grid are fine),
//  2. the vertical stack keeps 8px of clear space: dialogue to card, card (or dialogue) to the first tile row, tile row to tile row,
//     last tile row to the hint cloud (or to the Continue button when there is no cloud),
//  3. every block lies inside the viewport,
//  4. no container that clips (overflow hidden or clip) holds content it cuts off.
// Transforms from entrance animations are switched off while measuring (main[data-measuring] in kit.css, and inline on the ancestors), so the rule sees the settled layout.
// Returns a list of violations: { kind: 'overlap' | 'space' | 'outside' | 'clip', a, b, px, text }.
export function measureFit(root) {
  const EPS = 0.05
  const MIN_SPACE = 8
  const had = root.hasAttribute('data-measuring')
  if (!had) root.setAttribute('data-measuring', '')
  // Entrance animations move the screen too (the page transition sits above the root), so transforms are removed on the ancestors for the measurement and restored after.
  const moved = []
  for (let element = root.parentElement; element && element !== document.documentElement; element = element.parentElement) {
    const saved = {}
    for (const property of ['transform', 'translate', 'rotate', 'scale']) { saved[property] = [element.style.getPropertyValue(property), element.style.getPropertyPriority(property)]; element.style.setProperty(property, 'none', 'important') }
    moved.push([element, saved])
  }
  try {
    const visible = element => { if (!element) return null; const r = element.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r : null }
    const blocks = []
    const add = (name, element) => { const r = visible(element); if (r) blocks.push({ name, r, element }) }
    add('type chip', root.querySelector('.type-chip'))
    add('dialogue', root.querySelector('.dialogue'))
    add('note card', root.querySelector('.note-card'))
    root.querySelectorAll('.answer-tile').forEach((tile, i) => add(`answer tile ${i + 1}`, tile))
    const cloudElement = root.querySelector('.hint-cloud')
    add(cloudElement && cloudElement.hasAttribute('data-ghost') ? 'hint cloud (reserved)' : 'hint cloud', cloudElement)
    add('Continue button', root.querySelector('footer button'))
    const violations = []
    const push = (kind, a, b, px, text) => violations.push({ kind, a, b, px: Math.round(px * 10) / 10, text })
    const vw = window.innerWidth, vh = window.innerHeight
    for (let i = 0; i < blocks.length; i++) {
      const a = blocks[i]
      if (a.r.left < -0.5 || a.r.right > vw + 0.5 || a.r.top < -0.5 || a.r.bottom > vh + 0.5) {
        const px = Math.max(-a.r.left, a.r.right - vw, -a.r.top, a.r.bottom - vh)
        push('outside', a.name, '', px, `${a.name} is outside the viewport by ${Math.round(px * 10) / 10}px`)
      }
      for (let j = i + 1; j < blocks.length; j++) {
        const b = blocks[j]
        const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
        const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
        if (ox > EPS && oy > EPS) push('overlap', a.name, b.name, oy, `${a.name} overlaps ${b.name} by ${Math.round(oy * 10) / 10}px`)
      }
    }
    // Vertical stack, in reading order. Tiles are grouped into rows, so a 2 by 2 grid is two rows.
    const named = name => blocks.find(b => b.name === name)
    const tiles = blocks.filter(b => b.name.startsWith('answer tile'))
    const rows = []
    for (const tile of tiles) { const row = rows.find(r => Math.abs(r.top - tile.r.top) < 2); if (row) { row.bottom = Math.max(row.bottom, tile.r.bottom); row.tiles.push(tile.name) } else rows.push({ top: tile.r.top, bottom: tile.r.bottom, tiles: [tile.name] }) }
    rows.sort((x, y) => x.top - y.top)
    const stack = []
    const dialogue = named('dialogue'), note = named('note card'), cloud = named('hint cloud') || named('hint cloud (reserved)'), button = named('Continue button')
    if (dialogue) stack.push({ name: 'dialogue', top: dialogue.r.top, bottom: dialogue.r.bottom })
    if (note) stack.push({ name: 'note card', top: note.r.top, bottom: note.r.bottom })
    rows.forEach((row, i) => stack.push({ name: rows.length === 1 && row.tiles.length === 1 ? 'answer tile 1' : `answer row ${i + 1} (${row.tiles.map(t => t.replace('answer tile ', 'tile ')).join(' and ')})`, top: row.top, bottom: row.bottom }))
    if (cloud) stack.push({ name: cloud.name, top: cloud.r.top, bottom: cloud.r.bottom })
    if (button) stack.push({ name: 'Continue button', top: button.r.top, bottom: button.r.bottom })
    for (let i = 0; i + 1 < stack.length; i++) {
      if (stack[i].name.startsWith('hint cloud')) continue // the cloud to Continue pair only has to be free of overlap, which the pair test above covers
      const gap = stack[i + 1].top - stack[i].bottom
      // A negative gap is already reported as an overlap (or, for a stack that is out of order, is not a clear space problem of its own).
      if (gap >= 0 && gap < MIN_SPACE - EPS) push('space', stack[i].name, stack[i + 1].name, gap, `only ${Math.round(gap * 10) / 10}px of clear space between ${stack[i].name} and ${stack[i + 1].name} (minimum ${MIN_SPACE}px)`)
    }
    // Containers that clip must not hold content they cut off. The visually hidden text and the dashed missing picture box are ignored.
    const containers = [document.documentElement, document.body, ...root.querySelectorAll('*'), root]
    const seen = new Set()
    for (const element of containers) {
      if (seen.has(element)) continue
      seen.add(element)
      if (element.closest('.sr-only') || element.closest('.picture-missing') || element.closest('svg')) continue
      const style = getComputedStyle(element)
      const clips = value => value === 'hidden' || value === 'clip'
      if (!clips(style.overflowX) && !clips(style.overflowY)) continue
      const tall = element.scrollHeight - element.clientHeight, wide = element.scrollWidth - element.clientWidth
      if (clips(style.overflowY) && tall > 1) push('clip', element.tagName.toLowerCase() + (element.className && typeof element.className === 'string' ? '.' + element.className.split(' ')[0] : ''), '', tall, `${element.tagName.toLowerCase()}${element.className && typeof element.className === 'string' && element.className.split(' ')[0] ? '.' + element.className.split(' ')[0] : ''} clips content: scrollHeight ${element.scrollHeight} is more than clientHeight ${element.clientHeight}`)
      else if (clips(style.overflowX) && wide > 1) push('clip', element.tagName.toLowerCase(), '', wide, `${element.tagName.toLowerCase()}${element.className && typeof element.className === 'string' && element.className.split(' ')[0] ? '.' + element.className.split(' ')[0] : ''} clips content: scrollWidth ${element.scrollWidth} is more than clientWidth ${element.clientWidth}`)
    }
    return violations
  } finally {
    for (const [element, saved] of moved) for (const property of Object.keys(saved)) { if (saved[property][0]) element.style.setProperty(property, saved[property][0], saved[property][1]); else element.style.removeProperty(property) }
    if (!had) root.removeAttribute('data-measuring')
  }
}
