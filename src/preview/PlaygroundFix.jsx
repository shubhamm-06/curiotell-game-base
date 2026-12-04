import { useEffect, useRef, useState } from 'react'
import { KIT_VERSION } from '../kit/version.js'
import { AnswerTile, Character, ExampleCard, FactGrid, NoteCard, PrimaryButton, TopBar, VerdictStrip } from '../kit/parts/Parts.jsx'
import { samples, sampleNames, sampleType } from './samples.js'
import { CHARACTERS, EXPRESSIONS, createFaces } from '../kit/character.js'
import { catalogue } from '../kit/motion.js'
import { PALETTES } from '../kit/palettes.js'
import { applyPalette } from '../kit/palette.js'
import { AUDIO_EVENTS, SOUND_KEYS, initAudio, playBgm, playEvent, stopBgm, unlockAudio, useAudio } from '../kit/audio/index.js'

// The density level (0 to 3) is written by the kit on the screen root inside the frame. The frame is on the same origin, so it is read from there.
function PreviewFrame({ src, width, height, onDensity }) {
  const [scale, setScale] = useState(1)
  const frame = useRef(null)
  useEffect(() => {
    const element = frame.current
    let observer = null
    const read = () => onDensity(element.contentDocument?.querySelector('main')?.dataset.density ?? '')
    const attach = () => {
      observer?.disconnect()
      const doc = element.contentDocument
      if (!doc?.documentElement) return
      read()
      observer = new MutationObserver(read)
      observer.observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-density'] })
    }
    element.addEventListener('load', attach)
    attach()
    return () => { element.removeEventListener('load', attach); observer?.disconnect() }
  }, [src, onDensity])
  useEffect(() => {
    const fit = () => setScale(Math.min(1, Math.max(0.3, (window.innerHeight - 230) / (height + 4))))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [height])
  return <div className="mx-auto my-5 overflow-visible" style={{ width: (width + 4) * scale, height: (height + 4) * scale }}><iframe ref={frame} title="Screen preview" src={src} width={width} height={height} className="origin-top-left rounded-2xl border-2 border-line shadow-lg" style={{ transform: `scale(${scale})` }} /></div>
}

// The same three sample answers are used in every state so Save and Share are always visible.
// Text only is the default. The icon rows keep the optional icon path visible.
const text = { amount: ['Spend', 'Save', 'Share'].map(label => ({ label })), list: ['Spend', 'Save', 'Share'].map(label => ({ label })), cards: [{ img: 'purse', label: 'Spend' }, { img: 'convenience_store', label: 'Save' }, { img: 'glowing_star', label: 'Share' }] }
const withIcons = ['shopping-cart', 'piggy-bank', 'gift'].map((icon, i) => ({ icon, label: text.amount[i].label }))
const rows = { amount: [['Text only', text.amount], ['With icons', withIcons]], list: [['Text only', text.list], ['With icons', withIcons]], cards: [['Picture and text', text.cards]] }
const stateNames = { default: 'Default', picked: 'Picked', correct: 'Correct', incorrect: 'Not quite', dimmed: 'Dimmed' }
const SWATCHES = [['page', 'Page'], ['surface', 'Surface'], ['line', 'Line'], ['ink', 'Ink'], ['muted', 'Muted'], ['tier1', 'Tier 1'], ['tier2', 'Tier 2'], ['tier3', 'Tier 3'], ['gold', 'Gold'], ['correct', 'Correct'], ['notCorrect', 'Not correct']]
// One phone sized screen, scaled down. The iframe loads preview.html with the palette in the URL, so every palette gets its own document.
function PaletteShot({ src, label }) {
  const scale = 0.5
  return <div style={{ width: 390 * scale + 4, height: 844 * scale + 4 }}><iframe title={label} src={src} width={390} height={844} loading="lazy" className="origin-top-left rounded-2xl border-2 border-line" style={{ transform: `scale(${scale})` }} /></div>
}
// Audio section: one button per event, plus music and sound toggles. Rapid repeats are dropped by the rate limit (coin.drop 500ms, others 60ms).
function AudioSection() {
  const { music, sfx, setMusicEnabled, setSfxEnabled } = useAudio()
  useEffect(() => initAudio(), [])
  /** @param {import('../kit/audio/events.js').AudioEventName} name */
  const play = name => { unlockAudio(); playEvent(name) }
  const toggle = 'flex items-center gap-2 font-body text-base font-extrabold'
  return <section className="my-6 rounded-2xl border-2 border-line bg-surface p-4" aria-labelledby="audio-title">
    <h2 id="audio-title" className="m-0 font-display text-2xl font-bold">Audio</h2>
    <p className="m-0 font-body text-sm font-bold text-muted">{SOUND_KEYS.length} sound files found. Each button plays the sound attached to that event. Games call playEvent(name) only.</p>
    <div className="mt-3 flex flex-wrap items-center gap-4">
      <label className={toggle}><input type="checkbox" checked={music} onChange={event => setMusicEnabled(event.target.checked)}/> Music</label>
      <label className={toggle}><input type="checkbox" checked={sfx} onChange={event => setSfxEnabled(event.target.checked)}/> Sounds</label>
      <button type="button" className="rounded-lg border-2 border-line bg-page px-3 py-1 font-body text-sm font-extrabold" onClick={() => { unlockAudio(); playBgm('music-main') }}>Play music</button>
      <button type="button" className="rounded-lg border-2 border-line bg-page px-3 py-1 font-body text-sm font-extrabold" onClick={stopBgm}>Stop music</button>
    </div>
    <div className="mt-3 flex flex-wrap gap-2">{Object.keys(AUDIO_EVENTS).map(name => <button key={name} type="button" className="rounded-lg border-2 border-line bg-page px-3 py-2 font-body text-sm font-extrabold" onClick={() => play(name)}>{name}</button>)}</div>
  </section>
}
const card = 'flex flex-col items-center gap-3 rounded-2xl border-2 border-line bg-surface p-4'
const caption = 'font-body text-sm font-bold text-muted'

export function Playground() {
  const [value, setValue] = useState({ screen: 'question', kind: 'amount', sample: 'facts2', phase: 'answer', tier: '2', theme: 'light', size: '390x844', character: 'mira', motion: 'full', palette: 'slate' })
  const [replay, setReplay] = useState({ id: '', key: '1' })
  const [density, setDensity] = useState('')
    const [width, height] = value.size.split('x').map(Number)
  useEffect(() => {
    document.documentElement.dataset.theme = value.theme
    document.documentElement.dataset.tier = value.tier
    applyPalette(value.palette)
  }, [value.theme, value.tier, value.palette])
  const suggested = PALETTES.find(p => p.id === value.palette)?.suggestedTheme
  // Sample choices depend on the screen. Choosing a sample also picks its tier (the plan samples for tier 3 use tier 3).
  const sampleChoices = screen => sampleNames.filter(name => sampleType(name) === screen)
  const update = (key, next) => setValue(current => {
    if (key === 'screen') { const choices = sampleChoices(next); const sample = choices.includes(current.sample) ? current.sample : choices[0] ?? current.sample; return { ...current, screen: next, sample, tier: samples[sample]?.tier ?? current.tier } }
    if (key === 'sample') return { ...current, sample: next, tier: samples[next]?.tier ?? current.tier }
    return { ...current, [key]: next }
  })
  const src = `/preview.html?${new URLSearchParams({ ...value, replay: replay.id, replayKey: replay.key })}`
  const replayAnimation = id => {
    const screen = id === 'B2' ? 'intro' : id === 'B3' || id === 'B4' ? 'end' : 'question'
    const phase = id === 'A4' || id === 'A6' || id === 'A9' || id === 'A10' || id === 'A11' ? 'right' : id === 'A7' || id === 'A8' ? 'wrong' : 'answer'
    setValue(current => ({ ...current, screen, phase, stars: id === 'A10' ? '3' : '2' }))
    setReplay({ id, key: String(Date.now()) })
  }
  const states = Object.keys(stateNames)
  return <main className="min-h-screen bg-page p-6 text-ink">
    {/* The game screens clip the page (index.css). The Playground is a long page, so it must scroll. This only applies to index.html. */}
    <style>{'html,body,#root{height:auto !important;overflow:auto !important}'}</style>
    <div className="mx-auto max-w-6xl">
      <h1 className="m-0 font-display text-3xl font-extrabold">CurioTell Playground <span className="text-base">Kit {KIT_VERSION}</span></h1>
      <div className="mt-4 flex flex-wrap gap-3">{Object.entries({ screen: ['intro', 'scene', 'learn', 'question', 'end'], ...(value.screen === 'question' ? { kind: ['amount', 'cards', 'list'] } : {}), ...(sampleChoices(value.screen).length ? { sample: sampleChoices(value.screen) } : {}), ...(value.screen === 'question' ? { phase: ['answer', 'right', 'wrong'] } : {}), tier: ['1', '2', '3'], theme: ['light', 'dark'], palette: PALETTES.map(p => p.id), size: ['360x640', '375x667', '390x844', '768x1024', '1280x720', '1366x768', '1920x1080'], character: CHARACTERS.map(c => c.id), motion: ['full', 'reduced', 'off'] }).map(([key, options]) => <label key={key} className="font-body font-bold">{key}<select className="ml-2 rounded-lg border-2 border-line bg-surface p-2" value={value[key]} onChange={event => update(key, event.target.value)}>{options.map(option => <option key={option} value={option}>{option==='wrong'?'Not quite':option==='right'?'Great job':key==='palette'?PALETTES.find(p => p.id === option).name:option}</option>)}</select>{key === 'size' && <span className="ml-2 font-body text-sm font-bold text-muted" aria-live="polite">{density === '' ? 'density n/a' : `density ${density}`}</span>}</label>)}</div>
      <PreviewFrame src={src} width={width} height={height} onDensity={setDensity} />
      {suggested && suggested !== value.theme && <p className="m-0 font-body text-sm font-bold text-muted">{PALETTES.find(p => p.id === value.palette).name} looks best in the {suggested} theme. <button type="button" className="rounded-lg border-2 border-line bg-surface px-3 py-1 font-bold text-ink" onClick={() => update('theme', suggested)}>Switch to {suggested}</button></p>}
      <section className="my-6 rounded-2xl border-2 border-line bg-surface p-4" aria-labelledby="palettes-title">
        <h2 id="palettes-title" className="m-0 font-display text-2xl font-bold">Palettes</h2>
        <p className="m-0 font-body text-sm font-bold text-muted">The question screen after a not quite tap, three-fact sample and stress sample, for every palette. Follows the theme and tier controls above ({value.theme}, tier {value.tier}).</p>
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">{PALETTES.map(p => {
          const query = (sample) => `/preview.html?${new URLSearchParams({ screen: 'question', kind: 'amount', sample, phase: 'wrong', tier: value.tier, theme: value.theme, palette: p.id, motion: 'off' })}`
          return <article key={p.id} className="rounded-2xl border-2 border-line bg-page p-3" aria-label={p.name}>
            <h3 className="m-0 font-display text-xl font-bold">{p.name}</h3>
            <p className="m-0 font-body text-sm font-bold text-muted">{p.description}</p>
            <div className="my-2 flex flex-wrap gap-1.5">{SWATCHES.map(([anchor, name]) => <span key={anchor} title={`${name} ${p[value.theme][anchor]}`} aria-label={`${name} ${p[value.theme][anchor]}`} className="inline-block h-6 w-6 rounded-full border-2 border-line" style={{ background: p[value.theme][anchor] }} />)}</div>
            <div className="flex flex-wrap justify-center gap-3"><PaletteShot src={query('facts3')} label={`${p.name}, three-fact sample`} /><PaletteShot src={query('worst')} label={`${p.name}, stress sample`} /></div>
          </article>
        })}</div>
      </section>
      <section className="my-6 rounded-2xl border-2 border-line bg-surface p-4" aria-labelledby="motion-title">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="motion-title" className="m-0 font-display text-2xl font-bold">Motion</h2><p className="m-0 font-body text-sm font-bold text-muted">Current mode: {value.motion}</p></div><label className="font-body font-bold">Mode<select className="ml-2 rounded-lg border-2 border-line bg-page p-2" value={value.motion} onChange={event => update('motion',event.target.value)}><option value="full">Full</option><option value="reduced">Reduced</option><option value="off">Off</option></select></label></div>
        <div className="mt-3 overflow-x-auto"><table className="w-full border-collapse text-left font-body"><thead><tr><th className="p-2">Animation</th><th className="p-2">Duration</th><th className="p-2">Replay</th></tr></thead><tbody>{catalogue.map(([id,name,duration])=><tr key={id} className="border-t border-line"><th scope="row" className="p-2 font-bold">{id} · {name}</th><td className="p-2 text-sm">{duration}</td><td className="p-2"><button type="button" className="pressable min-h-11 rounded-xl border-2 border-line bg-page px-4 font-bold" onClick={()=>replayAnimation(id)}>Replay</button></td></tr>)}</tbody></table></div>
      </section>
      <AudioSection />
      <h2 className="font-display text-2xl font-bold">Answer tiles</h2>
      <p className="font-body text-sm font-bold text-muted">Tiles are shown at their real phone size (327px wide).</p>
      {Object.entries(rows).map(([kind, kindRows]) => <section key={kind} className="mb-6">
        <h3 className="font-display text-xl font-bold capitalize">{kind}</h3>
        {kindRows.map(([title, answers]) => <div key={title} className="mb-4">
          <h4 className="m-0 mb-2 font-body text-base font-extrabold text-muted">{title}</h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{states.map(state => <div key={state} className={card}>
            <div className="flex w-full max-w-[327px] flex-col gap-2 pb-1">{answers.map(option => <AnswerTile key={option.label} kind={kind} label={option.label} img={option.img} icon={option.icon} state={state}/>)}</div>
            <span className={caption}>{kind} · {title.toLowerCase()} · {stateNames[state]} state</span>
          </div>)}</div>
        </div>)}
      </section>)}
      <h2 className="font-display text-2xl font-bold">Parts</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className={card}><VerdictStrip verdict="right" line="That choice works well."/><span className={caption}>Correct feedback</span></div>
        <div className={card}><VerdictStrip verdict="wrong" line="Think about the goal."/><span className={caption}>Not quite feedback</span></div>
        {['Phone', 'Tablet'].map((size, sizeIndex) => <section key={size} className="col-span-full flex flex-col items-center gap-3 rounded-2xl border-2 border-line bg-page p-4">
          <h3 className="m-0 font-display text-xl font-bold">{size} width</h3>
          <div className={`grid w-full gap-3 ${sizeIndex ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
          {[
          ['1 fact', [['Have', '₹500']]],
          ['2 facts', [['Have', '₹500'], ['Save first', '₹150']]],
          ['3 facts', [['Have', '₹500'], ['Save first', '₹150'], ['Spend today', '₹350']]],
          ['Long label', [['Money set aside', '₹500'], ['Save first', '₹150']]]
          ].map(([title, facts]) => <div key={title} className={card}>
            <div className="max-w-full" style={{ width: sizeIndex ? 640 : 327 }}><NoteCard facts={facts}/></div>
            <span className={caption}>Note card, {title.toLowerCase()}</span>
          </div>)}
          </div>
        </section>)}
        <div className={card}><div className="w-full max-w-[327px]"><FactGrid facts={[['Wallet', '₹80'], ['Account', '₹120'], ['Due Friday', '₹200']]}/></div><span className={caption}>Fact cards (scene screen, 1 to 3)</span></div>
        <div className={card}><div className="w-full max-w-[327px]"><ExampleCard icon="receipt" text="You paid ₹120 for a book. The shop gives it back."/></div><span className={caption}>Example card (learn screen)</span></div>
        <div className={card}><PrimaryButton label="Start"/><span className={caption}>Gold button, first scene</span></div>
        <div className={card}><PrimaryButton label="Next"/><span className={caption}>Gold button, later scenes</span></div>
        <div className={card}><PrimaryButton label="Got it"/><span className={caption}>Gold button, learn step</span></div>
        <div className={card}><PrimaryButton label="Play"/><span className={caption}>Gold button</span></div>
        <div className={card}><PrimaryButton label="Continue" variant="disabled"/><span className={caption}>Disabled button</span></div>
        <div className={card}><TopBar total={3} current={0} stars={0}/><span className={caption}>Progress at start</span></div>
        <div className={card}><TopBar total={3} current={2} stars={12}/><span className={caption}>Full progress</span></div>
      </div>
      <h2 className="mt-6 font-display text-2xl font-bold">Characters</h2>
      <p className="font-body text-sm font-bold text-muted">{CHARACTERS.length} characters, each with {Object.keys(EXPRESSIONS).length} faces. Use the character control above to try one in the preview.</p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">{CHARACTERS.map(c => { const faces = createFaces({ id: c.id }); return <div key={c.id} className={card}>
        <div className="flex w-full justify-around gap-2">{Object.keys(EXPRESSIONS).map(expression => <figure key={expression} className="m-0 flex flex-col items-center gap-1"><Character expression={expression} faces={faces} className="h-28 w-28 md:h-28 md:w-28"/><figcaption className={`${caption} capitalize`}>{expression === 'oops' ? 'Thinking' : expression}</figcaption></figure>)}</div>
        <span className="font-display text-lg font-bold">{c.name}</span>
      </div> })}</div>
    </div>
  </main>
}
