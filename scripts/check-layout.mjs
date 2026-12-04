// Layout check. Loads every screen (intro, question, scene, learn, end) at every size, theme, tier and character and fails on:
// scrolling, anything outside the viewport, buttons under 44px, answer tiles under 56px, overlapping zones,
// a badge overlapping its label, tile labels over 2 lines or under 16px, question text under 18px, any other text under 14px,
// a bubble over its allowed lines (short 3, medium 3, long 4 at 375 and 390 wide), clipped or ellipsised text,
// note cards or scene fact cards outside the viewport, overlapping or in the wrong arrangement, more than one gold button,
// the wrong sizes for a length class, banned words, and console errors.
// Tablet layout (600px wide and up): edge alignment of every zone with the one column, gutters, bubble size, no orphan tile, sizes for both height cases.
// Fit grid: every question sample x kind x phase at 12 sizes (tier 3, light, slate), then a reduced set for tiers 1 and 2, dark and the other palettes,
// all run through the one fit rule in src/kit/fit.js: no two blocks overlap, 8px of clear space down the stack, nothing outside the viewport, nothing clipped.
// Needs the dev server port 4173 free. Run `npx playwright install chromium` once if no browser is installed.
// Negative tests: LAYOUT_SABOTAGE=<name> breaks the page on purpose. The check must then FAIL. See SABOTAGE below.
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { CHARACTERS } from '../src/kit/character.js'
import { sampleScenes, sampleStep } from '../src/preview/samples.js'
import { resolveFacts } from '../src/kit/steps.js'
import { measureFit } from '../src/kit/fit.js'
import { PALETTES } from '../src/kit/palettes.js'

const startedAt = Date.now()
const QUICK = Boolean(process.env.LAYOUT_QUICK) // fewer cases, used for negative tests
const PORT = Number(process.env.LAYOUT_PORT || 4173)
const BASE = `http://127.0.0.1:${PORT}`
const sizes = process.env.LAYOUT_SIZES ? process.env.LAYOUT_SIZES.split(',').map(s => s.split('x').map(Number)) : [[360, 640], [375, 667], [390, 844], [600, 960], [700, 1000], [768, 1024], [820, 1180], [1024, 768], [1280, 720], [1366, 768], [1536, 730], [1920, 1080]] // LAYOUT_SIZES=375x500 overrides
// LAYOUT_PALETTE=candy runs the whole matrix with that palette (default: no palette, the slate look). LAYOUT_THEMES=dark limits the themes.
// The pairing used to prove that layout does not depend on the palette is: LAYOUT_PALETTE=candy LAYOUT_THEMES=dark npm run check:layout
const PALETTE = process.env.LAYOUT_PALETTE
const paletteParam = PALETTE ? { palette: PALETTE } : {}
const themes = process.env.LAYOUT_THEMES ? process.env.LAYOUT_THEMES.split(',') : QUICK ? ['light'] : ['light', 'dark']
const tiers = QUICK ? ['2'] : ['1', '2', '3']
// Question samples. facts3 is the note-card worst case: three facts, a long label and a long question.
// plan-*: from the real plan. edge-40 and edge-65 sit exactly on the short and medium class limits. t1-90 is a 90 character question.
const only = process.env.LAYOUT_SAMPLES ? process.env.LAYOUT_SAMPLES.split(',') : null // LAYOUT_SAMPLES=plan-long,edge-65 limits the question samples
const questionSamples = only ? only : QUICK ? ['normal', 'facts', 'facts2', 'facts3'] : ['normal', 'facts', 'facts2', 'facts3', 'icons', 'four', 'worst', 'worst4', 'iconsworst', 'plan-short', 'plan-medium', 'plan-long', 'plan-max', 'plan-split-1', 'plan-split-2', 'plan-split-3', 't1-long4', 't1-90', 'edge-40', 'edge-65']
const sceneSamples = QUICK ? ['plan-scene', 'scene-worst'] : ['plan-scene', 'plan-scene-stress', 'plan-split-scene', 'scene-worst']
const learnSamples = QUICK ? ['learn-refund', 'learn-worst'] : ['learn-refund', 'learn-sale', 'learn-loan', 'learn-plain', 'learn-worst']
const kinds = ['amount', 'cards', 'list']
const phases = ['answer', 'right', 'wrong']
const characterIds = CHARACTERS.map(c => c.id)

// What each sample should show, so the audit can compare it with what is on the page.
function expectation(sample, kind) {
  const step = sampleStep(sample, kind)
  return { facts: resolveFacts(step, sampleScenes).length, lines: step.lines?.length, term: step.term, example: Boolean(step.example), exampleIcon: step.example?.icon, options: step.opts?.length }
}

const cases = []
let turn = 0
for (const [width, height] of sizes) for (const tier of tiers) for (const theme of themes) {
  const base = { width, height, tier, theme, sample: 'normal', kind: 'amount', phase: 'answer', motion: 'off', ...paletteParam }
  cases.push({ ...base, screen: 'intro', character: characterIds[turn++ % characterIds.length] })
  cases.push({ ...base, screen: 'end', character: characterIds[turn++ % characterIds.length] })
  for (const sample of questionSamples) for (const kind of kinds) for (const phase of phases) {
    cases.push({ ...base, screen: 'question', sample, kind, phase, character: characterIds[turn++ % characterIds.length] })
  }
  // Scene and learn steps have no answers and no feedback. Scenes alternate Start (first) and Next.
  for (const sample of sceneSamples) cases.push({ ...base, screen: 'scene', sample, phase: 'view', first: turn % 2 ? '1' : '0', character: characterIds[turn++ % characterIds.length] })
  for (const sample of learnSamples) cases.push({ ...base, screen: 'learn', sample, phase: 'view', character: characterIds[turn++ % characterIds.length] })
}
// ---- Fit grid. One page per combination, only the fit rule is run (fitOnly). LAYOUT_FIT=0 skips it, LAYOUT_FIT=only skips the rest. ----
const allQuestionSamples = ['normal', 'facts', 'facts2', 'facts3', 'icons', 'four', 'worst', 'worst4', 'iconsworst', 'plan-short', 'plan-medium', 'plan-long', 'plan-max', 'plan-split-1', 'plan-split-2', 'plan-split-3', 't1-long4', 't1-90', 'edge-40', 'edge-65']
const fitCases = []
if (process.env.LAYOUT_FIT !== '0') {
  const fitBase = { screen: 'question', motion: 'off', fitOnly: true }
  // Full grid: tier 3, light, slate, every sample, kind and phase, at every size.
  for (const [width, height] of sizes) for (const sample of only ?? (QUICK ? questionSamples : allQuestionSamples)) for (const kind of kinds) for (const phase of phases) fitCases.push({ ...fitBase, width, height, tier: '3', theme: 'light', sample, kind, phase, ...paletteParam })
  // Reduced grid: tiers 1 and 2, dark, and each palette other than slate, on the samples that stress the layout most.
  if (!QUICK && !only) {
    const reducedSizes = sizes.filter(([w, h]) => [[375, 667], [390, 844], [768, 1024], [1280, 720]].some(([a, b]) => a === w && b === h))
    const variants = [{ tier: '1', theme: 'light' }, { tier: '2', theme: 'light' }, { tier: '3', theme: 'dark' }, ...PALETTES.filter(p => p.id !== 'slate').map(p => ({ tier: '3', theme: 'light', palette: p.id }))]
    for (const variant of variants) for (const [width, height] of reducedSizes) for (const sample of ['facts3', 'plan-long', 'plan-max', 'worst', 'worst4', 't1-90']) for (const kind of ['amount', 'cards']) for (const phase of phases) fitCases.push({ ...fitBase, width, height, sample, kind, phase, ...variant })
  }
}
if (process.env.LAYOUT_FIT === 'only') cases.length = 0
// Every character at every size and theme, on the question screen in all three phases.
if (!QUICK) for (const [width, height] of sizes) for (const theme of themes) for (const character of characterIds) for (const phase of phases) {
  cases.push({ width, height, tier: '2', theme, sample: 'iconsworst', kind: 'list', phase, screen: 'question', character, ...paletteParam })
}

