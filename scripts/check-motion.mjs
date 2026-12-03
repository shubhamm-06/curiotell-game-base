import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { catalogue, durationsMs, presets } from '../src/kit/motion.js'

const PORT = 4174
const BASE = `http://127.0.0.1:${PORT}`
const sizes = [[390, 844], [1280, 720]]
const themes = ['light', 'dark']
const tiers = ['1', '2', '3']
const selectors = {
  A1: 'section[data-motion="A1"]', A2: '.speech-bubble', A3: '.char-idle', A4: 'img[data-motion="A4"]', A5: '.answer-tile[data-motion="A5"]',
  A6: '[data-motion="A6"][data-badge="true"]', A7: '.answer-tile[data-motion="A7"]', A8: '.answer-tile[data-motion="A8"]', A9: '.hint-cloud',
  A10: '[data-motion="A10-progress"]', A11: 'button[data-motion="A11"]', B1: 'main[data-motion="B1"]', B2: '[data-motion="B2"]', B3: '[data-motion="B3-trophy"]', B4: '[data-motion="B4"]'
}
const waitMs = { A1: durationsMs.base + durationsMs.exit, A2: durationsMs.bubble, A3: 3000, A4: durationsMs.long, A5: durationsMs.tile + durationsMs.stagger * 3, A6: durationsMs.pop, A7: durationsMs.wiggle + durationsMs.highlight + durationsMs.short, A8: durationsMs.short, A9: durationsMs.tile, A10: durationsMs.progress, A11: durationsMs.base, B1: durationsMs.short, B2: 3500, B3: durationsMs.trophy, B4: durationsMs.celebrate }
Object.assign(waitMs, { A2: 1000, A6: 1200, A10: 1000, A11: 1000 })
const loops = new Set(['A3', 'B2'])
const setup = id => ({ screen: id === 'B2' ? 'intro' : id === 'B3' || id === 'B4' ? 'end' : id === 'B1' ? 'intro' : 'question', phase: ['A4', 'A6', 'A9', 'A10', 'A11'].includes(id) ? 'right' : ['A7', 'A8'].includes(id) ? 'wrong' : 'answer', stars: '3' })
const rows = []
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
let browser

function rectDistance(a, b) { return Math.max(...a.map((value, i) => Math.abs(value - b[i]))) }

async function open(page, id, width, height, theme, tier, motion) {
  const params = { ...setup(id), tier, theme, motion, replay: id, replayKey: String(Date.now()) }
  await page.setViewportSize({ width, height })
  await page.goto(`${BASE}/preview.html?${new URLSearchParams(params)}`)
  await page.waitForSelector('main')
  await page.evaluate(() => document.fonts.ready)
}

async function sample(page, selector, duration) {
  return page.evaluate(async ({ selector, duration }) => {
    const element = document.querySelector(selector)
    if (!element) return { missing: true, samples: [], overflow: [] }
    const samples = [], overflow = [], start = performance.now()
    await new Promise(resolve => {
      const frame = () => {
        const rect = element.getBoundingClientRect(), style = getComputedStyle(element)
        samples.push({ time: performance.now() - start, state: { rect: [rect.x, rect.y, rect.width, rect.height], transform: style.transform, opacity: Number(style.opacity) } })
        overflow.push(document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight)
        if (performance.now() - start < duration) requestAnimationFrame(frame)
        else resolve()
      }
      requestAnimationFrame(frame)
    })
    return { samples, overflow }
  }, { selector, duration })
}

async function measureCase(page, id, width, height, theme, tier) {
  const selector = selectors[id]
  const baselineSelector = id === 'B4' ? 'main[data-motion="B1"]' : selector
  const errors = []
  page.on('pageerror', error => errors.push(String(error)))
  await open(page, id, width, height, theme, tier, 'off')
  await page.waitForSelector(baselineSelector, { state: 'attached' })
  await page.waitForTimeout(durationsMs.long)
  const base = await page.locator(baselineSelector).first().evaluate(element => { const rect = element.getBoundingClientRect(); return { rect: [rect.x, rect.y, rect.width, rect.height], transform: getComputedStyle(element).transform, opacity: Number(getComputedStyle(element).opacity) } })
  await open(page, id, width, height, theme, tier, 'full')
  await page.waitForSelector(selector, { state: 'attached' })
  const run = await sample(page, selector, waitMs[id] + durationsMs.short)
  const values = new Set(run.samples.map(item => `${item.state.transform}|${item.state.opacity}`))
  const moved = values.size > 1
  const candidates = loops.has(id) ? run.samples : run.samples.slice(-Math.max(2, Math.floor(run.samples.length / 10)))
  const closest = candidates.reduce((best, item) => Math.min(best, rectDistance(base.rect, item.state.rect)), Infinity)
  const resting = closest <= 1
  const scrollFree = run.overflow.every(value => !value)
  const result = moved && resting && scrollFree && !errors.length
  const issue = [!moved && 'no computed transform or opacity change', !resting && `rest rect differs by ${closest.toFixed(2)}px`, !scrollFree && 'viewport exceeded during animation', errors.length && `page errors: ${errors.join(', ')}`].filter(Boolean).join('; ')
  rows.push({ id, width, height, theme, tier, result: result ? 'PASS' : 'FAIL', issue, baseline: base.rect.map(Math.round).join(','), samples: values.size, closest: closest.toFixed(2) })
  page.removeAllListeners('pageerror')
}

