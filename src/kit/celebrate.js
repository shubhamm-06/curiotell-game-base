import { confettiSettings } from './motion.js'

let burst
let canvas

async function getBurst() {
  if (!burst) {
    const module = await import('canvas-confetti')
    canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: String(confettiSettings.zIndex) })
    document.body.appendChild(canvas)
    burst = module.default.create(canvas, { resize: true, useWorker: true })
  }
  return burst
}

function tokenColors() {
  const style = getComputedStyle(document.documentElement)
  return ['--gold', '--ok-fill'].map(token => style.getPropertyValue(token).trim()).filter(Boolean)
}

export async function celebrateQuestion(badge) {
  const rect = badge?.getBoundingClientRect()
  if (!rect) return
  const fire = await getBurst()
  await fire({ particleCount: confettiSettings.questionCount, shapes: ['star', 'circle'], spread: confettiSettings.spread, startVelocity: confettiSettings.velocity, scalar: confettiSettings.scalar, colors: tokenColors(), origin: { x: (rect.left + rect.width / 2) / innerWidth, y: (rect.top + rect.height / 2) / innerHeight }, disableForReducedMotion: true })
}

export async function celebrateEnd(stars) {
  const fire = await getBurst()
  const count = confettiSettings.endCounts[Math.min(Math.max(stars, 0), confettiSettings.endCounts.length - 1)]
  const colors = tokenColors()
  await Promise.all(confettiSettings.origins.map(x => fire({ particleCount: count / confettiSettings.origins.length, spread: confettiSettings.spread, startVelocity: confettiSettings.velocity, scalar: confettiSettings.scalar, colors, origin: { x, y: 1 }, ticks: confettiSettings.ticks, disableForReducedMotion: true })) )
}

export function clearCelebration() {
  if (burst) burst.reset()
}
