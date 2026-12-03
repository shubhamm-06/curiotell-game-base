export const durationsMs = { micro: 120, exit: 180, short: 200, bubble: 220, base: 280, tile: 240, pop: 300, wiggle: 360, highlight: 350, stagger: 60, progress: 350, star: 180, trophy: 600, long: 400, celebrate: 1200 }
export const seconds = Object.fromEntries(Object.entries(durationsMs).map(([key, value]) => [key, value / 1000]))
export const easing = [0.22, 1, 0.36, 1]
export const springs = {
  snappy: { type: 'spring', stiffness: 500, damping: 30 },
  bouncy: { type: 'spring', stiffness: 400, damping: 14 },
  soft: { type: 'spring', stiffness: 200, damping: 22 }
}
const timed = (duration, extras = {}) => ({ duration: seconds[duration], ease: easing, ...extras })
const spring = (name, duration) => ({ ...springs[name], ...(duration ? { duration: seconds[duration] } : {}) })

export const presets = {
  A1: {
    question: {
      initial: { opacity: 0, x: 16, transition: { duration: 0 } },
      animate: { opacity: 1, x: 0, transition: spring('soft', 'base') },
      exit: { opacity: 0, x: -16, transition: timed('exit') }
    }
  },
  A2: {
    bubble: { initial: { opacity: 0, scale: 0.92 }, animate: { opacity: 1, x: 0, y: 0, scale: [0.92, 1.04, 1] }, transition: spring('bouncy', 'bubble') },
    character: { initial: { y: 0 }, animate: { y: [0, -4, 0] }, transition: timed('short') }
  },
  A3: { idle: { animate: { scaleY: [1, 1.02, 1] }, transition: { duration: 3, ease: 'easeInOut', repeat: Infinity } } },
  A4: {
    character: {
      idle: { y: 0, scaleY: 1, scaleX: 1 },
      right: { y: [0, -12, 0], scaleY: [1, 1.08, 0.96, 1], scaleX: [1, 0.96, 1.04, 1], transition: timed('long') },
      wrong: { rotate: [0, 6, -6, 6, -6, 0], transition: timed('long') }
    }
  },
  A5: { tile: { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: custom => timed('tile', { delay: custom * seconds.stagger }) } },
  A6: {
    tile: { animate: { x: 0, y: 0, scale: [1, 1.06, 1] }, transition: spring('bouncy', 'pop') },
    badge: { initial: { scale: 0, opacity: 0 }, animate: { scale: [0, 1.18, 1], opacity: 1 }, exit: { opacity: 0 }, transition: spring('bouncy', 'pop') },
    star: { initial: { scale: 0, opacity: 0 }, animate: { scale: [0, 1, 1], opacity: 1 }, transition: timed('base') }
  },
  A7: {
    tile: { animate: { x: [0, -4, 4, -3, 3, 0], y: 0 }, transition: timed('wiggle') },
    badge: { initial: { scale: 0, opacity: 0 }, animate: { scale: [0, 1.18, 1], opacity: 1 }, exit: { opacity: 0 }, transition: spring('bouncy') },
    highlight: { animate: { scale: [1, 1.03, 1] }, transition: timed('short', { delay: seconds.highlight }) }
  },
  A8: { tile: { animate: { opacity: 0.45, x: 0, y: 0 }, transition: timed('short') } },
  A9: {
    cloud: { initial: { opacity: 0, y: 8, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0 }, transition: timed('tile') },
    icon: { initial: { scale: 0.6 }, animate: { scale: [0.6, 1.12, 1] }, transition: { ...spring('bouncy'), delay: seconds.micro } }
  },
  A10: {
    progress: { initial: { scaleX: 0 }, animate: { scaleX: 1 }, transition: { ...spring('soft'), duration: seconds.progress / 1 } },
    squish: { animate: { scaleY: [1, 1.4, 1] }, transition: timed('short') },
    star: { animate: { scale: [1, 1.3, 1], rotate: [0, -10, 0] }, transition: spring('bouncy', 'star') },
    number: { initial: { y: 8, opacity: 0 }, animate: { y: 0, opacity: 1 }, exit: { y: -8, opacity: 0 }, transition: timed('short') }
  },
  A11: {
    button: { animate: { x: 0, y: 0, scale: [0.96, 1.04, 1] }, transition: timed('base') },
    arrow: { animate: { x: [0, 4, 0] }, transition: timed('base') }
  },
  A12: { note: { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: timed('micro', { delay: seconds.bubble + seconds.micro }) } },
  B1: { screen: { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 0 }, transition: timed('short') } },
  B2: { hero: { animate: { y: [0, -6, 0, 6, 0] }, transition: { duration: 3.5, ease: 'easeInOut', repeat: Infinity } } },
  B3: {
    trophy: { initial: { y: -40, scale: 0.6, opacity: 0 }, animate: { y: 0, scale: 1, opacity: 1 }, transition: spring('bouncy', 'trophy') },
    trophyReduced: { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: timed('micro') },
    halo: { initial: { scale: 0.8, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: timed('long') },
    star: { initial: { scale: 0, rotate: -8, opacity: 0 }, animate: { scale: [0, 1.2, 1], rotate: 0, opacity: 1 }, transition: custom => ({ ...spring('bouncy'), delay: custom * seconds.star }) },
    starReduced: { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: timed('micro') },
    footer: { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { ...timed('short'), delay: seconds.trophy } }
  },
  B4: { overlay: { initial: { opacity: 0 }, animate: { opacity: [0, 0.01, 0] }, transition: timed('celebrate') } }
}