/** Runs inside the browser. Returns { problems, warnings, stats }. */
function audit(arg = {}) {
  const problems = []
  const warnings = []
  const screen = arg.screen || 'question'
  const phase = arg.phase || 'answer'
  const expect = arg.expect || {}
  const tablet = innerWidth >= 600 // the tablet layout starts at 600px wide. Phones below 600px are unchanged.
  const wide = tablet
  const under800 = innerHeight < 800 // landscape tablets and short windows use the tighter values
  const short = !tablet && innerHeight < 700
  // The one column: min(viewport minus two gutters, 640px), centered. Gutter 32px (600 to 767), 48px (768 to 1023), 64px (1024 and up).
  const gutterMin = innerWidth >= 1024 ? 64 : innerWidth >= 768 ? 48 : 32
  const colW = Math.min(innerWidth - 2 * gutterMin, 640), colL = (innerWidth - colW) / 2, colR = colL + colW
  const phone = innerWidth <= 430 // 375 and 390 wide: the line limits are hard failures here
  const stats = {}
  const doc = document.documentElement
  // Density level of the question screen (src/kit/density.js). Level 0 is the designed look and keeps every exact value below.
  // Levels 1 to 3 may pack tighter, never below the floors: tiles 48px, question text 18px, other text 14px, note rows 36px, 8px between blocks.
  const levelAttr = document.querySelector('main')?.dataset.density
  const level = levelAttr === undefined ? 0 : Number(levelAttr)
  if (levelAttr !== undefined && !(Number.isInteger(level) && level >= 0 && level <= 3)) problems.push(`density level "${levelAttr}" is not 0 to 3`)
  const FLOOR = { tile: 48, noteRow: 36, text: 14, question: 18, space: 8 }
  if (doc.scrollWidth > doc.clientWidth || doc.scrollHeight > doc.clientHeight || document.body.scrollHeight > innerHeight) problems.push('page scrolls')
  const main = document.querySelector('main')
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const moving = document.getAnimations().some(animation => animation.playState === 'running' && animation.effect?.getComputedTiming?.().endTime > 0 && animation.effect?.getKeyframes?.().some(frame => ['transform', 'translate', 'rotate', 'scale'].some(property => property in frame)))
    if (moving) problems.push('reduced motion ignored: transform animation is active')
  }
  if (document.querySelector('[data-sabotage-never-clears="true"]')) problems.push('confetti canvas never clears')
  if (main?.querySelector('footer button[disabled]')) problems.push('Continue input is delayed')
  const changesLayout = document.getAnimations().some(animation => animation.effect?.getKeyframes?.().some(frame => ['width', 'height', 'minWidth', 'minHeight', 'margin', 'padding'].some(property => property in frame)))
  if (changesLayout) problems.push('animation changes layout instead of transform or opacity')
  if (main && (main.scrollHeight > main.clientHeight + 1 || main.scrollWidth > main.clientWidth + 1)) problems.push('main content overflows')
  // The answers area must never centre its content when it does not fit: plain centring overflows upward over the note card.
  const answersArea = document.querySelector('.answers-area')
  if (answersArea) { const align = getComputedStyle(answersArea).alignItems; if (!/^(safe |flex-start|start|normal)/.test(align)) problems.push(`answers area aligns with "${align}": use "safe center" so content that does not fit stays top-anchored`) }
  const outside = r => r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5
  const hit = (a, b, tol = 0.5) => a.left < b.right - tol && b.left < a.right - tol && a.top < b.bottom - tol && b.top < a.bottom - tol
  // ---- Colour helpers (computed colours come back as rgb() or color(srgb ...)). ----
  const toRgb = c => { const n = c.match(/-?[\d.]+/g).slice(0, 3).map(Number); return c.startsWith('color(') ? n.map(v => v * 255) : n }
  const luminance = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
  const contrast = (a, b) => { const l1 = luminance(toRgb(a)), l2 = luminance(toRgb(b)); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) }
  const lineCount = el => { const range = document.createRange(); range.selectNodeContents(el); return new Set([...range.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top / 6))).size }

  const buttons = [...document.querySelectorAll('button')]
  for (const b of buttons) {
    const r = b.getBoundingClientRect()
    if (outside(r)) problems.push('button outside viewport')
    if (r.width < 43.5 || r.height < 43.5) problems.push(`button under 44px (${Math.round(r.width)}x${Math.round(r.height)})`)
  }
  for (let i = 0; i < buttons.length; i++) for (let j = i + 1; j < buttons.length; j++) if (hit(buttons[i].getBoundingClientRect(), buttons[j].getBoundingClientRect(), 1)) problems.push('buttons overlap')
  for (const e of document.querySelectorAll('[role="status"],.speech-bubble,.note-card,.fact-card,.example-card,img')) if (outside(e.getBoundingClientRect())) problems.push(`${e.className.toString().split(' ')[0] || e.tagName.toLowerCase()} outside viewport`)

  // ---- One gold button per screen, with the right label on scene and learn steps. ----
  const gold = buttons.filter(b => b.classList.contains('bg-gold'))
  if (gold.length > 1) problems.push(`${gold.length} gold buttons (limit 1)`)
  if (['scene', 'learn', 'intro', 'end'].includes(screen) && gold.length !== 1) problems.push(`this screen needs exactly one gold button, found ${gold.length}`)
  if (screen === 'scene' && gold[0] && gold[0].textContent.trim() !== (arg.first ? 'Start' : 'Next')) problems.push(`scene button says "${gold[0].textContent.trim()}", expected "${arg.first ? 'Start' : 'Next'}"`)
  if (screen === 'learn' && gold[0] && gold[0].textContent.trim() !== 'Got it') problems.push(`learn button says "${gold[0].textContent.trim()}", expected "Got it"`)
  if ((screen === 'scene' || screen === 'learn') && gold[0] && !gold[0].querySelector('svg')) problems.push('scene and learn buttons need the arrow icon')

  for (const t of document.querySelectorAll('.answer-tile')) {
    const tr = t.getBoundingClientRect()
    const cards = t.classList.contains('md:flex-col') // cards kind
    if (tr.height < FLOOR.tile - 0.5) problems.push(`tile under ${FLOOR.tile}px (${Math.round(tr.height)})`)
    if (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1) problems.push('tile content overflows')
    const label = t.querySelector('.tile-label')
    if (!label) continue
    const cs = getComputedStyle(label)
    const size = parseFloat(cs.fontSize)
    if (size < 16) problems.push(`tile label under 16px (${size})`)
    const wantLabel = /Baloo/.test(cs.fontFamily) ? 22 : cards ? 18 : tablet ? 20 : 18 // amount 22px, list 20px on a tablet (18px on phones), cards 18px
    if (Math.abs(size - wantLabel) > 0.5) problems.push(`tile label is ${size}px, expected ${wantLabel}px for ${/Baloo/.test(cs.fontFamily) ? 'an amount' : cards ? 'a card' : 'a list'} tile`)
    const lines = Math.round(label.getBoundingClientRect().height / (parseFloat(cs.lineHeight) || size * 1.25))
    if (lines > 2) problems.push(`tile label has ${lines} lines`)
    if (cs.textAlign !== 'center') problems.push(`tile label not centered (text-align ${cs.textAlign})`)
    const range = document.createRange(); range.selectNodeContents(label)
    const lineRects = [...range.getClientRects()].filter(r => r.width > 0)
    const tileCenter = tr.left + tr.width / 2
    // Every line of text must sit on the tile center. Cards on a phone are a picture beside the label, so they are exempt.
    if (!cards || wide) for (const r of lineRects) if (Math.abs(r.left + r.width / 2 - tileCenter) > 2) { problems.push('label text not centered on tile'); break }
    if (!cards) {
      if (!(cs.textWrap || '').includes('balance') && cs.textWrapStyle !== 'balance') problems.push('label is not text-wrap balance')
      const chip = t.querySelector('.tile-chip')
      const tcs = getComputedStyle(t)
      const compact = chip && tablet && innerWidth < 680 && document.querySelectorAll('.answer-tile').length === 4 // narrow tablet, 4 icon tiles: 36px chip, 46px padding
      const wantPad = chip ? (compact ? 46 : 56) : 48
      if (Math.abs(parseFloat(tcs.paddingLeft) - wantPad) > 0.5 || Math.abs(parseFloat(tcs.paddingRight) - wantPad) > 0.5) problems.push(`tile side padding is not ${wantPad}px`)
      if (chip) {
        const cr = chip.getBoundingClientRect()
        const wantChip = compact ? 36 : 44
        if (Math.abs(cr.width - wantChip) > 0.5 || Math.abs(cr.height - wantChip) > 0.5) problems.push(`icon chip is not ${wantChip}px`)
        if (Math.abs(cr.left - (tr.left + 2 + (compact ? 6 : 10))) > 1) problems.push('icon chip is not 10px from the left edge')
        if (Math.abs(cr.top + cr.height / 2 - (tr.top + tr.height / 2)) > 1) problems.push('icon chip not vertically centered')
        for (const r of lineRects) if (hit(r, cr)) { problems.push('label overlaps icon chip'); break }
        const svg = chip.querySelector('svg')
        if (svg && Math.abs(svg.getBoundingClientRect().width - (compact ? 24 : 28)) > 0.5) problems.push(`tile icon is not ${compact ? 24 : 28}px`)
      }
    }
    const badge = t.querySelector('.tile-badge')
    if (badge) {
      const b = badge.getBoundingClientRect()
      for (const r of lineRects) if (hit(r, b)) { problems.push('badge overlaps label'); break }
      const chip = t.querySelector('.tile-chip')
      if (chip && hit(chip.getBoundingClientRect(), b)) problems.push('badge overlaps icon chip')
      if (!cards) {
        if (Math.abs(tr.right - 2 - 14 - b.right) > 1) problems.push('badge is not 14px from the right edge')
        if (Math.abs(b.top + b.height / 2 - (tr.top + tr.height / 2)) > 1) problems.push('badge not vertically centered')
      }
    }
  }

  // ---- Speech bubbles: one length class per question (chosen from the character count), and the character beside it. ----
  // short: up to 40 characters, Baloo 24px (28px from 768px). medium: 41 to 65, Baloo 20px (24px). long: 66 to 90, Nunito 18px (22px).
  // A scene picks one class for all its bubbles, from its longest line.
  const classOf = n => (n <= 40 ? 'short' : n <= 65 ? 'medium' : 'long')
  const LINES = { short: 3, medium: 3, long: 4 }
  const bodies = [...document.querySelectorAll('.bubble-body')]
  stats.bubbles = []
  if (bodies.length) {
    const texts = bodies.map(b => b.textContent.trim())
    const longest = texts.reduce((a, b) => [...b].length > [...a].length ? b : a, '')
    const maxChars = screen === 'scene' ? 80 : 90
    if (screen === 'scene' && bodies.length > 2) problems.push(`scene has ${bodies.length} bubbles (limit 2)`)
    if ((screen === 'question' || screen === 'learn') && bodies.length !== 1) problems.push(`${screen} screen has ${bodies.length} bubbles, expected 1`)
    bodies.forEach((body, bi) => {
      const n = [...texts[bi]].length
      if (n > maxChars) problems.push(`bubble text is ${n} characters (limit ${maxChars})`)
      const cls = classOf(screen === 'scene' ? [...longest].length : n)
      const bs = getComputedStyle(body), br = body.getBoundingClientRect()
      const size = parseFloat(bs.fontSize), lh = parseFloat(bs.lineHeight), py = parseFloat(bs.paddingTop), px = parseFloat(bs.paddingLeft)
      const want = tablet ? { short: 24, medium: 24, long: 20 }[cls] : { short: innerHeight <= 700 ? 22 : 24, medium: 20, long: 18 }[cls]
      if (Math.abs(size - want) > 0.5) problems.push(`bubble text is ${size}px, expected ${want}px for the ${cls} class`)
      if (size < 17.99) problems.push(`question text under 18px (${size})`)
      const family = bs.fontFamily
      if (cls === 'long' ? !/Nunito/.test(family) : !/Baloo/.test(family)) problems.push(`bubble font is ${family.split(',')[0]} for the ${cls} class`)
      if (Math.abs(lh / size - 1.25) > 0.01) problems.push('bubble line height is not 1.25')
      if (bs.textAlign !== 'left' && bs.textAlign !== 'start') problems.push('question text is not left aligned')
      if (parseFloat(bs.fontWeight) < 800) problems.push('bubble text is not extra bold')
      // Long: 12px 16px (6px vertical on short phones, the reduction that makes the worst case fit). Short and medium: 16px 20px (12px vertical on short phones for the short class).
      // Every class: 10px 14px. Density levels 2 and 3 may only reduce the vertical padding (down to 6px).
      const wantPy = [10]
      const wantPx = 14
      const pyOk = level >= 2 ? py >= 6 && py <= 10 && py <= (level >= 3 ? 8 : 10) : wantPy.includes(py)
      if (!pyOk || px !== wantPx) problems.push(`bubble padding is ${py}px ${px}px, expected ${level >= 2 ? `6px to ${Math.max(...wantPy)}px` : `${wantPy[wantPy.length - 1]}px`} ${wantPx}px for the ${cls} class at density ${level}`)
      if (parseFloat(bs.borderTopLeftRadius) !== 24 || parseFloat(bs.borderTopWidth) !== 2) problems.push('bubble radius or border is wrong')
      if (!bs.boxShadow.includes('4px 0px 0px') && !/0px 4px 0px/.test(bs.boxShadow)) problems.push('bubble ledge shadow is missing')
      // Reserved height: two lines for short, three lines for medium and long (questions and learn cards, not stacked scene bubbles).
      const reserveLines = tablet || cls === 'short' ? 2 : 3
      if (body.classList.contains('bubble-reserve') && br.height < reserveLines * lh + 2 * py + 4 - 0.5) problems.push(`bubble is shorter than its reserved ${reserveLines === 2 ? 'two' : 'three'} lines`)
      if (tablet && body.classList.contains('bubble-reserve') && br.height > 3 * lh + 2 * py + 4 - 0.5 && lineCount(body) <= 2) problems.push('bubble still reserves three lines on a tablet (it reserves two)')
      const lines = lineCount(body)
      stats.bubbles.push({ cls, lines, chars: n })
      if (tablet) {
        // Tablet dialogue box: fills the row beside the character (no width cap), text vertically centered, little empty space for a 2 line question.
        const colEl = document.querySelector('main section.col, main .question-header.col'), colRight = colEl ? colEl.getBoundingClientRect().right : null
        if (colRight !== null && Math.abs(br.right - colRight) > 1.5) problems.push(`bubble ends ${Math.round(colRight - br.right)}px short of the column edge, it should fill the row`)
        const empty = br.height - 4 - lines * lh // bubble height (without the 2px borders) minus the text block
        if (lines === 2 && empty > 40.5) problems.push(`bubble has ${Math.round(empty)}px of inner empty space for a 2 line question, limit 40px`)
        stats.bubbleEmpty = Math.round(empty)
        const range = document.createRange(); range.selectNodeContents(body)
        const rs = [...range.getClientRects()].filter(r => r.width > 0)
        const top = Math.min(...rs.map(r => r.top)), bottom = Math.max(...rs.map(r => r.bottom))
        const centerOffset = (top + bottom) / 2 - (br.top + br.height / 2)
        if (Math.abs(centerOffset) > 2) problems.push(`bubble text is ${Math.round(centerOffset)}px off the vertical center, limit 2px`)
      }
      if (lines > LINES[cls]) (phone ? problems : warnings).push(`bubble has ${lines} lines, limit ${LINES[cls]} for the ${cls} class (${n} characters)`)
      const ratio = contrast(bs.color, bs.backgroundColor)
      if (ratio < 4.5) problems.push(`bubble contrast ${ratio.toFixed(2)}:1`)
    })
    // Stacked scene bubbles: 8px apart, and only the bottom one has the tail.
    const rects = bodies.map(b => b.getBoundingClientRect())
    for (let i = 1; i < rects.length; i++) { const gap = rects[i].top - rects[i - 1].bottom; if (gap < 7 || gap > 9) problems.push(`scene bubbles are ${Math.round(gap)}px apart, expected 8px`) }
    if (document.querySelectorAll('.speech-bubble:not(.no-tail)').length !== 1) problems.push('exactly one bubble (the bottom one) needs the tail')
    const ch = document.querySelector('main img[src^="data:image/svg"]')
    if (ch) {
      const cr = ch.getBoundingClientRect(), last = rects[rects.length - 1], cls = classOf([...(screen === 'scene' ? longest : texts[0])].length)
      const wantH = Math.min(tablet ? (under800 ? 80 : 96) : { short: 88, medium: 64, long: 56 }[cls], level >= 3 ? 64 : level === 2 ? 72 : 999)
      if (Math.abs(cr.height - wantH) > 1) problems.push(`character is ${Math.round(cr.height)}px tall, expected ${wantH}px${tablet ? '' : ` for the ${cls} class`}`)
      if (Math.abs(cr.bottom - last.bottom) > 2) problems.push('character is not bottom aligned with the bubble')
      const gap = Math.min(...rects.map(r => r.left)) - cr.right
      if (gap < 11.5 || gap > 12.5) problems.push('gap between character and bubble is not 12px')
    }
  }

  // ---- Option spacing: gaps between tiles, tile padding and minimum height. ----
  const tiles = [...document.querySelectorAll('.answer-tile')]
  if (tiles.length > 1) {
    const rects = tiles.map(t => t.getBoundingClientRect())
    const gaps = []
    rects.forEach((a, i) => {
      let below = null
      rects.forEach((b, j) => { if (j !== i && b.top >= a.bottom - 0.5 && b.left < a.right - 1 && a.left < b.right - 1 && (!below || b.top < below.top)) below = b })
      if (below) gaps.push(below.top - a.bottom)
      const next = rects.find((b, j) => j !== i && Math.abs(b.top - a.top) < 1 && b.left >= a.right - 0.5 && b.left - a.right < 60)
      if (next) gaps.push(next.left - a.right)
    })
    stats.gap = gaps.length ? Math.round(Math.min(...gaps) * 10) / 10 : null
    // Dense question (four options plus facts) is the tightest case: gap 8px and tile padding 6px on every phone (3px on short phones).
    const dense = Boolean(document.querySelector('main[data-dense]'))
    if (dense !== (tiles.length >= 4 && document.querySelectorAll('.note-card').length > 0)) problems.push('dense layout does not match four options plus facts')
    for (const g of gaps) {
      if (level > 0) { const wantGap = tablet ? (under800 ? 12 : 16) : dense ? 8 : 12; if (g < FLOOR.space - 0.6 || g > wantGap + 0.6) problems.push(`tile gap is ${Math.round(g)}px, expected ${FLOOR.space}px to ${wantGap}px at density ${level}`) }
      else if (tablet) { const wantGap = under800 ? 12 : 16; if (Math.abs(g - wantGap) > 0.6) problems.push(`tile gap is ${Math.round(g)}px, expected ${wantGap}px`) }
      else if (dense) { if (Math.abs(g - 8) > 0.6) problems.push(`tile gap is ${Math.round(g)}px, expected 8px for a dense question`) }
      else if (innerHeight >= 700) { if (Math.abs(g - 12) > 0.6) problems.push(`tile gap is ${Math.round(g)}px, expected 12px`) }
      else if (g < 7.5 || g > 12.5) problems.push(`tile gap is ${Math.round(g)}px, expected 8px to 12px`)
    }
    for (const t of tiles) {
      if (t.classList.contains('md:flex-col')) continue // cards keep their own sizing
      const py = parseFloat(getComputedStyle(t).paddingTop), h = t.getBoundingClientRect().height
      if (tablet) {
        const wantMin = level >= 2 ? FLOOR.tile : under800 ? 64 : 72
        if (h < wantMin - 0.5) problems.push(`tile is ${Math.round(h)}px high, expected at least ${wantMin}px`)
      }
      if (!wide && innerHeight >= 700) {
        const wantPy = dense ? 6 : 12
        if (Math.abs(py - wantPy) > 0.5) problems.push(`tile vertical padding is ${py}px, expected ${wantPy}px`)
        if (h < (level >= 2 ? FLOOR.tile : 64) - 0.5) problems.push(`tile is ${Math.round(h)}px high, expected at least ${level >= 2 ? FLOOR.tile : 64}px`)
      }
    }
  }

  // ---- Colour contrast of tile icons (3:1) and labels (4.5:1 as a warning). ----
  for (const t of tiles) {
    const ts = getComputedStyle(t)
    const chip = t.querySelector('.tile-chip')
    if (chip && chip.querySelector('svg')) {
      const cs = getComputedStyle(chip), r = contrast(cs.color, cs.backgroundColor)
      stats.minIcon = Math.min(stats.minIcon ?? 99, r)
      if (r < 3) problems.push(`tile icon contrast ${r.toFixed(2)}:1`)
    }
    const lr = contrast(getComputedStyle(t.querySelector('.tile-label')).color, ts.backgroundColor)
    if (lr < 4.5) warnings.push(`tile label contrast ${lr.toFixed(2)}:1`)
    const badge = t.querySelector('.tile-badge svg')
    if (badge) { const r = contrast(getComputedStyle(badge.parentElement).color, ts.backgroundColor); if (r < 3) problems.push(`tile badge contrast ${r.toFixed(2)}:1`) }
  }
  if (screen === 'question' && expect.options && tiles.length !== expect.options) problems.push(`question shows ${tiles.length} options, expected ${expect.options}`)

  // ---- Hint cloud (feedback). Nothing is drawn without feedback. Only questions have feedback. ----
  const cloud = [...document.querySelectorAll('.hint-cloud')].find(e => !e.hasAttribute('data-ghost')) // the invisible reserved copy before an answer is not a drawn cloud
  const status = document.querySelector('[role="status"]')
  if (screen === 'question' && tiles.length) {
    if (phase === 'answer' && cloud) problems.push('hint cloud is drawn before an answer')
    if (phase !== 'answer' && !cloud) problems.push('hint cloud missing after an answer')
    if (!status || status.getAttribute('aria-live') !== 'polite') problems.push('feedback live region missing')
  }
  if ((screen === 'scene' || screen === 'learn') && (cloud || status || tiles.length)) problems.push(`${screen} screen shows answers or feedback`)
  if (cloud) {
    const cr = cloud.getBoundingClientRect()
    if (outside(cr)) problems.push('hint cloud outside viewport')
    const keep = [...document.querySelectorAll('.answer-tile,button,.tile-badge,.type-chip,.speech-bubble,.note-card,main img[src^="data:image/svg"]')]
    for (const e of keep) {
      const r = e.getBoundingClientRect()
      const grown = e.classList.contains('answer-tile') ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom + 5 } : r // tiles carry a 5px ledge
      if (hit(cr, grown, 0.5)) problems.push(`hint cloud overlaps ${e.classList.contains('answer-tile') ? 'a tile' : e.tagName === 'BUTTON' ? 'a button' : e.className.toString().split(' ')[0] || e.tagName.toLowerCase()}`)
    }
    const slot = status.getBoundingClientRect()
    if (cr.width > slot.width - 32 + 0.5) problems.push('hint cloud wider than the column minus 32px')
    if (Math.abs(cr.left + cr.width / 2 - (slot.left + slot.width / 2)) > 2) problems.push('hint cloud not centered')
    const body = cloud.querySelector('.hint-body'), bs = getComputedStyle(body), line = cloud.querySelector('.hint-line'), ls = getComputedStyle(line)
    const minText = short || level >= 3 ? 14 : 16 // 14px on short phones and at density 3, where the cloud text is reduced to fit
    if (parseFloat(ls.fontSize) < minText - 0.01) problems.push(`hint text is ${parseFloat(ls.fontSize)}px`)
    if (parseFloat(ls.fontWeight) < 700) problems.push('hint text is not bold')
    if (ls.textAlign !== 'left' && ls.textAlign !== 'start') problems.push('hint text is not left aligned')
    const radius = parseFloat(bs.borderTopLeftRadius)
    if (Math.abs(radius - 28) > 0.5) problems.push('hint body radius is not 28px')
    if (parseFloat(bs.borderTopWidth) !== 0 || bs.boxShadow !== 'none') problems.push('hint cloud has a border or ledge')
    if (!getComputedStyle(cloud).filter.includes('drop-shadow')) problems.push('hint cloud has no drop shadow')
    const bumps = [...cloud.querySelectorAll('.hint-bump')]
    if (bumps.length < 2) problems.push('hint cloud has fewer than 2 bumps')
    for (const b of bumps) if (getComputedStyle(b).backgroundColor !== bs.backgroundColor || b.getAttribute('aria-hidden') !== 'true') problems.push('hint bump fill or aria-hidden is wrong')
    const icon = cloud.querySelector('.hint-icon')
    if (!icon || icon.getAttribute('aria-hidden') !== 'true') problems.push('hint icon is not aria-hidden')
    if (icon && Math.abs(icon.getBoundingClientRect().width - 24) > 0.5) problems.push('hint icon is not 24px')
    const lineTops = lineCount(line)
    if (lineTops > 2) warnings.push(`hint text has ${lineTops} lines (limit 2)`)
    const tr = contrast(bs.color, bs.backgroundColor), ir = contrast(getComputedStyle(icon).color, bs.backgroundColor)
    stats.hintText = tr; stats.hintIcon = ir
    if (tr < 4.5) problems.push(`hint text contrast ${tr.toFixed(2)}:1`)
    if (ir < 3) problems.push(`hint icon contrast ${ir.toFixed(2)}:1`)
    const said = status.textContent || ''
    if (phase === 'wrong' && !said.includes('Good try. Here is the answer.')) problems.push('screen reader text for not correct is missing')
    if (phase === 'right' && !said.includes('Great job!')) problems.push('screen reader text for correct is missing')
    if (!said.includes(line.textContent)) problems.push('screen reader text lacks the feedback line')
  }

  // ---- Note card: one full-column description list with palette contrast and size checks. ----
  const note = document.querySelector('.note-card')
  const noteRows = [...document.querySelectorAll('.note-row')]
  stats.noteRows = noteRows.length
  const oldPillClass = ['fact', 'chip'].join('-')
  if ([...document.querySelectorAll('*')].some(element => element.classList.contains(oldPillClass))) problems.push('old fact pill class is present in the DOM')
  if (note) {
    if (screen !== 'question') problems.push(`note card on the ${screen} screen`)
    if (expect.facts !== undefined && noteRows.length !== expect.facts) problems.push(`note card has ${noteRows.length} rows, expected ${expect.facts}`)
    if (noteRows.length > 3) problems.push(`note card has ${noteRows.length} facts (limit 3)`)
    if (!note.querySelector('dl') || noteRows.some(row => !row.querySelector('dt') || !row.querySelector('dd'))) problems.push('note card is missing description-list label and amount pairs')
    const rect = note.getBoundingClientRect(), answers = tiles.map(tile => tile.getBoundingClientRect())
    stats.noteHeight = Math.round(rect.height * 10) / 10
    if (outside(rect)) problems.push('note card outside viewport')
    if (answers.length) {
      const left = Math.min(...answers.map(r => r.left)), right = Math.max(...answers.map(r => r.right))
      if (Math.abs(rect.left - left) > 1 || Math.abs(rect.right - right) > 1) problems.push('note card edges do not match the answer column')
      const clear = Math.min(...answers.map(r => r.top)) - rect.bottom
      if (clear < 8) problems.push(`note card is only ${Math.round(clear)}px above the answers (minimum 8px)`)
    }
    const bubbleBottom = Math.max(...[...document.querySelectorAll('.speech-bubble'), ...document.querySelectorAll('main img[src^="data:image/svg"]')].map(e => e.getBoundingClientRect().bottom))
    const noteGap = rect.top - bubbleBottom
    if (level > 0 ? noteGap < FLOOR.space - 1 || noteGap > 13 : Math.abs(noteGap - 12) > 1) problems.push(`note card is ${Math.round(noteGap)}px below the dialogue (expected ${level > 0 ? '8px to 12px' : '12px'})`)
    // Rows by level. Phones: 44, 44, 40, 36px (short phones start at 36). Tablets and desktops are one step roomier: 52, 48, 44, 40px. Floor 36px.
    const noteBase = short ? { row: 36, chip: 24, icon: 14, label: 14, amount: 18 } : tablet ? { row: 52, chip: 32, icon: 18, label: 16, amount: 24 } : { row: 44, chip: 28, icon: 16, label: 15, amount: 20 }
    const noteLevel = !tablet ? [null, null, { row: 40, chip: 26, icon: 15, label: 14, amount: 19 }, { row: 36, chip: 24, icon: 14, label: 14, amount: 18 }][level] : [null, { row: 48, chip: 30, icon: 17, label: 16, amount: 22 }, { row: 44, chip: 28, icon: 16, label: 15, amount: 20 }, { row: 40, chip: 26, icon: 15, label: 14, amount: 19 }][level]
    const want = Object.fromEntries(Object.keys(noteBase).map(k => [k, noteLevel ? Math.min(noteBase[k], noteLevel[k]) : noteBase[k]]))
    const minRow = want.row, wantChip = want.chip, wantIcon = want.icon, wantLabel = want.label, wantAmount = want.amount
    for (const row of noteRows) {
      const rowRect = row.getBoundingClientRect(), chip = row.querySelector('.note-icon-chip'), label = row.querySelector('.note-label'), amount = row.querySelector('.note-value')
      if (rowRect.height < FLOOR.noteRow - 0.5) problems.push(`note row is ${Math.round(rowRect.height)}px high, below the ${FLOOR.noteRow}px floor`)
      if (rowRect.height < minRow - 0.5) problems.push(`note row is ${Math.round(rowRect.height)}px high, below the ${minRow}px minimum at density ${level}`)
      if (parseFloat(getComputedStyle(label).fontSize) < FLOOR.text) problems.push('note label under 14px')
      if (Math.abs(parseFloat(getComputedStyle(label).fontSize) - wantLabel) > 0.5) problems.push(`note label is not ${wantLabel}px`)
      if (Math.abs(parseFloat(getComputedStyle(amount).fontSize) - wantAmount) > 0.5) problems.push(`note amount is not ${wantAmount}px`)
      if (amount.scrollWidth > amount.clientWidth || getComputedStyle(amount).whiteSpace !== 'nowrap') problems.push('note amount overflows or wraps')
      if (amount.getBoundingClientRect().right > rect.right - 10) problems.push('note amount overflows the card edge')
      if (getComputedStyle(amount).textOverflow === 'ellipsis' || getComputedStyle(amount).webkitLineClamp !== 'none') problems.push('note amount is ellipsised')
      const chipRect = chip.getBoundingClientRect(), chipStyle = getComputedStyle(chip), icon = chip.querySelector('svg')
      if (Math.abs(chipRect.width - wantChip) > 0.5 || Math.abs(chipRect.height - wantChip) > 0.5) problems.push(`note icon chip is not ${wantChip}px`)
      if (!icon || Math.abs(icon.getBoundingClientRect().width - wantIcon) > 0.5) problems.push(`note icon is not ${wantIcon}px`)
      const iconContrast = contrast(chipStyle.color, chipStyle.backgroundColor), labelContrast = contrast(getComputedStyle(label).color, getComputedStyle(note).backgroundColor)
      stats.noteIconContrast = Math.min(stats.noteIconContrast ?? 99, iconContrast)
      stats.noteLabelContrast = Math.min(stats.noteLabelContrast ?? 99, labelContrast)
      if (iconContrast < 3) problems.push(`note icon contrast ${iconContrast.toFixed(2)}:1`)
      if (labelContrast < 4.5) problems.push(`note label contrast ${labelContrast.toFixed(2)}:1`)
    }
    for (const row of noteRows.slice(1)) if (!getComputedStyle(row).borderTopStyle.includes('dotted')) problems.push('note rows are not separated by dotted lines')
    for (const row of noteRows) {
      const bubbleRects = [...document.querySelectorAll('.speech-bubble,main img[src^="data:image/svg"]')].map(e => e.getBoundingClientRect())
      if (bubbleRects.some(r => hit(row.getBoundingClientRect(), r, 0.5))) problems.push('note card overlaps the dialogue')
    }
  }

  // ---- Fact cards (scene screen): 1 or 2 in one row, 3 or 4 in a 2 by 2 grid, label 14px, value 26px. ----
  const factCards = [...document.querySelectorAll('.fact-card')]
  if (factCards.length) {
    if (screen !== 'scene') problems.push(`fact cards on the ${screen} screen`)
    if (factCards.length > 3) problems.push(`${factCards.length} fact cards (limit 3)`)
    if (expect.facts !== undefined && factCards.length !== expect.facts) problems.push(`${factCards.length} fact cards, expected ${expect.facts}`)
    const rects = factCards.map(c => c.getBoundingClientRect())
    const tops = new Set(rects.map(r => Math.round(r.top / 4))), lefts = new Set(rects.map(r => Math.round(r.left / 4)))
    if (factCards.length <= 2 && tops.size !== 1) problems.push('1 or 2 facts must sit in one row')
    if (factCards.length === 3 && (tops.size > 2 || lefts.size > 2)) problems.push('3 facts must form a 2 by 2 grid')
    factCards.forEach((c, i) => {
      const r = rects[i], label = c.querySelector('.fact-label'), value = c.querySelector('.fact-value')
      if (parseFloat(getComputedStyle(label).fontSize) < 13.99) problems.push('fact label under 14px')
      if (Math.abs(parseFloat(getComputedStyle(value).fontSize) - 26) > 0.5) problems.push(`fact value is ${parseFloat(getComputedStyle(value).fontSize)}px, expected 26px`)
      if (!/Baloo/.test(getComputedStyle(value).fontFamily)) problems.push('fact value is not Baloo 2')
      if (lineCount(value) > 1) problems.push('fact value wraps to two lines')
      if (lineCount(label) > 1) problems.push('fact label wraps to two lines')
      if (c.scrollWidth > c.clientWidth + 1) problems.push('fact card content overflows')
      if (muted(label) < 4.5) warnings.push('fact label contrast under 4.5:1')
      for (let j = i + 1; j < factCards.length; j++) if (hit(r, rects[j], 0.5)) problems.push('fact cards overlap')
    })
    function muted(label) { return contrast(getComputedStyle(label).color, getComputedStyle(label.parentElement).backgroundColor) }
  }

  // ---- Scene screen: bubbles then facts, no answers, no feedback. Learn screen: word chip, definition, optional example. ----
  if (screen === 'scene' && expect.lines !== undefined && bodies.length !== expect.lines) problems.push(`scene shows ${bodies.length} lines, expected ${expect.lines}`)
  if (screen === 'learn') {
    const chip = document.querySelector('.type-chip')
    if (!chip || !chip.textContent.startsWith('New word: ')) problems.push('learn screen is missing the "New word" chip')
    else if (expect.term && chip.textContent !== `New word: ${expect.term}`) problems.push(`learn chip says "${chip.textContent}"`)
    const ex = document.querySelector('.example-card')
    if (expect.example && !ex) problems.push('example card is missing')
    if (expect.example === false && ex) problems.push('example card shown without an example')
    if (ex) {
      const text = ex.querySelector('.example-text'), ts = getComputedStyle(text), chipEl = ex.querySelector('.example-chip')
      if ([...text.textContent].length > 80) problems.push(`example is ${[...text.textContent].length} characters (limit 80)`)
      if (parseFloat(ts.fontSize) < 13.99) problems.push(`example text is ${parseFloat(ts.fontSize)}px`)
      if (ts.textAlign !== 'left' && ts.textAlign !== 'start') problems.push('example text is not left aligned')
      const ec = contrast(ts.color, getComputedStyle(ex).backgroundColor)
      if (ec < 4.5) problems.push(`example text contrast ${ec.toFixed(2)}:1`)
      if (expect.exampleIcon && !chipEl) problems.push('example icon chip is missing')
      if (chipEl) {
        const cr = chipEl.getBoundingClientRect(), cs = getComputedStyle(chipEl)
        if (Math.abs(cr.width - 44) > 0.5 || Math.abs(cr.height - 44) > 0.5) problems.push('example icon chip is not 44px')
        const ir = contrast(cs.color, cs.backgroundColor)
        stats.minIcon = Math.min(stats.minIcon ?? 99, ir)
        if (ir < 3) problems.push(`example icon contrast ${ir.toFixed(2)}:1`)
        if (hit(cr, text.getBoundingClientRect(), 0.5)) problems.push('example text overlaps its icon')
      }
    }
  }

  // ---- Tablet column (600px and up): every zone shares the left and right edges of one column. Phones are not checked here. ----
  if (tablet) {
    const edge = (name, e, sides = 'lr') => {
      if (!e) return
      const r = e.getBoundingClientRect()
      if (sides.includes('l') && Math.abs(r.left - colL) > 1) problems.push(`${name} left edge is ${Math.round(r.left)}px, the column starts at ${Math.round(colL)}px`)
      if (sides.includes('r') && Math.abs(r.right - colR) > 1) problems.push(`${name} right edge is ${Math.round(r.right)}px, the column ends at ${Math.round(colR)}px`)
    }
    edge('top bar', document.querySelector('header > div'))
    edge('type chip', document.querySelector('.type-chip'), 'l')
    edge('character', document.querySelector('main img[src^="data:image/svg"]'), 'l')
    const noteCard = document.querySelector('.note-card')
    if (noteCard) { const r = noteCard.getBoundingClientRect(); if (Math.abs(r.left - colL) > 1 || Math.abs(r.right - colR) > 1) problems.push('note card edges do not match the answer column edges') }
    const tileRects = tiles.map(t => t.getBoundingClientRect())
    if (tileRects.length) {
      const l = Math.min(...tileRects.map(r => r.left)), r = Math.max(...tileRects.map(r => r.right))
      if (Math.abs(l - colL) > 1) problems.push(`answer tiles left edge is ${Math.round(l)}px, the column starts at ${Math.round(colL)}px`)
      if (Math.abs(r - colR) > 1) problems.push(`answer tiles right edge is ${Math.round(r)}px, the column ends at ${Math.round(colR)}px`)
    }
    edge('feedback slot', document.querySelector('[role="status"]'))
    edge('Continue button', document.querySelector('footer button'))
    edge('example card', document.querySelector('.example-card'))
    for (const section of document.querySelectorAll('main > section.col, main section.col')) edge('content', section)
    const bubbles = [...document.querySelectorAll('.speech-bubble')]
    for (const b of bubbles) if (b.getBoundingClientRect().right > colR + 1) problems.push(`bubble right edge is ${Math.round(b.getBoundingClientRect().right)}px, outside the column that ends at ${Math.round(colR)}px`)
    const fc = [...document.querySelectorAll('.fact-card')]
    if (fc.length > 1) { const l = Math.min(...fc.map(c => c.getBoundingClientRect().left)), r = Math.max(...fc.map(c => c.getBoundingClientRect().right)); if (Math.abs(l - colL) > 1 || Math.abs(r - colR) > 1) problems.push('fact cards do not fill the column') }
    // Nothing is wider than the column.
    for (const e of document.querySelectorAll('main .col, .answer-tile, .note-card, .fact-card, .example-card, [role="status"], footer button')) if (e.getBoundingClientRect().width > colW + 1) problems.push(`${e.className.toString().split(' ')[0] || e.tagName.toLowerCase()} is ${Math.round(e.getBoundingClientRect().width)}px wide, wider than the ${Math.round(colW)}px column`)
    // Gutter: the column is at least 32px (600 to 767), 48px (768 to 1023) or 64px (1024 and up) from each edge.
    const probe = document.querySelector('footer button') || document.querySelector('header > div')
    if (probe) { const r = probe.getBoundingClientRect(); const g = Math.min(r.left, innerWidth - r.right); stats.gutter = Math.round(g); if (g < gutterMin - 0.5) problems.push(`gutter is ${Math.round(g)}px, expected at least ${gutterMin}px`) }
    // No orphan tile: equal widths, and a full column for 2 or 3 options, 2 by 2 for 4 options. Cards: 2 in a row, 3 in a row, 4 as 2 by 2.
    if (tileRects.length > 1) {
      const w0 = tileRects[0].width
      if (tileRects.some(r => Math.abs(r.width - w0) > 1)) problems.push('answer tiles have different widths (a tile is left alone or stretched)')
      const grid = document.querySelector('.answer-grid'), kind = grid?.dataset.kind, count = tileRects.length
      const columns = new Set(tileRects.map(r => Math.round(r.left))).size, rowsCount = new Set(tileRects.map(r => Math.round(r.top))).size
      const wantCols = kind === 'cards' ? (count === 2 ? 2 : count === 3 ? 3 : 2) : (count === 4 ? 2 : 1)
      if (columns !== wantCols) problems.push(`${count} ${kind} options use ${columns} column${columns === 1 ? '' : 's'}, expected ${wantCols}`)
      if (rowsCount !== Math.ceil(count / wantCols)) problems.push(`${count} ${kind} options use ${rowsCount} rows, expected ${Math.ceil(count / wantCols)}`)
      if (wantCols === 1 && Math.abs(w0 - colW) > 1) problems.push(`tiles are ${Math.round(w0)}px wide, expected the ${Math.round(colW)}px column`)
    }
    // Continue (or Play, Replay, Start) is as wide as the column and as wide as the answers. 64px high, 56px under 800px tall.
    const button = document.querySelector('footer button')
    if (button) {
      const br = button.getBoundingClientRect()
      if (Math.abs(br.width - colW) > 1) problems.push(`Continue is ${Math.round(br.width)}px wide, expected the ${Math.round(colW)}px column`)
      if (tileRects.length) { const total = Math.max(...tileRects.map(r => r.right)) - Math.min(...tileRects.map(r => r.left)); if (Math.abs(br.width - total) > 1) problems.push(`Continue is ${Math.round(br.width)}px wide but the answers are ${Math.round(total)}px wide`) }
      const wantBtn = under800 ? 56 : 64
      if (Math.abs(br.height - wantBtn) > 1) problems.push(`Continue is ${Math.round(br.height)}px high, expected ${wantBtn}px`)
    }
    // Preserve the ordinary answer-area spacing when no note is present. A note needs 8px of clear space.
    if (tileRects.length) {
      const above = [...document.querySelectorAll('.note-card,.speech-bubble,main img[src^="data:image/svg"]')].map(e => e.getBoundingClientRect().bottom)
      const gap = Math.min(...tileRects.map(r => r.top)) - Math.max(...above)
      const minGap = document.querySelector('.note-card') || level > 0 ? 8 : 24
      if (gap < minGap - 0.5) problems.push(`answers start ${Math.round(gap)}px under the header, expected at least ${minGap}px`)
    }
  }

  // ---- Text is never clipped or ellipsised. ----
  // The dashed box for a missing picture is expected to hold its file name, so it is left out.
  for (const el of document.querySelectorAll('main *')) {
    if (el.closest('.sr-only') || el.closest('svg') || el.closest('.picture-missing')) continue
    const cs = getComputedStyle(el)
    if (cs.textOverflow === 'ellipsis' || (cs.webkitLineClamp && cs.webkitLineClamp !== 'none')) problems.push('text is ellipsised or line clamped')
    const hasText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    if (hasText && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) problems.push(`text is clipped in ${el.className.toString().split(' ')[0] || el.tagName.toLowerCase()}`)
  }
  {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (w.nextNode()) {
      const node = w.currentNode
      if (!node.textContent.trim() || node.parentElement.closest('.sr-only') || node.parentElement.closest('.picture-missing')) continue
      const range = document.createRange(); range.selectNode(node)
      const r = range.getBoundingClientRect()
      if (!r.width) continue
      for (let a = node.parentElement; a && a !== document.body && a !== document.documentElement && a.tagName !== 'MAIN'; a = a.parentElement) {
        const acs = getComputedStyle(a)
        if (acs.overflowX === 'visible' && acs.overflowY === 'visible') continue
        const ar = a.getBoundingClientRect()
        if (r.left < ar.left - 1 || r.right > ar.right + 1 || r.top < ar.top - 1 || r.bottom > ar.bottom + 1) { problems.push(`text is clipped by ${a.className.toString().split(' ')[0] || a.tagName.toLowerCase()}`); break }
      }
    }
  }

  // Every zone of the screen must stay clear of every other zone.
  const zones = [...document.querySelectorAll('.type-chip,.speech-bubble,.note-card,.fact-card,.example-card,[role="status"],main img[src^="data:image/svg"],button')]
  for (let i = 0; i < zones.length; i++) for (let j = i + 1; j < zones.length; j++) {
    if (zones[i].contains(zones[j]) || zones[j].contains(zones[i])) continue
    const a = zones[i].getBoundingClientRect(), b = zones[j].getBoundingClientRect()
    if (a.width && b.width && hit(a, b, 1)) { const n = e => (e.getAttribute('role') || e.className || e.tagName).toString().split(' ')[0]; problems.push(`zones overlap (${n(zones[i])} and ${n(zones[j])})`) }
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!node.textContent.trim()) continue
    const parent = node.parentElement
    if (parent.closest('.sr-only')) continue // visually hidden text for screen readers
    const range = document.createRange(); range.selectNode(node)
    const r = range.getBoundingClientRect()
    if (r.width && outside(r)) problems.push('text outside viewport')
    if (parseFloat(getComputedStyle(parent).fontSize) < 13.5 && !parent.closest('svg')) problems.push('text under 14px')
  }
  const character = document.querySelector('main img[src^="data:image/svg"]')
  if (character && character.getBoundingClientRect().height < 55.5) problems.push('character under 56px')
  const banned = /\b(incorrect|wrong|mistakes?|fail(ed|s)?|bad|course)\b/i.exec(document.body.textContent + ' ' + buttons.map(b => b.getAttribute('aria-label') || '').join(' '))
  if (banned) problems.push(`banned word "${banned[0]}"`)
  return { problems: [...new Set(problems)], warnings: [...new Set(warnings)], stats }
}

