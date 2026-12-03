// Flow check. Plays the built game (dist, run `npm run build:game` first) from the intro to the end and checks:
// the order of steps from content.js (scene, learn and question steps), the button labels, that scene and learn steps never
// change the progress bar or the stars, that only question steps send step_completed, replay, and the close button.
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { game } from '../src/content.js'
import { normalizeGame, stepType, questionCount, isFirstScene } from '../src/kit/steps.js'

const steps = normalizeGame(game).steps
const total = questionCount(steps)
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: 'ignore' })
process.on('exit', () => server.kill())
for (let i = 0; i < 60; i++) { try { await fetch('http://127.0.0.1:4173/game.html'); break } catch { await new Promise(r => setTimeout(r, 250)) } }
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
const events = []
const pending = []
page.on('console', message => {
  const text = message.text()
  if (!text.startsWith('[CurioTell]') || text.startsWith('[CurioTell] Unknown ')) return
  pending.push(Promise.all(message.args().map(arg => arg.jsonValue().catch(() => null))).then(([head, props]) => events.push({ name: String(head).replace('[CurioTell] ', '').split(' ')[0], props })))
})
const completions = []
await page.exposeFunction('captureComplete', message => completions.push(message))
await page.addInitScript(() => window.addEventListener('message', event => window.captureComplete(event.data)))
const fail = message => { throw new Error(message) }
const named = name => events.filter(event => event.name === name)
const progress = async () => (await page.getByRole('img', { name: /^Question \d+ of \d+$/ }).getAttribute('aria-label'))
const starsLabel = async () => (await page.getByRole('img', { name: /^\d+ stars?$/ }).getAttribute('aria-label'))
const settle = () => Promise.all(pending)
// Screens fade through each other, so wait until only one screen is left before reading it.
const one = () => page.waitForFunction(() => document.querySelectorAll('main').length === 1)

try {
  await page.goto('http://127.0.0.1:4173/game.html')
  await page.getByRole('heading', { name: game.title }).waitFor()
  await settle()
  if (named('game_opened').length !== 1) fail('game_opened did not fire exactly once')
  await page.getByRole('button', { name: 'Play', exact: true }).click()

  // Play every step in order. The picks make the first answer not correct and the last one correct: 1 star of 3.
  const picks = [0, 1, 0]
  let answered = 0
  let stars = 0
  for (let i = 0; i < steps.length; i++) {
    const type = stepType(steps[i])
    await one()
    const expectedProgress = `Question ${Math.min(answered + 1, total)} of ${total}`
    if (type === 'scene') {
      const label = isFirstScene(steps, i) ? 'Start' : 'Next'
      await page.getByRole('button', { name: label, exact: true }).waitFor()
      if (await page.locator('main .answer-tile').count()) fail(`step ${i + 1}: scene shows answer tiles`)
      if (await page.locator('main [role="status"]').count()) fail(`step ${i + 1}: scene shows a feedback slot`)
      if (await progress() !== expectedProgress) fail(`step ${i + 1}: scene changed the progress (${await progress()})`)
      if (await starsLabel() !== `${stars} stars`) fail(`step ${i + 1}: scene changed the stars`)
      await page.getByRole('button', { name: label, exact: true }).click()
    } else if (type === 'learn') {
      await page.getByText(`New word: ${steps[i].term}`).waitFor()
      if (await page.locator('main .answer-tile').count()) fail(`step ${i + 1}: learn shows answer tiles`)
      if (await progress() !== expectedProgress) fail(`step ${i + 1}: learn changed the progress (${await progress()})`)
      if (await starsLabel() !== `${stars} stars`) fail(`step ${i + 1}: learn changed the stars`)
      await page.getByRole('button', { name: 'Got it', exact: true }).click()
    } else {
      const buttons = page.locator('main button[aria-label]')
      await buttons.first().waitFor()
      if (await progress() !== expectedProgress) fail(`step ${i + 1}: question progress is ${await progress()}, expected ${expectedProgress}`)
      // The first button is Close, so option n is button n + 1.
      await buttons.nth(1 + picks[answered]).click()
      if (steps[i].right.includes(picks[answered])) stars++
      await page.getByRole('button', { name: 'Continue' }).click()
      answered++
    }
  }
  await page.getByRole('heading', { name: 'Level complete' }).waitFor()
  if (!await page.getByLabel(`${stars} of ${total} stars`).count()) fail('star total was incorrect')
  await settle()
  if (named('game_completed').length !== 1) fail('completion event missing or duplicated')
  if (named('step_completed').length !== total) fail(`step_completed fired ${named('step_completed').length} times, expected ${total} (questions only)`)
  named('step_completed').forEach((event, i) => { if (event.props?.question !== i + 1) fail(`step_completed ${i + 1} reported question ${event.props?.question}`) })
  if (!completions.some(message => message?.event === 'complete' && message.score === stars && message.max === total)) fail('completion postMessage missing or incorrect')
  const order = events.map(event => event.name).join(',')
  const want = ['game_opened', 'game_started', ...Array(total).fill('step_completed'), 'game_completed'].join(',')
  if (order !== want) fail(`Unexpected event order: ${order}`)

  // Replay restarts at the intro and plays the first step again.
  await page.getByRole('button', { name: 'Replay' }).click()
  await page.getByRole('heading', { name: game.title }).waitFor()
  await one()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await one()
  await page.locator('main footer button').waitFor()
  if (await progress() !== `Question 1 of ${total}`) fail('replay did not reset the progress')
  if (await starsLabel() !== '0 stars') fail('replay did not reset the stars')

  // Close quits from any step, including a scene or learn step, and returns to the intro.
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('heading', { name: game.title }).waitFor()
  await settle()
  if (named('game_quit').length !== 1) fail('game_quit did not fire exactly once')
  console.log(`Flow check passed: ${steps.length} steps (${steps.map(stepType).join(', ')}), ${total} questions, ${stars} of ${total} stars, replay and close work.`)
} finally {
  await browser.close()
  server.kill()
}