export const instantTransition = { duration: 0, delay: 0 }
export const confettiSettings = { questionCount: 14, endCounts: [20, 30, 60, 80], spread: 60, velocity: 25, scalar: 0.8, ticks: 70, origins: [0.06, 0.94], zIndex: 2147483647 }
export const catalogue = [
  ['A1', 'New question transition', 'Question content slides left and fades; next slides in from right', '180ms out, 280ms in', 'Motion'],
  ['A2', 'Bubble and expression', 'Bubble pops; character bounces on expression change', '220ms; 200ms', 'Motion'],
  ['A3', 'Character idle', 'Character breathes gently', '3s loop', 'Motion'],
  ['A4', 'Character reaction', 'Happy jump or thinking tilt', '400ms', 'Motion'],
  ['A5', 'Answer tile entrance', 'Tiles rise and fade in with a stagger', `${durationsMs.tile}ms, ${durationsMs.stagger}ms stagger`, 'Motion'],
  ['A6', 'Correct answer', 'Tile and badge pop; token-colour star burst', `${durationsMs.pop}ms`, 'Motion + canvas-confetti'],
  ['A7', 'Not quite feedback', 'Tile wiggles; badge pops; answer highlights', `${durationsMs.wiggle}ms; ${durationsMs.highlight}ms delay`, 'Motion'],
  ['A8', 'Other answers dim', 'Unselected answers fade', `${durationsMs.short}ms`, 'Motion'],
  ['A9', 'Hint cloud', 'Cloud floats in and icon pops', `${durationsMs.tile}ms; ${durationsMs.micro}ms icon delay`, 'Motion'],
  ['A10', 'Progress and stars', 'Segment fills, counter swaps, earned star pulses', `${durationsMs.progress}ms; ${durationsMs.short}ms`, 'Motion'],
  ['A11', 'Continue enabled', 'Button grows once and arrow nudges', `${durationsMs.base}ms`, 'Motion'],
  ['B1', 'Screen transition', 'Fade through with a short vertical settle', '200ms', 'Motion'],
  ['B2', 'Intro hero float', 'Hero picture floats gently', '3.5s loop', 'Motion'],
  ['B3', 'End screen entrance', 'Trophy drops, halo scales, stars pop, footer fades', `${durationsMs.trophy}ms; ${durationsMs.long}ms; ${durationsMs.star}ms stagger; ${durationsMs.trophy}ms delay`, 'Motion'],
  ['B4', 'End screen celebration', 'Confetti from both bottom corners, scaled by stars', `Up to ${durationsMs.celebrate}ms`, 'canvas-confetti']
]