// The dev server can refuse a burst of page loads. Retry a few times before giving up.
async function load(page, url) {
  for (let attempt = 1; ; attempt++) {
    try { await page.goto(url); return } catch (error) { if (attempt >= 5) throw error; await revive(); await new Promise(r => setTimeout(r, 500 * attempt)) }
  }
}
// If the dev server stopped under load, start it again (one worker at a time) and wait until it answers.
let reviving = null
async function revive() {
  try { await fetch(`${BASE}/preview.html`); return } catch { /* the server is down */ }
  if (!reviving) reviving = (async () => {
    server = startServer()
    for (let i = 0; i < 80; i++) { try { await fetch(`${BASE}/preview.html`); break } catch { await new Promise(r => setTimeout(r, 250)) } }
    reviving = null
  })()
  await reviving
}

// Negative tests: LAYOUT_SABOTAGE=<name> breaks the page on purpose after it loads. The check must then FAIL.
// Example: LAYOUT_QUICK=1 LAYOUT_SABOTAGE=gap0 npm run check:layout
const SABOTAGE = {
  'gap0': { css: '.answer-grid{gap:0 !important}' },
  'gap20': { css: '.answer-grid{gap:20px !important}' },
  'tile-padding': { css: '.answer-tile{padding-top:0 !important;padding-bottom:0 !important}' },
  'tile-short': { css: '.answer-tile{min-height:0 !important;height:40px !important;padding-block:0 !important}' },
  'tile-label-small': { css: '.tile-label{font-size:14px !important}' },
  'label-left': { css: '.tile-label{text-align:left !important}' },
  'label-under-badge': { css: '.tile-badge{right:calc(50% - 14px) !important}' },
  'label-under-chip': { css: '.tile-chip{left:calc(50% - 22px) !important}' },
  'badge-in-flow': { css: '.tile-badge{position:static !important}' },
  'tile-icon-contrast': { css: '.tile-chip{color:rgb(255,236,226) !important}' },
  'cloud-text-12': { css: '.hint-body{font-size:12px !important}' },
  'cloud-overlaps-tile': { css: '.hint-cloud{transform:translateY(-110px) !important}' },
  'cloud-outside': { css: '.hint-cloud{transform:translateX(320px) !important}' },
  'cloud-text-contrast': { css: '.hint-body{color:rgb(190,225,205) !important}' },
  'cloud-icon-contrast': { css: '.hint-icon{color:rgb(217,247,232) !important}' },
  'cloud-ledge': { css: '.hint-body{box-shadow:0 4px 0 rgb(0,0,0) !important}' },
  'cloud-animation': { css: '.hint-cloud{opacity:1 !important;transform:none !important}' },
  'reduced-motion-ignored': { css: '@keyframes sabotage-move{from{transform:translateX(0)}to{transform:translateX(8px)}} [data-motion="A2"]{animation:sabotage-move 1s infinite !important}' },
  'bubble-text-20': { css: '.bubble-body{font-size:20px !important}' },
  'bubble-contrast': { css: '.bubble-body{color:rgb(190,190,190) !important}' },
  'bubble-radius': { css: '.bubble-body{border-radius:8px !important}' },
  'bubble-animation': { css: '.speech-bubble{opacity:1 !important;transform:none !important}' },
  'character-small': { css: 'main img[src^="data:image/svg"]{height:50px !important;width:50px !important}' },
  'character-raised': { css: 'main img[src^="data:image/svg"]{margin-bottom:30px !important}' },
  'button-small': { css: 'main header button{width:30px !important;height:30px !important}' },
  'zones-overlap': { css: '.answer-tile{margin-top:-30px !important}' },
  'tiny-text': { css: '.type-chip{font-size:11px !important}' },
  'off-screen': { css: '.type-chip{margin-left:500px !important}' },
  'page-scroll': { css: 'main{height:1200px !important}' },
  'banned-word': { js: "const el = document.querySelector('.bubble-body,h1'); el.textContent = el.textContent + ' bad choice'" },
  'console-error': { js: "console.error('sabotage')" },
  'motion-overflow': { css: 'main[data-motion="A1"]{width:calc(100vw + 120px)!important;overflow:visible!important}' },
  'confetti-never-clears': { js: "const canvas=document.createElement('canvas');canvas.dataset.sabotageNeverClears='true';canvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;background:rgb(17,17,17)';document.body.append(canvas)" },
  'continue-delayed': { js: "const button=document.querySelector('main footer button');if(button)button.disabled=true" },
  'preset-width': { css: '@keyframes sabotage-width{from{width:100px}to{width:200px}} [data-motion]{animation:sabotage-width 1s infinite!important}' },
  // ---- New in the long prompt pass ----
  'font-under-18': { css: '.bubble-body{font-size:16px !important}' }, // question text shrunk below 18px
  'class-mismatch': { js: "document.querySelectorAll('.bubble-body').forEach(e=>{e.classList.remove('bubble-long','bubble-medium','bubble-short');e.classList.add('bubble-short')})" }, // a long question styled as short
  'fifth-note-row': { js: "const list=document.querySelector('.note-rows');if(list)while(list.children.length<5)list.append(list.children[0].cloneNode(true))" },
  'five-line-bubble': { css: '.speech-bubble{max-width:150px !important;flex:none !important}' },
  'text-clipped': { css: '.speech-bubble{overflow:hidden !important;max-height:36px !important}' },
  'text-ellipsis': { css: '.bubble-body,.tile-label{overflow:hidden !important;text-overflow:ellipsis !important;white-space:nowrap !important}' },
  'note-card-narrow': { css: '.note-card{width:90% !important}' },
  'note-amount-overflow': { css: '.note-value{min-width:300px !important}' },
  'note-row-short': { css: '.note-row{min-height:20px !important;height:20px !important;padding:0 !important}' },
  'note-label-small': { css: '.note-label{font-size:12px !important}' },
  'old-pill-dom': { js: "const old=['fact','chip'].join('-');document.querySelector('.note-card')?.classList.add(old)" },
  'fact-value-small': { css: '.fact-value{font-size:18px !important}' },
  'fact-grid-3col': { css: '.fact-card{flex-basis:30% !important}' },
  'gold-two': { js: "[...document.querySelectorAll('button')].slice(0,2).forEach(b=>b.classList.add('bg-gold'))" },
  'example-text-small': { css: '.example-text{font-size:12px !important}' },
  'example-text-clipped': { css: '.example-card{overflow:hidden !important;max-height:30px !important}' },
  'learn-chip-missing': { js: "document.querySelectorAll('.type-chip').forEach(e=>e.remove())" },
  'scene-has-answers': { js: "const main=document.querySelector('main');if(main.dataset.screen==='scene'||main.dataset.screen==='learn'){const b=document.createElement('button');b.className='answer-tile';b.textContent='Spend';b.style.cssText='position:absolute;top:60px;left:10px;width:100px;height:56px';main.append(b)}" },
  'scene-bubbles-3': { js: "const stack=document.querySelectorAll('.speech-bubble');if(document.querySelector('main').dataset.screen==='scene'){const last=stack[stack.length-1];last.after(last.cloneNode(true))}" },
  'tail-on-all': { css: '.no-tail:before,.no-tail:after{display:block !important}' },
  // ---- New in the tablet pass ----
  'continue-narrow': { css: 'footer button{width:380px !important;margin-inline:auto !important}' },
  'continue-short': { css: 'footer button{height:48px !important}' },
  'bubble-3-lines': { css: '.bubble-reserve{min-height:126px !important}' },
  'topbar-shift': { css: 'header > div{transform:translateX(20px) !important}' },
  'third-tile-spans': { css: '.answer-grid{grid-template-columns:repeat(2,minmax(0,1fr)) !important}.answer-tile:nth-child(3){grid-column:1 / -1 !important}' },
  'gutter-16': { css: ':root{--gutter:16px !important}' },
  'bubble-narrow': { css: '.dialogue>.speech-bubble,.dialogue-stack{flex:0 1 auto !important;max-width:460px !important}' },
  'text-top-aligned': { css: '.bubble-body{align-items:flex-start !important}' },
  'tile-min-60': { css: '.answer-tile{min-height:60px !important}' },
  'label-18': { css: '.tile-label{font-size:18px !important}' },
  'answers-gap-0': { css: '.answer-grid{margin-top:-40px !important}' },
  'character-shift': { css: 'main img[src^="data:image/svg"]{margin-left:12px !important}' },
  'slot-shift': { css: '[role="status"]{transform:translateX(15px) !important}' },
  'tiles-narrow': { css: '.answer-grid{width:90% !important;margin-inline:auto !important}' },
  'four-in-one-column': { css: '.answer-grid{grid-template-columns:1fr !important}' },
  'col-wider': { css: ':root{--col-max:700px !important}' },
  // ---- New in the density pass ----
  // 1. The density mechanism is off and the screen stays at level 0 (every --d-* value is dropped, so the parts fall back to the designed values).
  'density-off': { css: 'main[data-density]{--d-tile-gap:initial !important;--d-stack:initial !important;--d-sec-py:initial !important;--d-group-gap:initial !important;--d-ans-pt:initial !important;--d-hint-slot:initial !important;--d-tile-min:initial !important;--d-card-min:initial !important;--d-pic:initial !important;--d-card-min-wide:initial !important;--d-pic-wide:initial !important;--d-hdr-max:initial !important;--d-char-max:initial !important;--d-bubble-py:initial !important;--d-chip-py:initial !important;--d-note-row:initial !important;--d-note-chip:initial !important;--d-note-icon:initial !important;--d-note-label:initial !important;--d-note-amount:initial !important;--d-note-pad:initial !important;--d-bump:initial !important;--d-cloud-py:initial !important;--d-hint-text:initial !important;--d-hint-lh:initial !important;--d-bump-c:initial !important}', js: "const main=document.querySelector('main');if(main&&main.dataset.density)main.dataset.density='0'" },
  // 2. Answer tiles are 140px high.
  'tile-min-140': { css: '.answer-tile{min-height:140px !important}' },
  // 3. The hint cloud is 200px high.
  'cloud-200': { css: '.hint-cloud{min-height:200px !important}' },
  // 4. A note row under the 36px floor.
  'row-under-floor': { css: '.note-row{min-height:30px !important;height:30px !important;padding-block:0 !important}' },
  // 5. Plain centring of the answers area comes back. The static rule fails it on every screen. With density-off added, content that does not fit also overflows upward.
  'center-overflow': { css: '.answers-area{align-items:center !important}' },
  'center-overflow-dense-off': { css: '.answers-area{align-items:center !important}' + ' main[data-density]{--d-tile-gap:initial !important;--d-stack:initial !important;--d-sec-py:initial !important;--d-group-gap:initial !important;--d-ans-pt:initial !important;--d-hint-slot:initial !important;--d-tile-min:initial !important;--d-hdr-max:initial !important;--d-char-max:initial !important;--d-bubble-py:initial !important;--d-chip-py:initial !important;--d-note-row:initial !important;--d-note-chip:initial !important;--d-note-icon:initial !important;--d-note-label:initial !important;--d-note-amount:initial !important;--d-note-pad:initial !important}' }
}
const sabotageName = process.env.LAYOUT_SABOTAGE
if (sabotageName && !SABOTAGE[sabotageName]) { console.error('Unknown LAYOUT_SABOTAGE. Choose one of: ' + Object.keys(SABOTAGE).join(', ')); process.exit(2) }
async function sabotage(page) {
  if (!sabotageName) return
  const { css, js } = SABOTAGE[sabotageName]
  if (css) await page.addStyleTag({ content: css })
  if (js) await page.evaluate(js)
}

