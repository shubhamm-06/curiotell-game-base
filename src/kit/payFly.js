// The Pay travel: the ₹10 note goes to the stall, the change coin comes back to the wallet and the item goes into the bag. Browser only.
// The result cards are already drawn in their final state. Each part is animated *from* where it started to where it is, so when
// the animation ends, or is skipped, everything is already in its place. The note is a copy of the note in the sum, flying on top of the screen.
import { payTravel } from './motion.js'

const rectOf = element => element.getBoundingClientRect()
const center = rect => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })

/** Run just before Pay is tapped: remembers where the note and the item are, because the next screen removes them. @param {HTMLElement} root @param {number} choice */
export function captureLaunch(root, choice) {
  const note = root.querySelector('[data-sum] [data-money="note"]')
  const item = root.querySelector(`[data-answer-index="${choice}"] img`)
  if (!note || !item) return null
  return { noteRect: rectOf(note), clone: note.cloneNode(true), itemRect: rectOf(item) }
}

function from(target, source, { duration, delay, opacity = false }) {
  if (!target || typeof target.animate !== 'function') return null
  const to = rectOf(target), a = center(source), b = center(to)
  const start = { transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${to.width ? source.width / to.width : 1})`, ...(opacity ? { opacity: 0 } : {}) }
  const end = { transform: 'translate(0, 0) scale(1)', ...(opacity ? { opacity: 1 } : {}) }
  return target.animate([start, end], { duration, delay, easing: payTravel.easing, fill: 'backwards' })
}

/**
 * Starts the travel inside `root` (the pay screen). Returns what the caller needs to cancel it.
 * @param {HTMLElement} root @param {ReturnType<typeof captureLaunch>} launch
 */
export function flyPay(root, launch) {
  const animations = []
  if (!launch) return { animations, clone: null }
  const stall = root.querySelector('[data-fly="stall"]'), change = root.querySelector('[data-fly="change"]'), item = root.querySelector('[data-fly="item"]')
  const { clone, noteRect } = launch
  if (stall) {
    // The note flies to the stall and gives way to the coin the stall keeps.
    const a = center(noteRect), b = center(rectOf(stall)), scale = rectOf(stall).width / noteRect.width
    Object.assign(clone.style, { position: 'fixed', left: `${noteRect.left}px`, top: `${noteRect.top}px`, width: `${noteRect.width}px`, height: `${noteRect.height}px`, margin: '0', zIndex: '60', pointerEvents: 'none' })
    clone.removeAttribute('data-fly'); clone.setAttribute('aria-hidden', 'true'); clone.classList.add('fly-clone')
    document.body.append(clone)
    const fly = clone.animate([{ transform: 'translate(0, 0) scale(1)', opacity: 1 }, { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(${scale})`, opacity: 1, offset: 0.85 }, { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(${scale})`, opacity: 0 }], { duration: payTravel.noteMs, easing: payTravel.easing, fill: 'forwards' })
    fly.finished.then(() => clone.remove(), () => {})
    animations.push(fly)
    animations.push(stall.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: payTravel.noteMs, fill: 'backwards' }))
    // The change coin comes back from the stall to the wallet.
    const back = from(change, rectOf(stall), { duration: payTravel.changeMs, delay: payTravel.changeDelayMs, opacity: true })
    if (back) animations.push(back)
  }
  const bag = from(item, launch.itemRect, { duration: payTravel.itemMs, delay: payTravel.itemDelayMs })
  if (bag) animations.push(bag)
  return { animations, clone }
}
