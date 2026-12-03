// Palette check. Run `npm run check:palettes`. Needs the dev server port 4173 free and a Playwright browser.
//   1. Registry: every palette has every anchor in both themes, and the slate entry mirrors tokens.css.
//   2. Regression: with no palette, with palette=slate and with an unknown id, every computed colour token equals scripts/palette-baseline.json
//      (the values before palettes existed). An unknown id logs exactly one console warning.
//   3. Contrast scan: all palettes x light and dark x tiers 1 to 3 on intro, question (amount, cards, list; answer, right, not right), scene, learn and end,
//      at 390x844 and 1280x720. Every text node needs 4.5:1 against its effective background (3:1 for bold text of 24px and up).
//      Icons, check and lightbulb badges, tile and note card icon chips, and the hint cloud icon need 3:1. Exempt: the star counter icon (gold on the page, the number beside it
//      carries the meaning), missing picture placeholders and screen reader only text.
//   4. Report only (never fails): progress fill against its track, and the distance (CIE76) between tier 1, 2 and 3 colours and between correct and not correct
//      under simulated deuteranopia. Pairs under 20 are listed: there the icon and the label carry the meaning, not the colour.
// Negative tests: LAYOUT_SABOTAGE=<name> breaks the page on purpose after it loads. The check must then FAIL. See SABOTAGE below.
// Other switches: PALETTE_ONLY=candy,space limits the palettes. PALETTE_QUICK=1 uses tier 2 only and one size.
import { chromium } from '@playwright/test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { PALETTES, DEFAULT_PALETTE } from '../src/kit/palettes.js'

const PORT = 4173
const BASE = `http://127.0.0.1:${PORT}`
const ANCHORS = ['page', 'surface', 'line', 'ink', 'muted', 'tier1', 'tier2', 'tier3', 'gold', 'goldLedge', 'correct', 'notCorrect']
const only = process.env.PALETTE_ONLY ? process.env.PALETTE_ONLY.split(',') : null
const quick = Boolean(process.env.PALETTE_QUICK)
const palettes = PALETTES.filter(p => !only || only.includes(p.id))
const themes = ['light', 'dark']
const tiers = quick ? ['2'] : ['1', '2', '3']
const sizes = quick ? [[390, 844]] : [[390, 844], [1280, 720]]
const hex2rgb = h => { const n = h.slice(1).match(/../g).map(x => parseInt(x, 16)); return `rgb(${n.join(', ')})` }

// ---- Negative tests. Each rewrites one anchor of the candy palette after the page loads. ----
const SABOTAGE = {
  'ink-equals-page': { css: '[data-palette="candy"][data-palette]{--ink:var(--page) !important}' },
  'muted-near-surface': { css: '[data-palette="candy"][data-palette]{--muted:#FDF3F8 !important}' },
  'notcorrect-equals-surface': { css: '[data-palette="candy"][data-palette]{--a-no:var(--surface) !important}' },
  'correct-equals-surface': { css: '[data-palette="space"][data-palette]{--a-ok:var(--surface) !important}' },
  'gold-ink-equals-gold': { css: '[data-palette="jungle"][data-palette]{--ink-on-gold:var(--gold) !important}' },
  'dark-ink-equals-page': { css: '[data-palette="ocean"][data-palette][data-theme="dark"]{--ink:var(--page) !important}' },
  'tier-icon-low': { css: '[data-palette="candy"][data-palette]{--a-t2:#F4EAF0 !important;--a-t1:#F4EAF0 !important;--a-t3:#F4EAF0 !important}' }
}
const sabotageName = process.env.LAYOUT_SABOTAGE
if (sabotageName && !SABOTAGE[sabotageName]) { console.error('Unknown LAYOUT_SABOTAGE. Choose one of: ' + Object.keys(SABOTAGE).join(', ')); process.exit(2) }

