// npm run check:play: plays the game in a real browser (Playwright, Chromium) and checks every screen.
//
// It builds the game (dist/) and a small fixture game (_tmp/play-fixture/), serves both, and plays them in parallel contexts:
//   - the game at 360x640, 390x844 and 1366x768: every step of src/content.js, from the intro to the end screen, once for each item of the pay step
//     (a not quite tap on the question, switching the pick, a not quite prediction, Pay and Compare). Its words are read from src/content.js
//   - the game again at 360x640 with motion on (the Pay travel runs and is timed), and at 390x844 with notch insets
//   - the fixture game (every step type and question kind, 3 facts, 4 options) at the same three sizes
// After every action it waits until the screen has settled, then measures it. It fails on:
//   page scroll, anything outside the viewport, a child spilling out of its card or zone, text clipped, spacing above the top bar or
//   below the button under the minimums, overlap between zones, an empty card, an empty guide bubble, a dead gap between the question and the
//   play area, a question and play group that is not centred in the height it has, a progress segment that does not match the stars,
//   the removed parts (price dots, the coin tray) coming back, and console errors.
// Screens are measured, not looked at: there are no screenshots to review. Exit code 1 on any problem.
import { spawnSync } from 'node:child_process'
import { createReadStream, existsSync, statSync } from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { game as fixtureGame } from './play/fixture-game.js'
import { validateGame } from '../src/kit/schema.js'
import { game } from '../src/content.js'
import { fillPlaceholders, isFirstScene, stepType } from '../src/kit/steps.js'
import { strings } from '../src/kit/strings.js'

const started = Date.now()
const SIZES = [{ w: 360, h: 640 }, { w: 390, h: 844 }, { w: 1366, h: 768 }]
const MIN_TOP = 12 // px above the top bar, plus the safe area inset
const MIN_BOTTOM = 20 // px below the button including its ledge, plus the safe area inset
const NOTCH = { top: 47, bottom: 34 }

