import { useLayoutEffect } from 'react'
import { measureFit } from './fit.js'

// Density: how tightly a question screen is packed, 0 (the designed look) to 3 (the tightest allowed).
// The hook writes main[data-density]. kit.css turns the level into the spacing variables that the parts already read. No other code sets them.
// Rules:
//  - A new screen, step, content or viewport size starts at 0. The level goes up one step at a time until measureFit() finds no problem, or 3 is reached.
//  - A phase change inside a step (answer, right, wrong) re-checks from the current level and can only go up, so the screen never steps down mid step.
//  - Everything runs synchronously before the browser paints, with the entrance animations switched off for the measurement. Nothing animates a level change.
//  - Triggers are events only: a ResizeObserver on the screen root, a MutationObserver for content and phase changes, and font loading. No timers, no polling.
export const MAX_DENSITY = 3

/** @param {{current: HTMLElement|null}} ref the screen root (the main element) */
export function useDensity(ref) {
  useLayoutEffect(() => {
    const main = ref.current
    if (!main) return undefined
    let level = 0
    let key = ''
    const settle = from => {
      let next = from
      for (; next <= MAX_DENSITY; next++) {
        main.dataset.density = String(next)
        if (measureFit(main).length === 0) break
      }
      level = Math.min(next, MAX_DENSITY)
      main.dataset.density = String(level)
    }
    const transitioning = () => {
      // While one step slides out and the next slides in, two headers or two answer lists exist, or one is missing. Wait until the new step is complete.
      const headers = main.querySelectorAll('.question-header'), answers = main.querySelectorAll('[data-answers]')
      if (headers.length !== 1 || answers.length !== 1) return true
      if ([...main.querySelectorAll('.hint-cloud')].some(cloud => cloud.dataset.step !== undefined && cloud.dataset.step !== main.dataset.step)) return true // the previous step's feedback is still leaving
      return headers[0].dataset.step !== main.dataset.step || answers[0].dataset.step !== main.dataset.step
    }
    const run = () => {
      if (!main.isConnected || transitioning()) return
      const content = [...main.querySelectorAll('.bubble-body,.note-card,.answer-tile')].map(element => element.textContent).join('|')
      const nextKey = `${main.clientWidth}x${main.clientHeight}|${window.innerWidth}x${window.innerHeight}|${main.dataset.step}|${content}`
      if (nextKey !== key) { key = nextKey; settle(0); return }
      settle(level) // same step, possibly a new phase: re-check from the current level, which can only go up
    }
    const reset = () => { key = ''; run() }
    run()
    const resize = new ResizeObserver(run)
    resize.observe(main)
    const mutate = new MutationObserver(run)
    mutate.observe(main, { childList: true, subtree: true, characterData: true })
    document.fonts?.addEventListener?.('loadingdone', reset)
    return () => { resize.disconnect(); mutate.disconnect(); document.fonts?.removeEventListener?.('loadingdone', reset); delete main.dataset.density }
  }, [ref])
}