// ---- Pure functions (Node) ----
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
const parseRgb = s => { const n = s.match(/-?[\d.]+(?:e-?\d+)?/g).slice(0, 3).map(Number); return s.startsWith('color(') ? n.map(v => v * 255) : n } // color-mix results come back as color(srgb r g b) with 0 to 1 values
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
const toLab = ([r, g, b]) => {
  const [R, G, B] = [r, g, b].map(lin)
  const X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047, Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B, Z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883
  const f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]
}
const deltaE = (a, b) => { const x = toLab(a), y = toLab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) }
// Machado, Oliveira and Fernandes 2009, deuteranopia at severity 1.0, applied in linear RGB.
const DEUT = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]]
const gamma = v => { v = Math.min(1, Math.max(0, v)); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) }
const deuteranopia = c => { const l = c.map(lin); return DEUT.map(row => gamma(row[0] * l[0] + row[1] * l[1] + row[2] * l[2])) }

const failures = []
const fail = message => failures.push(message)
// Findings in the default palette that predate palettes. Slate must stay pixel identical, so they cannot be fixed here.
// They are reported on every run and do not fail it, but each has a floor: if the ratio gets worse than the value below, the check fails.
// Format: palette + theme, a test on the failing text, and the lowest ratio that is accepted.
const KNOWN = [
  { key: 'slate dark', test: p => /^text "Continue"/.test(p), floor: 4.40, note: 'disabled Continue label (muted on the disabled fill)' },
  { key: 'slate dark', test: p => /^text "Characters: remix/.test(p), floor: 3.82, note: 'end screen credit line (muted on the tier 2 tint)' }
]
const known = []

// ---- 1. Registry ----
const baseline = JSON.parse(await readFile(new URL('./palette-baseline.json', import.meta.url), 'utf8'))
{
  const ids = new Set()
  for (const p of PALETTES) {
    if (ids.has(p.id)) fail(`registry: duplicate palette id "${p.id}"`)
    ids.add(p.id)
    if (!/^[a-z][a-z0-9-]*$/.test(p.id)) fail(`registry: palette id "${p.id}" must be lowercase letters, digits and hyphens`)
    if (!p.name || !p.description) fail(`registry: palette "${p.id}" needs a name and a description`)
    for (const theme of themes) for (const a of ANCHORS) if (!/^#[0-9A-Fa-f]{6}$/.test(p[theme]?.[a] ?? '')) fail(`registry: palette "${p.id}" ${theme} anchor "${a}" is missing or not a 6 digit hex (${p[theme]?.[a]})`)
  }
  const slate = PALETTES.find(p => p.id === DEFAULT_PALETTE)
  if (!slate) fail('registry: the default palette "slate" is missing')
  else for (const theme of themes) {
    const t = baseline[`${theme}-t2`], at = n => baseline[`${theme}-t${n}`]['--tier']
    const want = { page: t['--page'], surface: t['--surface'], line: t['--line'], ink: t['--ink'], muted: t['--muted'], gold: t['--gold'], goldLedge: t['--gold-ledge'], correct: t['--ok-border'], notCorrect: t['--no-border'], tier1: at(1), tier2: at(2), tier3: at(3) }
    for (const [a, v] of Object.entries(want)) if (hex2rgb(slate[theme][a]) !== v) fail(`registry: slate ${theme} anchor "${a}" is ${slate[theme][a]} but tokens.css gives ${v}`)
  }
}

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
let browser
const rows = []

/** Runs in the browser. Returns { problems, minText, minIcon }. */
function colourAudit({ palette, theme }) {
  const problems = []
  const parse = c => { const n = c.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number); return c.startsWith('color(') ? [n[0] * 255, n[1] * 255, n[2] * 255, n[3] ?? 1] : [n[0], n[1], n[2], n[3] ?? 1] }
  const over = (fg, bg) => { const a = fg[3]; return [0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a)).concat(1) }
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
  const hex = c => '#' + [0, 1, 2].map(i => Math.round(c[i]).toString(16).padStart(2, '0')).join('').toUpperCase()
  const effectiveBg = el => {
    const layers = []
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) { layers.push(c); if (c[3] >= 1) break } }
    let base = [255, 255, 255, 1]
    for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base)
    return base
  }
  const name = e => { const cls = (e.className?.toString() || '').split(' ').filter(c => /^(answer-tile|tile-label|tile-chip|tile-badge|type-chip|bubble-body|hint-body|hint-line|hint-icon|note-label|note-value|note-icon-chip|fact-label|fact-value|example-text|example-chip|fact-card|pill|credit)$/.test(c))[0]; return cls || e.tagName.toLowerCase() }
  const where = `palette ${palette} ${theme}`
  let minText = { ratio: 99 }, minIcon = { ratio: 99 }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode, text = node.textContent.trim()
    if (!text) continue
    const el = node.parentElement
    if (el.closest('.sr-only') || el.closest('.picture-missing') || el.closest('svg') || el.closest('script,style')) continue
    const cs = getComputedStyle(el), size = parseFloat(cs.fontSize), weight = parseFloat(cs.fontWeight)
    const bg = effectiveBg(el), fg = over(parse(cs.color), bg)
    const r = ratio(fg, bg), need = size >= 24 && weight >= 700 ? 3 : 4.5
    const item = { ratio: r, pair: `"${text.slice(0, 24)}" (${name(el)}) ${hex(fg)} on ${hex(bg)}` }
    if (r < minText.ratio) minText = item
    if (r < need - 0.005) problems.push(`${where}: text ${item.pair} is ${r.toFixed(2)}:1, needs ${need}:1`)
  }
  for (const svg of document.querySelectorAll('main svg')) {
    if (svg.closest('[aria-label$="stars"]') || svg.closest('.sr-only')) continue // star counter: gold on the page, the number carries the meaning
    const host = svg.parentElement, bg = effectiveBg(host), fg = over(parse(getComputedStyle(svg).color), bg), r = ratio(fg, bg)
    const label = svg.closest('.tile-badge') ? 'tile badge' : svg.closest('.tile-chip') ? 'tile icon chip' : svg.closest('.note-icon-chip') ? 'note card icon' : svg.closest('.hint-icon') ? 'hint cloud icon' : svg.closest('.example-chip') ? 'example icon chip' : svg.closest('button') ? 'button icon' : 'icon'
    const item = { ratio: r, pair: `${label} ${hex(fg)} on ${hex(bg)}` }
    if (r < minIcon.ratio) minIcon = item
    if (r < 3 - 0.005) problems.push(`${where}: ${item.pair} is ${r.toFixed(2)}:1, needs 3:1`)
  }
  return { problems, minText, minIcon }
}