// ---------- Build and serve ----------
function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32' })
  if (result.status !== 0) { console.error(`\n"${command} ${args.join(' ')}" failed.`); process.exit(1) }
}
for (const issue of validateGame(fixtureGame)) { console.error(`Fixture game: ${issue.message}`); process.exitCode = 1 }
if (process.exitCode) process.exit(1)
run('npx', ['vite', 'build', '--logLevel', 'warn'])
run('npx', ['vite', 'build', '--config', 'scripts/play/vite.fixture.config.js'])

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.json': 'application/json' }
const roots = { game: path.resolve('dist'), fixture: path.resolve('_tmp/play-fixture') }
const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost')
  const fixture = url.pathname.startsWith('/__fixture/')
  const root = fixture ? roots.fixture : roots.game
  let file = path.join(root, decodeURIComponent(fixture ? url.pathname.slice('/__fixture'.length) : url.pathname))
  if (!file.startsWith(root)) { response.writeHead(403); response.end(); return }
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html')
  if (!existsSync(file)) { response.writeHead(404); response.end('not found'); return }
  response.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(response)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`
const urls = { game: `${origin}/`, fixture: `${origin}/__fixture/scripts/play/fixture.html` }

async function launch() {
  try { return await chromium.launch() } catch (error) {
    if (!/Executable doesn't exist|playwright install/i.test(String(error))) throw error
    console.log('Chromium is missing. Installing it with: npx playwright install chromium')
    run('npx', ['playwright', 'install', 'chromium'])
    return chromium.launch()
  }
}

// ---------- In the page ----------
// Waits until nothing moves: no finite animation is running and every box has kept its place for four checks in a row.
const settle = page => page.evaluate(async () => {
  const snapshot = () => [...document.querySelectorAll('[data-screen], [data-screen] *')].map(el => { const r = el.getBoundingClientRect(); return `${r.x.toFixed(1)},${r.y.toFixed(1)},${r.width.toFixed(1)},${r.height.toFixed(1)}` }).join('|') + document.querySelectorAll('[data-screen]').length
  const running = () => document.getAnimations().some(animation => animation.playState === 'running' && animation.effect?.getComputedTiming().iterations !== Infinity)
  let last = '', same = 0
  const t0 = performance.now()
  while (performance.now() - t0 < 5000) {
    await new Promise(resolve => setTimeout(resolve, 60))
    const now = snapshot()
    same = now === last && !running() ? same + 1 : 0
    last = now
    if (same >= 4) return true
  }
  return false
})

// Measures the screen on view and returns a list of problems.
function measure({ minTop, minBottom }) {
  const problems = []
  const EPS = 0.75
  const vw = innerWidth, vh = innerHeight
  const describe = el => `<${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}>${(el.textContent || '').trim().slice(0, 24) ? ` "${(el.textContent || '').trim().slice(0, 24)}"` : ''}`
  const screens = document.querySelectorAll('[data-screen]')
  if (screens.length !== 1) problems.push(`${screens.length} screens are on view, expected 1`)
  const frame = screens[screens.length - 1]
  if (!frame) return ['no screen is on view']
  const root = document.documentElement
  scrollTo(0, 99999)
  if (root.scrollHeight > vh + 0.5 || root.scrollWidth > vw + 0.5 || document.body.scrollHeight > vh + 0.5 || scrollY !== 0) problems.push(`the page scrolls (${root.scrollWidth}x${root.scrollHeight} in ${vw}x${vh})`)
  const skipped = el => el.closest('.sr-only') || (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') || getComputedStyle(el).display === 'none'
  const all = [...frame.querySelectorAll('*')].filter(el => !skipped(el))
  const rectOf = el => el.getBoundingClientRect()
  const fixed = el => getComputedStyle(el).position === 'fixed'

  // Anything outside the viewport. The ledge of a button is a shadow: it counts towards the bottom spacing below.
  let top = Infinity, bottom = 0
  for (const el of all) {
    const r = rectOf(el)
    if (r.width === 0 && r.height === 0) continue
    if (r.left < -EPS || r.top < -EPS || r.right > vw + EPS || r.bottom > vh + EPS) problems.push(`outside the viewport: ${describe(el)} (${r.left.toFixed(1)}, ${r.top.toFixed(1)}, ${r.right.toFixed(1)}, ${r.bottom.toFixed(1)} in ${vw}x${vh})`)
    if (fixed(el)) continue
    top = Math.min(top, r.top)
    let extra = 0
    if (el.matches('.btn')) extra = Number([...getComputedStyle(el).boxShadow.matchAll(/(-?\d*\.?\d+)px/g)].map(m => Number(m[1]))[1] ?? 0)
    bottom = Math.max(bottom, r.bottom + extra)
  }
  // Spacing above the top bar (or the first thing on intro and end) and below the button including its ledge.
  if (top < minTop - EPS) problems.push(`only ${top.toFixed(1)}px above the first element (minimum ${minTop}px)`)
  if (vh - bottom < minBottom - EPS) problems.push(`only ${(vh - bottom).toFixed(1)}px below the button and its ledge (minimum ${minBottom}px)`)

  // A child may not spill outside its card or zone.
  const containers = '[data-zone="bar"],[data-zone="question"],[data-zone="play"],[data-zone="guide"],[data-zone="foot"],.pick-card,.tile,.outcome,.result-card,.art-item,.sum,.note-card,.fact-card,.example-card,.term-card,.bubble,.choice,.btn,.money,.price-tag'
  for (const box of [frame, ...all].filter(el => el.matches(containers))) {
    const b = rectOf(box)
    if (b.width === 0 && b.height === 0) continue
    for (const child of box.querySelectorAll('*')) {
      if (skipped(child)) continue
      const c = rectOf(child)
      if (c.width === 0 && c.height === 0) continue
      if (c.left < b.left - EPS || c.top < b.top - EPS || c.right > b.right + EPS || c.bottom > b.bottom + EPS) problems.push(`spills out of its box: ${describe(child)} is outside ${describe(box)}`)
    }
  }

  // Text clipped or running out of its box. A box that clips (overflow hidden, clip, auto or scroll) may not hold more than it shows.
  // Text in any box may not run past the box. The glyph box of a font is a little taller than its line, so a line may overshoot by half the difference.
  for (const el of all) {
    if (el.clientWidth === 0 || el.clientHeight === 0 || ['IMG', 'svg'].includes(el.tagName)) continue
    const style = getComputedStyle(el)
    if ([style.overflowX, style.overflowY].some(value => value !== 'visible') && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) problems.push(`clipped: ${describe(el)} holds ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`)
    const own = [...el.childNodes].filter(node => node.nodeType === 3 && node.textContent.trim())
    if (!own.length) continue
    const box = rectOf(el)
    const lineHeight = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.2
    for (const node of own) {
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const line of range.getClientRects()) {
        if (line.width === 0) continue
        const slack = Math.max(0, (line.height - lineHeight) / 2) + 1
        if (line.left < box.left - 1 || line.right > box.right + 1 || line.top < box.top - slack || line.bottom > box.bottom + slack) problems.push(`text runs out of its box: ${describe(el)} (text ${line.left.toFixed(1)}-${line.right.toFixed(1)} x ${line.top.toFixed(1)}-${line.bottom.toFixed(1)}, box ${box.left.toFixed(1)}-${box.right.toFixed(1)} x ${box.top.toFixed(1)}-${box.bottom.toFixed(1)})`)
      }
    }
  }

  // The zones may not overlap.
  const zones = ['bar', 'question', 'play', 'guide', 'foot'].map(name => ({ name, el: frame.querySelector(`[data-zone="${name}"]`) })).filter(zone => zone.el)
  for (let i = 0; i < zones.length; i++) for (let j = i + 1; j < zones.length; j++) {
    const a = rectOf(zones[i].el), b = rectOf(zones[j].el)
    const overlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
    if (overlap > 1) problems.push(`${zones[i].name} and ${zones[j].name} overlap (${overlap.toFixed(0)}px2)`)
  }
  if (zones.length > 1 && zones.length < 5) problems.push(`the screen is missing a zone (has ${zones.map(zone => zone.name).join(', ')})`)

  // An empty card holds no words, no picture, no icon and no money. Cards come from the parts of the kit.
  for (const card of all.filter(el => el.matches('.pick-card,.tile,.outcome,.result-card,.art-item,.note-card,.fact-card,.example-card,.term-card'))) {
    const visible = (card.textContent || '').trim() !== '' || card.querySelector('img,svg,[data-money]')
    if (!visible) problems.push(`empty card: ${describe(card)}`)
  }
  // The guide bubble is never empty: exactly one bubble is on view and it has words.
  const guide = frame.querySelector('[data-zone="guide"]')
  if (guide) {
    const bubbles = [...guide.querySelectorAll('.bubble:not(.ghost)')]
    if (bubbles.length !== 1) problems.push(`the guide row has ${bubbles.length} bubbles, expected 1`)
    else if (!(bubbles[0].innerText || '').trim()) problems.push('the guide bubble is empty')
    else if (getComputedStyle(bubbles[0]).visibility === 'hidden') problems.push('the guide bubble is hidden')
  }
  // No dead gap: the play area sits right under the question, and the spare height goes evenly above and below that group.
  const stage = frame.querySelector('[data-zone="stage"]'), question = frame.querySelector('[data-zone="question"]'), play = frame.querySelector('[data-zone="play"]')
  if (stage && question && play) {
    const s = rectOf(stage), q = rectOf(question), p = rectOf(play)
    if (p.top - q.bottom > 24) problems.push(`dead gap: ${(p.top - q.bottom).toFixed(1)}px between the question and the play area (limit 24px)`)
    const above = q.top - s.top, below = s.bottom - p.bottom
    if (Math.abs(above - below) > 2) problems.push(`the question and play area are not centred: ${above.toFixed(1)}px spare above, ${below.toFixed(1)}px below`)
  }
  // The parts the redesign removed must not come back.
  for (const gone of ['.price-dots', '.price-dot', '.coin-tray', '.coin-slot', '.picked-item', '[data-change-button]']) if (frame.querySelector(gone)) problems.push(`removed part is back: ${gone}`)
  return problems
}

// ---------- The player ----------
class Player {
  constructor(page, label, options) {
    this.page = page; this.label = label; this.options = options
    this.problems = []; this.screens = 0; this.console = []
    page.on('console', message => { const text = message.text(); if (message.type() === 'error' || (message.type() === 'warning' && /CurioTell|Unknown fact icon/.test(text))) this.console.push(`${message.type()}: ${text}`) })
    page.on('pageerror', error => this.console.push(`page error: ${error.message}`))
  }
  fail(where, message) { this.problems.push(`[${this.label}] ${where}: ${message}`) }
  expect(where, condition, message) { if (!condition) this.fail(where, message) }
  async open(url) {
    await this.page.goto(url)
    await this.page.waitForSelector('[data-primary]', { timeout: 20000 })
    await this.page.evaluate(() => document.fonts.ready)
  }
  async check(where) {
    const settled = await settle(this.page)
    if (!settled) this.fail(where, 'the screen did not settle within 5 seconds')
    const insets = this.options.insets
    const found = await this.page.evaluate(measure, { minTop: MIN_TOP + (insets?.top ?? 0), minBottom: MIN_BOTTOM + (insets?.bottom ?? 0) })
    this.screens++
    for (const message of found) this.fail(where, message)
    // The top bar is only close, progress and stars: one button.
    const bar = await this.page.evaluate(() => [...document.querySelectorAll('[data-screen] [data-zone="bar"]')].map(el => [...el.querySelectorAll('button')].map(button => button.getAttribute('aria-label'))))
    if (bar.some(buttons => buttons.length !== 1 || buttons[0] !== 'Close')) this.fail(where, `the top bar should hold only the Close button (found ${JSON.stringify(bar)})`)
    if (this.options.strictProgress) {
      // A progress segment fills at the same moment its star is earned: the two counts are always equal.
      const bar = await this.page.evaluate(() => ({ stars: Number.parseInt(document.querySelector('[data-screen] [aria-label$=" stars"]')?.getAttribute('aria-label') ?? '', 10), done: document.querySelectorAll('[data-screen] [data-done="true"]').length, segments: document.querySelectorAll('[data-screen] [data-done]').length }))
      if (bar.segments > 0 && bar.stars !== bar.done) this.fail(where, `the stars (${bar.stars}) and the filled progress segments (${bar.done}) differ`)
    }
  }
  // While one screen leaves and the next arrives both are on view for a moment: act on the new one only.
  one() { return this.page.waitForFunction(() => document.querySelectorAll('[data-screen]').length === 1, null, { timeout: 5000 }) }
  async click(selector) { await this.one(); await this.page.locator(selector).first().click() }
  async primary(label) {
    await this.one()
    if (label) this.expect('button', (await this.page.locator('[data-primary]').innerText()).trim() === label, `the gold button should say "${label}"`)
    await this.click('[data-primary]')
  }
  async text(selector) { await this.one(); return (await this.page.locator(selector).first().innerText()).replace(/\s+/g, ' ').trim() }
  finish() {
    for (const message of this.console) this.fail('console', message)
    return { label: this.label, screens: this.screens, problems: this.problems }
  }
}

// Pictures, price tags and amounts line up across cards that sit side by side.
async function checkAligned(player, where, { cards, parts }) {
  const result = await player.page.evaluate(({ cards, parts }) => {
    const boxes = [...document.querySelectorAll(cards)]
    const heights = boxes.map(box => box.getBoundingClientRect().height)
    const offsets = parts.map(part => boxes.map(box => { const el = box.querySelector(part); return el ? el.getBoundingClientRect().top - box.getBoundingClientRect().top : null }))
    return { count: boxes.length, heights, offsets }
  }, { cards, parts })
  player.expect(where, result.count >= 2, `expected at least two cards, found ${result.count}`)
  player.expect(where, Math.max(...result.heights) - Math.min(...result.heights) <= 1, `the cards do not have equal height (${result.heights.map(h => h.toFixed(1)).join(', ')})`)
  result.offsets.forEach((tops, k) => player.expect(where, tops.every(value => value !== null) && Math.max(...tops) - Math.min(...tops) <= 1, `${parts[k]} is not aligned across the cards (${tops.map(v => v?.toFixed(1)).join(', ')})`))
}

// ---------- The game: every step of src/content.js, once for each pay item ----------
// The words are read from src/content.js, so this check follows whatever game is in the folder. It plays the game from the intro to the
// end screen once for each item of the pay step (switching the pick, a not quite prediction, Pay), so both branches of Compare are seen.
const norm = text => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
const guideText = player => player.text('[data-bubble] > span:last-child').then(norm) // the bubble also holds a hidden announcement for screen readers
const questionText = player => player.text('[data-zone="question"]').then(norm)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const moneyKind = value => (value >= 10 ? 'note' : 'coin')

// The money parts on view, as { kind, value } in reading order, and the text of the price tags.
const moneyOn = (page, within = '[data-screen]') => page.evaluate(root => [...document.querySelectorAll(`${root} [data-money]`)].map(el => `${el.getAttribute('data-money')}:${el.getAttribute('data-value')}`), within)

async function playScene(player, step, where, first) {
  const { page } = player
  await player.check(where)
  player.expect(where, same((await page.locator('[data-zone="question"] p').allInnerTexts()).map(norm), step.lines.map(norm)), `the story lines should be ${JSON.stringify(step.lines)}`)
  const art = step.art ?? []
  player.expect(where, same(await moneyOn(page), art.filter(part => part.money).map(part => `${moneyKind(part.money)}:${part.money}`)), 'the money on view should be the money in the step')
  player.expect(where, await page.locator('.art .art-pic').count() === art.filter(part => part.img || part.stall).length, 'the story should show every picture of the step')
  const stalls = await page.locator('.art-item').evaluateAll(items => items.filter(item => item.querySelector('svg[data-stall]')).map(item => ({ top: item.querySelector('.art-pic').getBoundingClientRect().top, left: item.querySelector('.art-pic').getBoundingClientRect().left })))
  player.expect(where, stalls.every((stall, k) => Math.abs(stall.top - stalls[0].top) < 1 && (k === 0 || stall.left > stalls[k - 1].left)), 'stalls should sit side by side')
  const label = first ? strings.start : strings.nextStep
  player.expect(where, (await guideText(player)) === norm(step.guide ?? strings.sceneGuide(label)), 'the guide should say what to do')
  await player.primary(label)
}

async function playLearn(player, step, where) {
  const { page } = player
  await player.check(where)
  player.expect(where, (await questionText(player)) === norm(step.text), 'the question should be the definition')
  player.expect(where, (await page.locator('[data-zone="play"]').innerText()).includes(step.term), 'the term should be on the screen')
  player.expect(where, (await guideText(player)) === norm(step.guide ?? strings.learnGuide), 'the guide should say what to do')
  await player.primary(strings.gotIt)
}

async function playQuestion(player, step, where) {
  const { page } = player
  await player.check(where)
  player.expect(where, (await questionText(player)) === norm(step.prompt), `the question should be "${step.prompt}"`)
  player.expect(where, (await guideText(player)) === norm(step.guide), 'the guide should say what to do before a tap')
  if (step.kind === 'cards') {
    const cards = await page.locator('.pick-card').evaluateAll(list => list.map(card => ({ label: card.querySelector('.pick-label')?.textContent, price: card.querySelector('.price-tag')?.textContent, item: Boolean(card.querySelector('.pick-item')), pic: Boolean(card.querySelector('.pick-pic')), stall: card.querySelector('svg.pick-pic')?.getAttribute('data-stall') })))
    player.expect(where, same(cards, step.opts.map(opt => ({ label: opt.label, price: opt.price === undefined ? undefined : `₹${opt.price}`, item: Boolean(opt.item), pic: Boolean(opt.img || opt.stall), stall: opt.stall }))), `each card should show its picture, name, item and price (found ${JSON.stringify(cards)})`)
    const priced = step.opts.every(opt => opt.price !== undefined)
    await checkAligned(player, where, { cards: '.pick-card', parts: ['.pick-pic', '.pick-label', ...(priced ? ['.price-tag'] : [])] })
    // Unselected cards have a neutral border, the same on every card.
    const borders = await page.evaluate(() => { const probe = document.createElement('span'); probe.style.cssText = 'border:2px solid var(--line)'; document.body.append(probe); const line = getComputedStyle(probe).borderTopColor; probe.remove(); return { line, cards: [...document.querySelectorAll('.pick-card')].map(card => getComputedStyle(card).borderTopColor) } })
    player.expect(where, borders.cards.every(color => color === borders.line), 'unselected cards should have the neutral border')
  }
  const right = step.right[0], notQuite = step.opts.findIndex((_, k) => !step.right.includes(k))
  if (step.retry) {
    await player.click(`[data-answer-index="${notQuite}"]`)
    await player.check(`${where}, not quite`)
    player.expect(`${where}, not quite`, (await guideText(player)) === norm(step.no), 'a not quite tap should explain in the guide')
  }
  await player.click(`[data-answer-index="${right}"]`)
  await player.check(`${where}, right`)
  player.expect(`${where}, right`, (await guideText(player)) === norm(step.ok), 'the right tap should explain why in the guide')
  if (step.kind === 'cards') player.expect(`${where}, right`, await page.locator(`.pick-card[data-answer-index="${right}"] [data-badge]`).count() === 1, 'the right card should show a check')
  await player.primary(strings.continue)
}

async function playPay(player, step, branch, name) {
  const { page } = player
  const item = step.items[branch], price = item.price, left = step.wallet - price, other = 1 - branch
  const fill = text => norm(fillPlaceholders(text, { price, left }))
  const rightChoice = step.choices.indexOf(left), notQuite = step.choices.findIndex((_, k) => k !== rightChoice)
  const where = `${name}, pay`

  // Pay, pick: both item cards stay visible. The first pick shows one picture sum under the cards, then the choices.
  await player.check(`${where}, pick`)
  player.expect(where, (await questionText(player)) === norm(step.line), `the question should be "${step.line}"`)
  player.expect(where, (await guideText(player)) === norm(step.guide), 'before the pick the guide should say what to do')
  player.expect(where, await page.locator('.sum, .row3, .blocks, [data-change-button]').count() === 0 && await page.locator('.pick-card').count() === 2, 'before the pick there are two item cards and nothing else')
  await checkAligned(player, `${where}, pick`, { cards: '.pick-card', parts: ['.pick-pic', '.price-tag'] })
  // Pick the other item first, then switch: the cards stay, the sum follows the pick.
  await player.click(`[data-answer-index="${other}"]`)
  await player.check(`${where}, first pick`)
  const sumPrice = () => page.locator('.sum .price-tag').innerText()
  player.expect(`${where}, first pick`, (await sumPrice()) === `₹${step.items[other].price}` && await page.locator('.pick-card').count() === 2, 'the sum should show the picked item and both cards should stay')
  await player.click(`[data-answer-index="${branch}"]`)
  await player.check(`${where}, picked`)
  player.expect(`${where}, picked`, (await sumPrice()) === `₹${price}` && await page.locator('.pick-card').count() === 2, 'tapping the other card should switch the pick')
  const picked = await page.locator('.pick-card').evaluateAll(list => list.map(card => ({ pressed: card.getAttribute('aria-pressed') === 'true', check: Boolean(card.querySelector('[data-badge]')), border: getComputedStyle(card).borderTopColor })))
  const accent = await page.evaluate(() => { const probe = document.createElement('span'); probe.style.cssText = 'border:2px solid var(--tier)'; document.body.append(probe); const color = getComputedStyle(probe).borderTopColor; probe.remove(); return color })
  player.expect(`${where}, picked`, picked[branch].pressed && picked[branch].check && picked[branch].border === accent && !picked[other].pressed && !picked[other].check && picked[other].border !== accent, 'the picked card should have the accent border and a check, the other card neither')
  const sum = await page.locator('.sum').evaluate(el => [...el.children].map(child => child.getAttribute('data-money') ? `${child.getAttribute('data-money')}:${child.getAttribute('data-value')}` : (child.textContent || '').trim().replace(/\s+/g, ' ')))
  const wanted = [`${moneyKind(step.wallet)}:${step.wallet}`, '−', `₹${price}`, '=', '?']
  player.expect(`${where}, picked`, same(sum, wanted), `the sum should read ${wanted.join(' ')} (found ${JSON.stringify(sum)})`)
  player.expect(`${where}, picked`, (await guideText(player)) === fill(step.ask), 'after the pick the guide should say what to do next')
  const choices = await page.locator('[data-choice-index]').allInnerTexts()
  player.expect(`${where}, picked`, same(choices.map(norm), step.choices.map(value => `₹${value}`)), `the choices should be ${step.choices.map(value => `₹${value}`).join(', ')}`)
  player.expect(`${where}, picked`, await page.locator('.blocks').count() === 0, 'the block bar should wait for a not quite answer')
  const sumTop = await page.locator('.sum').evaluate(el => el.getBoundingClientRect().top)
  const cardsBottom = await page.locator('.cards').evaluate(el => el.getBoundingClientRect().bottom)
  player.expect(`${where}, picked`, sumTop >= cardsBottom - 0.5, 'the sum should sit under the cards')
  // A not quite choice: only now the bar of 10 blocks, with the price shaded.
  const choicesTopBefore = await page.locator('[data-choice-index="0"]').evaluate(el => el.getBoundingClientRect().top)
  await player.click(`[data-choice-index="${notQuite}"]`)
  await player.check(`${where}, not quite`)
  const blocks = await page.evaluate(() => ({ total: document.querySelectorAll('.bar-block').length, shaded: document.querySelectorAll('.bar-block[data-shaded="true"]').length }))
  player.expect(`${where}, not quite`, blocks.total === 10 && blocks.shaded === price, `a bar of 10 blocks with ${price} shaded should appear (found ${blocks.shaded} of ${blocks.total})`)
  player.expect(`${where}, not quite`, (await guideText(player)) === fill(step.hint), 'the guide should explain the blocks')
  const choicesTopAfter = await page.locator('[data-choice-index="0"]').evaluate(el => el.getBoundingClientRect().top)
  player.expect(`${where}, not quite`, Math.abs(choicesTopAfter - choicesTopBefore) < 1, 'the choices should not move when the blocks appear')
  // A right choice: the ? becomes the change coin.
  await player.click(`[data-choice-index="${rightChoice}"]`)
  await player.check(`${where}, right`)
  player.expect(`${where}, right`, await page.locator('[data-sum-result="unknown"]').count() === 0 && same(await moneyOn(page, '.sum'), [`${moneyKind(step.wallet)}:${step.wallet}`, `coin:${left}`]), `the ? should become a ₹${left} coin`)
  player.expect(`${where}, right`, (await guideText(player)) === fill(step.ok), 'the guide should explain the answer')
  player.expect(`${where}, right`, (await player.text('[data-zone="button"]')) === strings.pay, `the gold button should say ${strings.pay}`)
  // Pay: with motion on, tap twice at once: it posts once.
  const stars = await page.locator('[aria-label$="stars"]').getAttribute('aria-label')
  const clickedAt = Date.now()
  if (player.options.motion) await page.evaluate(() => { const button = document.querySelector('[data-primary]'); button.click(); button.click() })
  else await page.locator('[data-primary]').click()
  if (player.options.motion) await sampleTravel(player, name)
  await page.waitForSelector('[data-screen="pay"][data-phase="paid"]', { timeout: 5000 })
  const took = Date.now() - clickedAt
  if (player.options.motion) player.expect(where, took >= 600 && took <= 1400, `the Pay travel took ${took}ms (about 600 to 900ms expected, plus the click)`)
  else player.expect(where, took < 1500, `with reduced motion Pay should be instant (took ${took}ms)`)
  if (player.options.motion) { await settle(page); player.expect(where, await page.locator('.fly-clone').count() === 0, 'the flying note should be gone when the travel ends') }

  // After Pay: the cards, the sum and the choices are gone. Two equal cards show the result.
  await player.check(`${where}, paid`)
  player.expect(`${where}, paid`, (await questionText(player)) === fill(step.result), 'the question should become the result line')
  player.expect(`${where}, paid`, (await guideText(player)) === fill(step.paidGuide), 'the guide should say where the money went')
  player.expect(`${where}, paid`, (await player.text('[data-zone="button"]')) === strings.compare, `the gold button should say ${strings.compare}`)
  player.expect(`${where}, paid`, await page.locator('.pick-card, .sum, .row3, .blocks, .cards, .tile').count() === 0, 'the cards, the sum, the choices and the blocks should be gone')
  const result = await page.locator('.result-card').evaluateAll(list => list.map(card => ({ label: card.querySelector('.card-label')?.textContent, price: card.querySelector('.price-tag')?.textContent, bag: Boolean(card.querySelector('.card-art img, .card-art svg')), stall: card.querySelector('.card-art svg')?.getAttribute('data-stall'), item: Boolean(card.querySelector('.bag-item img')), money: [...card.querySelectorAll('[data-money]')].map(el => `${el.getAttribute('data-money')}:${el.getAttribute('data-value')}`) })))
  player.expect(`${where}, paid`, same(result, [{ label: strings.stall, price: `₹${price}`, bag: true, stall: item.stall, item: false, money: [] }, { label: strings.you, price: undefined, bag: true, stall: undefined, item: true, money: [`coin:${left}`] }]), `two cards: the stall with ₹${price}, and you with the bag, the item and a ₹${left} coin (found ${JSON.stringify(result)})`)
  await checkAligned(player, `${where}, paid`, { cards: '.result-card', parts: ['.card-label', '.card-art'] })
  player.expect(`${where}, paid`, (await page.locator('[aria-label$="stars"]').getAttribute('aria-label')) === `${Number.parseInt(stars, 10) + 1} stars`, `Pay should post once (${stars} before)`)
  await player.primary(strings.compare)
}

async function playCompare(player, step, pay, branch, name) {
  const { page } = player
  const where = `${name}, compare`
  await player.check(where)
  player.expect(where, (await questionText(player)) === norm(step.heading), `the question should be "${step.heading}"`)
  player.expect(where, (await guideText(player)) === norm(step.compareLine), 'the compare line should be in the guide row')
  player.expect(where, (await player.text('[data-zone="button"]')) === strings.nextStep, `the gold button should say ${strings.nextStep}`)
  const outcomes = await page.locator('.outcome').evaluateAll(list => list.map(card => ({ item: Boolean(card.querySelector('.pick-pic')), pay: card.querySelector('.outcome-label')?.textContent, coin: card.querySelector('[data-money="coin"]')?.getAttribute('data-value'), left: card.querySelector('.outcome-amount')?.textContent, pick: card.querySelector('.pick-pill')?.textContent })))
  const wanted = pay.items.map((item, k) => {
    const values = { price: item.price, left: pay.wallet - item.price }
    return { item: true, pay: norm(fillPlaceholders(step.payText, values)), coin: String(values.left), left: norm(fillPlaceholders(step.leftText, values)), pick: k === branch ? step.pickLabel : undefined }
  })
  player.expect(where, same(outcomes.map(card => ({ ...card, pay: norm(card.pay), left: norm(card.left) })), wanted), `each card should show the item, Pay, the change coin and what is left (found ${JSON.stringify(outcomes)})`)
  await checkAligned(player, where, { cards: '.outcome', parts: ['.pick-pic', '.outcome-label', '[data-money]', '.outcome-amount'] })
  await player.primary(strings.nextStep)
}

async function playGame(player, url) {
  const { page } = player
  const steps = game.steps
  const pay = steps.find(step => stepType(step) === 'pay')
  await player.open(url)
  await player.check('intro')
  const branches = pay ? pay.items.map((_, k) => k) : [0]
  for (const branch of branches) {
    const name = pay ? `branch ${branch + 1} (${pay.items[branch].label})` : 'game'
    await player.primary(strings.play)
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i], type = stepType(step), where = `${name}, step ${i + 1} (${type})`
      if (type === 'scene') await playScene(player, step, where, isFirstScene(steps, i))
      else if (type === 'learn') await playLearn(player, step, where)
      else if (type === 'question') await playQuestion(player, step, where)
      else if (type === 'pay') await playPay(player, step, branch, name)
      else await playCompare(player, step, pay, branch, name)
    }
    await player.check(`${name}, end`)
    if (branch < branches.length - 1) await player.primary(strings.replay)
  }
  // Nothing is saved mid-game: a refresh and the close button return to the intro, and only "completed" is stored.
  const stored = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => !key.includes('audio'))))
  player.expect('storage', Object.keys(stored).length === 1 && /done/.test(Object.keys(stored)[0]) && Object.values(stored)[0] === '1', `only the completed flag should be stored (found ${JSON.stringify(stored)})`)
  await player.primary(strings.replay)
  await player.primary(strings.play)
  await player.primary()
  await player.page.reload()
  await player.page.waitForSelector('[data-screen="intro"]')
  await player.check('after a refresh')
  await player.primary(strings.play)
  await player.click('[aria-label="Close"]')
  await player.page.waitForSelector('[data-screen="intro"]')
  await player.check('after close')
}

// Samples the Pay travel mid-flight: the ₹10 note is a flying copy that moves toward the stall and is gone when the travel ends.
async function sampleTravel(player, name) {
  const seen = await player.page.evaluate(async () => {
    const at = () => { const note = document.querySelector('.fly-clone'); if (!note) return null; const r = note.getBoundingClientRect(); return { x: r.x, y: r.y, value: note.getAttribute('data-value') } }
    await new Promise(resolve => setTimeout(resolve, 40))
    const first = at()
    await new Promise(resolve => setTimeout(resolve, 160))
    return { first, second: at() }
  })
  player.expect(`${name}, pay`, seen.first !== null && seen.first.value === '10' && seen.second !== null && (seen.first.x !== seen.second.x || seen.first.y !== seen.second.y), 'the ₹10 note should be travelling to the stall shortly after Pay')
}

// ---------- The fixture: every step type and question kind ----------
async function playFixture(player, url) {
  const { page } = player
  await player.open(url)
  await player.check('intro')
  await player.primary('Play')
  const steps = fixtureGame.steps
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i], type = stepType(step), where = `step ${i + 1} (${type}${step.kind ? ` ${step.kind}` : ''})`
    if (type === 'scene' || type === 'learn') { await player.check(where); await player.primary(); continue }
    if (type === 'question') {
      await player.check(where)
      const right = step.right[0], wrong = step.opts.findIndex((_, k) => !step.right.includes(k))
      if (step.retry || i === 5) { await player.click(`[data-answer-index="${wrong}"]`); await player.check(`${where}, not quite`) }
      if (!step.retry && i === 5) { await player.primary(); continue }
      await player.click(`[data-answer-index="${right}"]`)
      await player.check(`${where}, right`)
      await player.primary()
      continue
    }
    if (type === 'pay') {
      await player.check(where)
      await player.click('[data-answer-index="0"]')
      await player.click('[data-answer-index="1"]')
      await player.check(`${where}, picked`)
      await player.click('[data-choice-index="1"]')
      await player.check(`${where}, not quite`)
      await player.click('[data-choice-index="0"]')
      await player.check(`${where}, right`)
      await player.primary('Pay')
      await page.waitForSelector('[data-screen="pay"][data-phase="paid"]', { timeout: 5000 })
      await player.check(`${where}, paid`)
      await player.primary('Compare')
      continue
    }
    await player.check(where)
    await player.primary('Next')
  }
  await player.check('end')
}

// ---------- Run ----------
const browser = await launch()
const jobs = []
function job(label, play, url, size, { motion = false, insets = null, strictProgress = false } = {}) {
  jobs.push((async () => {
    const context = await browser.newContext({ viewport: { width: size.w, height: size.h }, reducedMotion: motion ? 'no-preference' : 'reduce', deviceScaleFactor: 1 })
    await context.addInitScript(() => { window.__CURIOTELL_TEST__ = true }) // switches the 400ms tap guard off
    if (insets) await context.addInitScript(({ top, bottom }) => { document.addEventListener('DOMContentLoaded', () => { const style = document.createElement('style'); style.textContent = `:root{--sat:${top}px !important;--sab:${bottom}px !important}`; document.head.append(style) }) }, insets)
    const page = await context.newPage()
    const player = new Player(page, label, { motion, insets, strictProgress })
    try { await play(player, url) } catch (error) { player.fail('run', String(error?.message ?? error).split('\n')[0]) }
    await context.close()
    return player.finish()
  })())
}
for (const size of SIZES) {
  job(`game ${size.w}x${size.h}`, playGame, urls.game, size, { strictProgress: true })
  job(`fixture ${size.w}x${size.h}`, playFixture, urls.fixture, size)
}
job('game 360x640, motion on', playGame, urls.game, SIZES[0], { motion: true, strictProgress: true })
job('game 390x844, notch insets', playGame, urls.game, SIZES[1], { insets: NOTCH, strictProgress: true })
job('fixture 390x844, notch insets', playFixture, urls.fixture, SIZES[1], { insets: NOTCH })

const results = await Promise.all(jobs)
await browser.close()
server.close()

console.log('\ncheck:play results')
console.table(results.map(result => ({ run: result.label, 'screens measured': result.screens, problems: result.problems.length, result: result.problems.length ? 'FAIL' : 'pass' })))
const all = results.flatMap(result => result.problems)
const seconds = ((Date.now() - started) / 1000).toFixed(1)
if (all.length) {
  const shown = [...new Set(all)]
  console.error(`\n${shown.length} problem${shown.length === 1 ? '' : 's'}:`)
  for (const message of shown.slice(0, 60)) console.error(` - ${message}`)
  if (shown.length > 60) console.error(` ... and ${shown.length - 60} more`)
  console.error(`\ncheck:play failed in ${seconds}s.`)
  process.exit(1)
}
console.log(`check:play passed in ${seconds}s. ${results.reduce((sum, result) => sum + result.screens, 0)} screens measured, no problems.`)