async function checkReduced(page) {
  const results = []
  for (const [id] of catalogue) {
    const { screen, phase } = setup(id)
    const params = new URLSearchParams({ screen, phase, motion: 'reduced', replay: id, replayKey: String(Date.now()) })
    await page.goto(`${BASE}/preview.html?${params}`)
    await page.waitForSelector('main')
    await page.waitForTimeout(durationsMs.micro)
    const state = await page.evaluate(() => ({ moving: document.getAnimations().filter(animation => animation.playState === 'running').some(animation => animation.effect?.getKeyframes?.().some(frame => ['transform', 'translate', 'rotate', 'scale'].some(property => property in frame))), canvas: Boolean(document.querySelector('canvas[aria-hidden="true"]')) }))
    const okay = !state.moving && !state.canvas
    results.push({ id, result: okay ? 'PASS' : 'FAIL', issue: okay ? '' : JSON.stringify(state) })
  }
  return results
}

async function checkInput(page) {
  await page.goto(`${BASE}/game.html`)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  // The default game opens with a scene step and a learn step before the first question.
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: 'Got it', exact: true }).click()
  await page.locator('.answer-tile').first().waitFor()
  const tiles = page.locator('.answer-tile')
  await tiles.nth(1).click()
  const started = Date.now()
  await page.getByRole('button', { name: 'Continue' }).click({ force: true, timeout: durationsMs.short })
  const immediate = Date.now() - started <= durationsMs.short
  await page.locator('.answer-tile').first().click({ force: true, timeout: durationsMs.short })
  return immediate
}

function allowedMotionValue(name) { return ['opacity', 'x', 'y', 'z', 'scale', 'scaleX', 'scaleY', 'rotate', 'rotateX', 'rotateY'].includes(name) }
function presetErrors(value, path = '') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return []
  const issues = []
  for (const [key, child] of Object.entries(value)) {
    if (key === 'transition' || typeof child === 'function') continue
    if (['initial', 'animate', 'exit'].includes(key) && child && typeof child === 'object') {
      for (const property of Object.keys(child)) if (property !== 'transition' && !allowedMotionValue(property)) issues.push(`${path}.${key}.${property}`)
    } else issues.push(...presetErrors(child, `${path}.${key}`))
  }
  return issues
}

const sabotageNames = ['motion-overflow', 'confetti-never-clears', 'reduced-motion-ignored', 'continue-delayed', 'preset-width']
async function negativeChecks(page) {
  const results = []
  await open(page, 'A1', 390, 844, 'light', '2', 'off')
  await page.addStyleTag({ content: 'main[data-motion="A1"]{width:calc(100vw + 120px)!important;overflow:visible!important}' })
  const width = await page.evaluate(() => { const rect = document.querySelector('main').getBoundingClientRect(); return document.documentElement.scrollWidth > innerWidth || rect.right > innerWidth })
  results.push({ name: sabotageNames[0], result: width ? 'PASS' : 'FAIL', issue: width ? 'viewport overflow detected' : 'overflow detector missed sabotage' })

  await open(page, 'B4', 390, 844, 'light', '2', 'full')
  await page.waitForSelector('canvas[aria-hidden="true"]')
  await page.evaluate(() => { const canvas = document.querySelector('canvas[aria-hidden="true"]'); canvas.style.backgroundColor = 'rgb(1, 1, 1)' })
  const pixels = await page.evaluate(() => getComputedStyle(document.querySelector('canvas[aria-hidden="true"]')).backgroundColor !== 'rgba(0, 0, 0, 0)')
  results.push({ name: sabotageNames[1], result: pixels ? 'PASS' : 'FAIL', issue: pixels ? 'persistent canvas pixels detected' : 'canvas detector missed sabotage' })

  await open(page, 'A2', 390, 844, 'light', '2', 'reduced')
  await page.addStyleTag({ content: '@keyframes bad-transform{from{transform:translateX(0)}to{transform:translateX(8px)}} [data-motion="A2"]{animation:bad-transform 1s infinite!important}' })
  await page.waitForTimeout(durationsMs.micro)
  const transform = await page.evaluate(() => document.getAnimations().some(animation => animation.playState === 'running' && animation.effect?.getKeyframes?.().some(frame => ['transform', 'translate', 'rotate', 'scale'].some(property => property in frame))))
  results.push({ name: sabotageNames[2], result: transform ? 'PASS' : 'FAIL', issue: transform ? 'reduced-motion transform detected' : 'reduced-motion detector missed sabotage' })

  await page.goto(`${BASE}/game.html`)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  // The default game opens with a scene step and a learn step before the first question.
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: 'Got it', exact: true }).click()
  await page.locator('.answer-tile').first().waitFor()
  await page.locator('.answer-tile').first().click()
  await page.locator('footer button').evaluate(button => { button.disabled = true })
  const before = await page.locator('.speech-bubble').textContent()
  await page.getByRole('button', { name: 'Continue' }).click({ force: true })
  const after = await page.locator('.speech-bubble').textContent()
  results.push({ name: sabotageNames[3], result: before === after ? 'PASS' : 'FAIL', issue: before === after ? 'delayed input detected' : 'input detector missed sabotage' })

  const original = presets.A1.question.animate.width
  presets.A1.question.animate.width = 100
  const widthIssue = presetErrors(presets).some(name => name.endsWith('.width'))
  if (original === undefined) delete presets.A1.question.animate.width
  else presets.A1.question.animate.width = original
  results.push({ name: sabotageNames[4], result: widthIssue ? 'PASS' : 'FAIL', issue: widthIssue ? 'width animation rejected' : 'preset validator missed width' })
  return results
}