async function load(page, url) {
  for (let attempt = 1; ; attempt++) { try { await page.goto(url); return } catch (error) { if (attempt >= 4) throw error; await new Promise(r => setTimeout(r, 500 * attempt)) } }
}
async function sabotage(page) {
  if (!sabotageName) return
  const { css, js } = SABOTAGE[sabotageName]
  if (css) await page.addStyleTag({ content: css })
  if (js) await page.evaluate(js)
}

try {
  for (let i = 0; i < 80; i++) { try { await fetch(`${BASE}/preview.html`); break } catch { await new Promise(r => setTimeout(r, 250)) } }
  browser = await chromium.launch({ headless: true })
  await mkdir('shots', { recursive: true })

  // ---- 2. Regression: the default palette must equal the baseline. ----
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const names = Object.keys(baseline['light-t1'])
    for (const [label, query] of [['no palette', ''], ['palette=slate', '&palette=slate'], ['unknown id', '&palette=does-not-exist']]) {
      const warns = []
      page.removeAllListeners('console'); page.on('console', msg => { if (msg.type() === 'warning' && /Unknown palette/.test(msg.text())) warns.push(msg.text()) })
      await load(page, `${BASE}/preview.html?screen=question&motion=off${query}`); await page.waitForSelector('main')
      const live = await page.evaluate(names => {
        const res = {}, probe = document.createElement('div'); document.body.append(probe)
        for (const theme of ['light', 'dark']) for (const tier of ['1', '2', '3']) {
          document.documentElement.dataset.theme = theme; document.documentElement.dataset.tier = tier
          const r = {}
          for (const n of names) { probe.style.backgroundColor = ''; probe.style.backgroundColor = `var(${n})`; r[n] = getComputedStyle(probe).backgroundColor }
          res[`${theme}-t${tier}`] = r
        }
        return res
      }, names)
      let diffs = 0
      for (const key of Object.keys(baseline)) for (const n of names) if (live[key][n] !== baseline[key][n]) { diffs++; if (diffs <= 5) fail(`regression (${label}): ${key} ${n} is ${live[key][n]}, was ${baseline[key][n]}`) }
      rows.push({ section: 'regression', what: label, result: diffs ? 'FAIL' : 'PASS', note: diffs ? `${diffs} tokens differ` : `${Object.keys(baseline).length * names.length} computed tokens identical to the baseline` })
      const wantWarn = label === 'unknown id' ? 1 : 0
      if (warns.length !== wantWarn) fail(`regression (${label}): expected ${wantWarn} "Unknown palette" warning, got ${warns.length}`)
      else rows.push({ section: 'regression', what: `${label} console warning`, result: 'PASS', note: `${warns.length} warning${warns.length === 1 ? '' : 's'}` })
    }
    await context.close()
  }

  // ---- 3. Contrast scan ----
  const cases = []
  for (const p of palettes) for (const theme of themes) for (const tier of tiers) for (const [w, h] of sizes) {
    const base = { width: w, height: h, palette: p.id, theme, tier }
    cases.push({ ...base, screen: 'intro' }, { ...base, screen: 'end' }, { ...base, screen: 'scene', sample: 'plan-scene' }, { ...base, screen: 'learn', sample: 'learn-refund' })
    for (const phase of ['answer', 'right', 'wrong']) {
      cases.push({ ...base, screen: 'question', kind: 'amount', sample: 'iconsworst', phase }, { ...base, screen: 'question', kind: 'amount', sample: 'worst', phase }, { ...base, screen: 'question', kind: 'amount', sample: 'facts3', phase }, { ...base, screen: 'question', kind: 'list', sample: 'iconsworst', phase }, { ...base, screen: 'question', kind: 'cards', sample: 'normal', phase })
    }
  }
  const queue = [...cases]
  const lowest = {} // palette + theme -> { text, icon }
  async function worker() {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    page.on('pageerror', err => errors.push(String(err)))
    for (let c = queue.shift(); c; c = queue.shift()) {
      errors.length = 0
      await page.setViewportSize({ width: c.width, height: c.height })
      const { width, height, ...params } = c
      await load(page, `${BASE}/preview.html?${new URLSearchParams({ ...params, motion: 'off' })}`)
      try { await page.waitForSelector('main', { timeout: 15000 }) } catch { rows.push({ section: 'scan', ...c, result: 'FAIL', note: `screen did not render: ${errors[0] ?? 'no console error'}` }); fail(`scan: ${c.palette} ${c.theme} ${c.screen} ${width}x${height} did not render`); continue }
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(40)
      await sabotage(page)
      const attr = await page.evaluate(() => document.documentElement.dataset.palette)
      const r = await page.evaluate(colourAudit, { palette: c.palette, theme: c.theme })
      const label = `${c.screen}${c.kind ? ' ' + c.kind : ''}${c.sample ? ' ' + c.sample : ''}${c.phase ? ' ' + c.phase : ''} t${c.tier} ${width}x${height}`
      const problems = [...r.problems]
      if (attr !== c.palette) problems.push(`palette ${c.palette} ${c.theme}: data-palette on the root is "${attr}"`)
      for (const e of errors) problems.push(`palette ${c.palette} ${c.theme}: console error ${e.slice(0, 100)}`)
      const key = `${c.palette} ${c.theme}`
      const l = (lowest[key] ||= { text: { ratio: 99 }, icon: { ratio: 99 } })
      if (r.minText.ratio < l.text.ratio) l.text = { ...r.minText, where: label }
      if (r.minIcon.ratio < l.icon.ratio) l.icon = { ...r.minIcon, where: label }
      rows.push({ section: 'scan', ...c, result: problems.length ? 'FAIL' : 'PASS', note: problems.join('; ') })
      for (const p of problems) {
        const m = /^palette (\S+) (\S+): (.*?) is ([\d.]+):1, needs/.exec(p)
        const k = m && KNOWN.find(x => x.key === `${m[1]} ${m[2]}` && x.test(m[3]))
        if (k && Number(m[4]) >= k.floor) known.push(`${k.key}: ${k.note}: ${m[4]}:1`)
        else fail(`${p} [${label}]`)
      }
    }
    await context.close()
  }
  await Promise.all(Array.from({ length: Number(process.env.PALETTE_WORKERS || 4) }, worker))

  if (known.length) { const counts = {}; for (const k of known) counts[k] = (counts[k] || 0) + 1; console.log('Known findings in the default palette (predate palettes, not failed, floor enforced):'); console.table(counts) }
  console.log('Lowest contrast measured (text needs 4.5, bold 24px and up needs 3, icons need 3):')
  console.table(Object.fromEntries(Object.entries(lowest).sort().map(([k, v]) => [k, { 'lowest text': v.text.ratio.toFixed(2), 'text pair': v.text.pair, 'lowest icon': v.icon.ratio === 99 ? '' : v.icon.ratio.toFixed(2), 'icon pair': v.icon.pair ?? '' }])))

  // ---- 4. Report only: progress fill versus track, and colour distance under simulated deuteranopia. ----
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const report = []
    const close = []
    for (const p of palettes) {
      await load(page, `${BASE}/preview.html?screen=question&motion=off&palette=${p.id}`); await page.waitForSelector('main')
      for (const theme of themes) {
        const t = await page.evaluate(theme => {
          document.documentElement.dataset.theme = theme
          const probe = document.createElement('div'); document.body.append(probe)
          const get = n => { probe.style.backgroundColor = ''; probe.style.backgroundColor = `var(${n})`; return getComputedStyle(probe).backgroundColor }
          const out = { line: get('--line'), page: get('--page'), okFill: get('--ok-fill'), noFill: get('--no-fill'), okBorder: get('--ok-border'), noBorder: get('--no-border') }
          for (const tier of ['1', '2', '3']) { document.documentElement.dataset.tier = tier; out[`tier${tier}`] = get('--tier') }
          probe.remove(); return out
        }, theme)
        const c = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, parseRgb(v)]))
        const progress = ratio(c.tier2, c.line)
        report.push({ palette: p.id, theme, 'progress fill vs track': progress.toFixed(2) })
        const pairs = [['tier 1 vs tier 2', c.tier1, c.tier2], ['tier 1 vs tier 3', c.tier1, c.tier3], ['tier 2 vs tier 3', c.tier2, c.tier3], ['correct vs not correct (border)', c.okBorder, c.noBorder], ['correct vs not correct (fill)', c.okFill, c.noFill]]
        for (const [what, a, b] of pairs) { const d = deltaE(deuteranopia(a), deuteranopia(b)); if (d < 20) close.push({ palette: p.id, theme, pair: what, 'deltaE under deuteranopia': d.toFixed(1), 'normal vision deltaE': deltaE(a, b).toFixed(1) }) }
      }
    }
    console.log('Report only: progress fill (the tier colour) against its track (the line colour), contrast ratio:'); console.table(report)
    console.log(close.length ? 'Report only: pairs under deltaE 20 (CIE76) under simulated deuteranopia. The icon and the label carry the meaning there:' : 'Report only: no pair is under deltaE 20 under simulated deuteranopia.')
    if (close.length) console.table(close)
    await context.close()
  }
} finally {
  if (browser) await browser.close()
  server.kill()
}

const csv = v => `"${String(v ?? '').replaceAll('"', '""')}"`
await writeFile('shots/palette-summary.csv', ['section,palette,theme,tier,width,height,screen,kind,sample,phase,result,note', ...rows.map(r => [r.section, r.palette ?? '', r.theme ?? '', r.tier ?? '', r.width ?? '', r.height ?? '', r.screen ?? r.what ?? '', r.kind ?? '', r.sample ?? '', r.phase ?? '', r.result, r.note].map(csv).join(','))].join('\n'))
for (const r of rows.filter(r => r.section === 'regression')) console.log(`${r.result}  regression: ${r.what}: ${r.note}`)
if (failures.length) {
  const unique = [...new Set(failures)]
  console.table(unique.slice(0, 40).map(message => ({ message })))
  console.error(`Palette check FAILED: ${unique.length} problem${unique.length === 1 ? '' : 's'}${unique.length > 40 ? ' (first 40 shown)' : ''}. See shots/palette-summary.csv`)
  process.exitCode = 1
} else console.log(`Palette check passed: ${rows.filter(r => r.section === 'scan').length} pages across ${palettes.length} palettes, light and dark, tiers ${tiers.join(', ')}.`)