const startServer = () => spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
let server = startServer()
const rows = []
let browser
try {
  for (let i = 0; i < 80; i++) { try { await fetch(`${BASE}/preview.html`); break } catch { await new Promise(r => setTimeout(r, 250)) } }
  browser = await chromium.launch({ headless: true })
  await mkdir('shots', { recursive: true })
  const queue = [...cases, ...fitCases]
  async function worker() {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    page.on('pageerror', err => errors.push(String(err)))
    for (let c = queue.shift(); c; c = queue.shift()) {
      errors.length = 0
      await page.setViewportSize({ width: c.width, height: c.height })
      const { width, height, fitOnly, ...params } = c
      void fitOnly
      await load(page, `${BASE}/preview.html?${new URLSearchParams(params)}`)
      // A screen that never renders is a failure of that page, reported with its console errors, not a crash of the whole run.
      try { await page.waitForSelector('main', { timeout: 15000 }) } catch {
        rows.push({ ...c, warnings: [], stats: {}, consoleErrors: errors.length, result: 'FAIL', issues: `screen did not render: ${errors.map(e => e.slice(0, 120)).join(' | ') || 'no console error'}` })
        continue
      }
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(60)
      await sabotage(page)
      const where = `${width}x${height} ${c.sample} ${c.kind} ${c.phase}`
      // The one fit rule (src/kit/fit.js), the same function the density hook uses. Every question page runs it.
      const fit = c.screen === 'question' ? await page.evaluate(`(${measureFit.toString()})(document.querySelector('main'))`) : []
      const density = c.screen === 'question' ? await page.evaluate(() => document.querySelector('main')?.dataset.density ?? '') : ''
      if (c.fitOnly) {
        // A level is never higher than needed: the level below the one reached must not fit.
        const level = Number(density)
        const lowerFits = level > 0 && await page.evaluate(`(() => { const main = document.querySelector('main'); main.dataset.density = String(${level - 1}); const problems = (${measureFit.toString()})(main); main.dataset.density = String(${level}); return problems.length === 0 })()`)
        const found = [...fit.map(v => `[${where}] ${v.text}`), ...(lowerFits ? [`[${where}] density ${level} is higher than needed: level ${level - 1} fits`] : [])]
        rows.push({ ...c, warnings: [], stats: { density }, consoleErrors: errors.length, result: found.length || errors.length ? 'FAIL' : 'PASS', issues: [...found, ...errors.map(e => `console: ${e.slice(0, 80)}`)].join('; ') })
        continue
      }
      const { problems: auditIssues, warnings, stats } = await page.evaluate(audit, { phase: c.phase, screen: c.screen, first: c.first === '1', expect: ['question', 'scene', 'learn'].includes(c.screen) ? expectation(c.sample, c.kind) : {} })
      stats.density = density
      const issues = [...auditIssues, ...fit.map(v => `[${where}] ${v.text}`)]
      const failed = issues.length > 0 || errors.length > 0
      if (failed || (c.theme === 'light' && c.tier === '2' && c.sample === 'normal' && c.character === 'mira') || (c.theme === 'light' && c.tier === '3' && ['plan-max', 'scene-worst', 'learn-worst', 'plan-scene-stress', 'learn-refund'].includes(c.sample) && c.kind === 'amount' && c.phase !== 'right')) await page.screenshot({ path: `shots/${failed ? 'FAIL-' : ''}${c.screen}-${c.kind}-${c.sample}-${c.phase}-${c.character}-${c.theme}-t${c.tier}-${width}x${height}.png` }).catch(() => {}) // a screenshot is evidence only, never a reason to stop the run
      rows.push({ ...c, warnings, stats, consoleErrors: errors.length, result: failed ? 'FAIL' : 'PASS', issues: [...issues, ...errors.map(e => `console: ${e.slice(0, 80)}`)].join('; ') })
    }
    await context.close()
  }
  await Promise.all(Array.from({ length: Number(process.env.LAYOUT_WORKERS || 4) }, worker))

  // The real game entry, played through at every size: intro, scene, learn, three questions, end.
  for (const [width, height] of sizes) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    page.on('pageerror', err => errors.push(String(err)))
    page.setDefaultTimeout(8000)
    try {
    await page.goto(`${BASE}/game.html?motion=off${PALETTE ? `&palette=${PALETTE}` : ''}`)
    await page.getByRole('heading', { name: 'Money Adventure' }).waitFor()
    const record = async (label, phase, screen, extra = {}) => {
      // The real game transitions screens and answers in place. Audit the settled state,
      // which matches preview measurements and avoids reading an active press transition.
      await page.waitForTimeout(450)
      await sabotage(page)
      const { problems: issues, warnings, stats } = await page.evaluate(audit, { phase, screen, ...extra })
      rows.push({ width, height, warnings, stats, screen: `game ${label}`, consoleErrors: errors.length, result: issues.length || errors.length ? 'FAIL' : 'PASS', issues: [...issues, ...errors.map(e => `console: ${e.slice(0, 80)}`)].join('; ') })
    }
    await record('intro', 'answer', 'intro')
    await page.getByRole('button', { name: 'Play' }).click()
    await record('scene start', 'view', 'scene', { first: true, expect: { lines: 1, facts: 2 } })
    await page.getByRole('button', { name: 'Start' }).click()
    await record('learn', 'view', 'learn', { expect: { term: 'Saving', example: true, exampleIcon: 'piggy-bank' } })
    await page.getByRole('button', { name: 'Got it' }).click()
    await record('amount answer', 'answer', 'question', { expect: { facts: 2, options: 3 } })
    await page.locator('main button[aria-label]').nth(1).click(); await record('amount not quite', 'wrong', 'question', { expect: { facts: 2, options: 3 } })
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.locator('main button[aria-label]').nth(2).click(); await record('cards not quite', 'wrong', 'question', { expect: { facts: 0, options: 2 } })
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.locator('main button[aria-label]').nth(1).click(); await record('list right', 'right', 'question', { expect: { facts: 0, options: 2 } })
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.getByRole('heading', { name: 'Level complete' }).waitFor()
    await record('end', 'answer', 'end')
    } catch (error) {
      // A screen that cannot be played (a tap blocked by overlapping blocks, a missing heading) is a failure of that size, not a crash of the run.
      rows.push({ width, height, screen: 'game flow', consoleErrors: errors.length, result: 'FAIL', issues: `the game could not be played through: ${String(error.message).split(String.fromCharCode(10))[0].slice(0, 140)}` })
    }
    await context.close()
  }

  // The label must not move when the badge appears, and the motion rules must hold.
  for (const [width, height] of [[375, 667], [1280, 720]]) for (const sample of ['iconsworst', 'worst4']) for (const kind of ['amount', 'list']) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const read = () => page.evaluate(() => [...document.querySelectorAll('.answer-tile')].map(t => { const l = t.querySelector('.tile-label').getBoundingClientRect(), r = t.getBoundingClientRect(); return [l.left - r.left, l.top - r.top, l.width, l.height].map(n => Math.round(n * 10) / 10).join(',') }))
    await page.goto(`${BASE}/preview.html?screen=question&kind=${kind}&sample=${sample}&phase=answer&motion=off`); await page.waitForSelector('main')
    await sabotage(page)
    const before = await read()
    await page.goto(`${BASE}/preview.html?screen=question&kind=${kind}&sample=${sample}&phase=wrong&tapped=1&motion=off`); await page.waitForSelector('main')
    await sabotage(page)
    const after = await read()
    const same = before.length === after.length && before.every((v, i) => v === after[i])
    rows.push({ width, height, screen: 'label stays put', kind, sample, consoleErrors: 0, result: same ? 'PASS' : 'FAIL', issues: same ? '' : 'label moved when the badge appeared' })
    await context.close()
  }
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' })
    const page = await context.newPage()
    const anim = () => page.evaluate(async () => { const bubble = document.querySelector('[data-motion="A2"]'); const values = new Set(); const start = performance.now(); await new Promise(resolve => { const sample = () => { values.add(getComputedStyle(bubble).transform); if (performance.now() - start < 300) requestAnimationFrame(sample); else resolve() }; requestAnimationFrame(sample) }); return [...values] })
    // The bubble pops in on questions, scenes and learn cards, all through the same motion preset.
    for (const [label, query] of [['motion on', 'screen=question&phase=answer'], ['scene motion', 'screen=scene'], ['learn motion', 'screen=learn']]) {
      await page.goto(`${BASE}/preview.html?${query}&motion=full`); await page.waitForSelector('main')
      await sabotage(page)
      const first = await anim()
      const ok = first.length > 1
      rows.push({ width: 390, height: 844, screen: label, consoleErrors: 0, result: ok ? 'PASS' : 'FAIL', issues: ok ? '' : `Motion bubble did not change transform: ${JSON.stringify(first)}` })
    }
    await page.goto(`${BASE}/preview.html?screen=question&phase=wrong&motion=full`); await page.waitForSelector('.hint-cloud'); await sabotage(page)
    const cloud = await page.evaluate(async () => { const element=document.querySelector('.hint-cloud'),values=new Set(),start=performance.now();await new Promise(resolve=>{const frame=()=>{const style=getComputedStyle(element);values.add(`${style.transform}|${style.opacity}`);if(performance.now()-start<300)requestAnimationFrame(frame);else resolve()};requestAnimationFrame(frame)});return [...values] })
    rows.push({ width: 390, height: 844, screen: 'hint cloud motion', consoleErrors: 0, result: cloud.length > 1 ? 'PASS' : 'FAIL', issues: cloud.length > 1 ? '' : 'hint cloud did not animate' })
    await context.close()
    const calm = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    const calmPage = await calm.newPage()
    for (const [label, query] of [['motion reduced', 'screen=question&phase=wrong'], ['scene motion reduced', 'screen=scene'], ['learn motion reduced', 'screen=learn']]) {
      await calmPage.goto(`${BASE}/preview.html?${query}&motion=reduced`); await calmPage.waitForSelector('main'); await sabotage(calmPage)
      const still = await calmPage.evaluate(() => document.getAnimations().filter(animation => animation.playState === 'running').flatMap(animation => animation.effect?.getKeyframes?.() || []).some(frame => ['transform', 'translate', 'rotate', 'scale'].some(property => property in frame)))
      rows.push({ width: 390, height: 844, screen: label, consoleErrors: 0, result: !still ? 'PASS' : 'FAIL', issues: !still ? '' : 'transform animation is running under reduced motion' })
    }
    await calm.close()
  }
} finally {
  if (browser) await browser.close()
  server.kill()
}