try {
  for (let attempt = 0; attempt < 80; attempt++) { try { await fetch(`${BASE}/preview.html`); break } catch { await new Promise(resolve => setTimeout(resolve, 250)) } }
  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  const consoleErrors = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('pageerror', error => consoleErrors.push(String(error)))
  // MOTION_ONLY=B3 runs one animation, to look at a single case again.
  for (const [id] of catalogue) if (!process.env.MOTION_ONLY || process.env.MOTION_ONLY === id) for (const [width, height] of sizes) for (const theme of themes) for (const tier of tiers) await measureCase(page, id, width, height, theme, tier)
  const reduced = await checkReduced(page)
  const inputImmediate = await checkInput(page)
  const presetIssues = presetErrors(presets)

  const perf = []
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  for (const id of ['A1', 'A6', 'B3', 'B4']) {
    const setting = setup(id)
    await page.goto(`${BASE}/preview.html?${new URLSearchParams({ ...setting, motion: 'full', replay: id, replayKey: String(Date.now()) })}`)
    await page.waitForSelector('main')
    const times = await page.evaluate(async duration => {
      const deltas = [], start = performance.now(); let previous = start
      await new Promise(resolve => { const frame = now => { deltas.push(now - previous); previous = now; if (now - start < duration) requestAnimationFrame(frame); else resolve() }; requestAnimationFrame(frame) })
      return deltas.slice(1)
    }, Math.min(waitMs[id], durationsMs.celebrate))
    const sorted = [...times].sort((a, b) => a - b)
    perf.push({ id, p95: sorted[Math.floor(sorted.length * 0.95)]?.toFixed(2) || '0', longest: Math.max(...times).toFixed(2) })
  }
  await session.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  const negatives = await negativeChecks(page)
  const performanceFailures = perf.filter(row => Number(row.p95) > 50)
  const failures = [...rows.filter(row => row.result !== 'PASS'), ...reduced.filter(row => row.result !== 'PASS'), ...negatives.filter(row => row.result !== 'PASS'), ...performanceFailures]
  await mkdir('shots', { recursive: true })
  await writeFile('shots/motion-summary.csv', [['id','width','height','theme','tier','result','issue','baseline','samples','closest'], ...rows.map(row => [row.id,row.width,row.height,row.theme,row.tier,row.result,row.issue,row.baseline,row.samples,row.closest])].map(row => row.map(value => `"${String(value ?? '').replaceAll('"','""')}"`).join(',')).join('\n'))
  console.table(Object.fromEntries(catalogue.map(([id]) => [id, { pass: rows.filter(row => row.id === id && row.result === 'PASS').length, fail: rows.filter(row => row.id === id && row.result !== 'PASS').length }])))
  console.log('Reduced motion:'); console.table(reduced)
  console.log('Performance at CPU throttle 4x, frame times in ms:'); console.table(perf)
  console.log('Negative sabotage checks, PASS means the expected defect was detected:'); console.table(negatives)
  console.log(`Preset width/height rules: ${presetIssues.length ? 'FAIL ' + presetIssues.join(', ') : 'PASS'}`)
  console.log(`Immediate input: ${inputImmediate ? 'PASS' : 'FAIL'}`)
  console.log(`Console errors: ${consoleErrors.length}`)
  if (failures.length || presetIssues.length || !inputImmediate || consoleErrors.length) { console.error(`Motion check failed. See shots/motion-summary.csv. Failed cases: ${failures.length}`); process.exitCode = 1 }
} finally {
  if (browser) await browser.close()
  server.kill()
}