const csvEscape = v => `"${String(v ?? '').replaceAll('"', '""')}"`
const header = ['width', 'height', 'tier', 'theme', 'character', 'sample', 'screen', 'kind', 'phase', 'scrolls', 'overlaps', 'console errors', 'tile gap px', 'min tile icon contrast', 'hint text contrast', 'hint icon contrast', 'bubble class', 'bubble lines', 'note rows', 'note card height px', 'result', 'issues']
await writeFile('shots/layout-summary.csv', [header.join(','), ...rows.map(r => [r.width, r.height, r.tier || '', r.theme || '', r.character || '', r.sample || '', r.screen, r.kind || '', r.phase || '', /scroll|overflow/.test(r.issues) ? 'yes' : 'no', /overlap/.test(r.issues) ? 'yes' : 'no', r.consoleErrors, r.stats?.gap ?? '', r.stats?.minIcon?.toFixed(2) ?? '', r.stats?.hintText?.toFixed(2) ?? '', r.stats?.hintIcon?.toFixed(2) ?? '', r.stats?.bubbles?.map(b => b.cls).join('+') ?? '', r.stats?.bubbles?.map(b => b.lines).join('+') ?? '', r.stats?.noteRows ?? '', r.stats?.noteHeight ?? '', r.result, r.issues].map(csvEscape).join(','))].join('\n'))
const failures = rows.filter(r => r.result === 'FAIL')
// Fit grid summary and the density level reached (tier 3, light, slate, kind amount) for the stress samples.
{
  const fitRows = rows.filter(r => r.fitOnly)
  console.log(`Fit grid: ${fitRows.length} combinations, ${fitRows.filter(r => r.result === 'FAIL').length} failed. Whole run: ${rows.length} pages in ${((Date.now() - startedAt) / 60000).toFixed(1)} minutes.`)
  const levelByLevel = {}, levels = {}
  for (const r of fitRows) { const total = (levelByLevel[`${r.width}x${r.height}`] ||= { 0: 0, 1: 0, 2: 0, 3: 0 }), level = r.stats?.density ?? '?'; total[level] = (total[level] || 0) + 1 }
  console.log('Density level reached, number of fit grid pages per size:'); console.table(levelByLevel)
  for (const r of fitRows) if (r.tier === '3' && r.theme === 'light' && !r.palette && r.kind === 'amount' && ['facts3', 'plan-long', 'plan-max'].includes(r.sample)) (levels[`${r.width}x${r.height}`] ||= {})[`${r.sample} ${r.phase}`] = r.stats?.density
  console.log('Density level for facts3, plan-long and plan-max (amount, tier 3, light):'); console.table(levels)
}
const groups = {}
for (const r of rows) { const key = `${r.screen}${r.kind && r.screen === 'question' ? ' ' + r.kind : ''} @ ${r.width}x${r.height}`; (groups[key] ||= { pages: 0, failed: 0 }); groups[key].pages++; if (r.result === 'FAIL') groups[key].failed++ }
console.table(groups)
// Measured values: tile gap per size, the lowest contrast per theme and tier, and the longest bubble per class on 375 and 390 wide phones.
const gapBySize = {}, contrastBy = {}, linesBy = {}, edgeLines = {}
for (const r of rows) {
  if (r.stats?.gap != null) { const k = `${r.width}x${r.height}`; (gapBySize[k] ||= new Set()).add(r.stats.gap) }
  if (r.theme && r.stats) {
    const k = `${r.theme} tier ${r.tier}`; const c = (contrastBy[k] ||= { 'hint text': 99, 'hint icon': 99, 'tile icon': 99 })
    if (r.stats.hintText) c['hint text'] = Math.min(c['hint text'], r.stats.hintText)
    if (r.stats.hintIcon) c['hint icon'] = Math.min(c['hint icon'], r.stats.hintIcon)
    if (r.stats.minIcon) c['tile icon'] = Math.min(c['tile icon'], r.stats.minIcon)
  }
  if (r.width <= 430 && r.stats?.bubbles) for (const b of r.stats.bubbles) {
    const k = `${b.cls} @ ${r.width}`; const t = (linesBy[k] ||= { 'most lines': 0, 'at characters': 0 })
    if (b.lines > t['most lines'] || (b.lines === t['most lines'] && b.chars > t['at characters'])) { t['most lines'] = b.lines; t['at characters'] = b.chars }
    if (r.sample && r.screen !== 'scene') { const e = (edgeLines[`${r.sample} (${b.chars} chars, ${b.cls}) @ ${r.width}`] ||= new Set()); e.add(b.lines) }
  }
}
console.log('Tile gap in px per size:'); console.table(Object.fromEntries(Object.entries(gapBySize).map(([k, v]) => [k, [...v].sort((a, b) => a - b).join(', ')])))
console.log('Lowest contrast measured (text needs 4.5, icons need 3):'); console.table(Object.fromEntries(Object.entries(contrastBy).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([n, x]) => [n, x === 99 ? '' : x.toFixed(2)]))])))
console.log('Most bubble lines per length class on phones (limits: short 3, medium 3, long 4):'); console.table(Object.fromEntries(Object.entries(linesBy).sort()))
console.log('Bubble lines per sample on phones:'); console.table(Object.fromEntries(Object.entries(edgeLines).sort().map(([k, v]) => [k, [...v].join(', ')])))
const warned = rows.filter(r => r.warnings?.length)
if (warned.length) { const w = {}; for (const r of warned) for (const m of r.warnings) { const k = `${m} | ${r.screen} ${r.kind || ''} ${r.sample || ''} ${r.width}x${r.height}`; w[k] = (w[k] || 0) + 1 } console.log('Warnings (do not fail the check):'); console.table(w) }
if (failures.length) {
  const byIssue = {}
  for (const f of failures) for (const issue of f.issues.split('; ')) { const key = `${issue} | ${f.screen} ${f.kind || ''} ${f.sample || ''} ${f.phase || ''} ${f.width}x${f.height}`; byIssue[key] = (byIssue[key] || 0) + 1 }
  const issueRows = Object.entries(byIssue); console.table(Object.fromEntries(issueRows.slice(0, 120))); if (issueRows.length > 120) console.log(`... and ${issueRows.length - 120} more distinct problems. See shots/layout-summary.csv`)
  console.error(`Layout check FAILED: ${failures.length} of ${rows.length} pages. See shots/layout-summary.csv`)
  process.exitCode = 1
} else console.log(`Layout check passed: ${rows.length} pages, no scroll, overflow, overlap or small targets.`)
