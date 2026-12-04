import { useEffect, useState } from 'react'
import { QuestionScreen, IntroScreen, SceneScreen, LearnScreen, EndScreen } from '../kit/screens/Screens.jsx'
import { createFaces } from '../kit/character.js'
import { samples, sampleScenes, sampleStep } from './samples.js'
import { resolveFacts } from '../kit/steps.js'
import { celebrateQuestion } from '../kit/celebrate.js'
import { useMotionMode } from '../kit/motion-provider.jsx'
import { useReducedMotion } from 'motion/react'
import { applyPalette } from '../kit/palette.js'
import { game } from '../content.js'

// One screen from the URL: screen (intro, question, scene, learn, end), kind, sample, phase, tier, theme, palette, character,
// stars, index (the question progress shown in the top bar) and total. Scene and learn screens have no phases.
const transitionIds = ['A4', 'A6', 'A7', 'A8', 'A9', 'A10', 'A11']
const defaults = { question: 'normal', scene: 'plan-scene', learn: 'learn-refund' }

export function Preview() {
  const p = new URLSearchParams(location.search)
  const screen = p.get('screen') || 'question'
  const kind = p.get('kind') || 'amount'
  const name = samples[p.get('sample')] ? p.get('sample') : defaults[screen] || 'normal'
  const phase = p.get('phase') || 'answer'
  const tier = p.get('tier') || samples[name].tier || '2'
  const theme = p.get('theme') || 'light'
  const character = p.get('character') || 'mira'
  const stars = Number(p.get('stars') || '2')
  const index = Number(p.get('index') ?? 1)
  const total = Number(p.get('total') || 5)
  const replayKey = p.get('replayKey') || '1'
  const replay = p.get('replay')
  const step = sampleStep(name, kind)
  const firstWrong = step.opts ? step.opts.findIndex((_, i) => !step.right.includes(i)) : 0
  const tapped = Number(p.get('tapped') ?? (phase === 'right' ? step.right?.[0] : firstWrong))
  const mode = useMotionMode()
  const reduced = useReducedMotion()
  const [activePhase, setActivePhase] = useState(transitionIds.includes(replay) ? 'answer' : phase)
  const [activeStars, setActiveStars] = useState(replay === 'A10' ? Math.max(0, stars - 1) : stars)
  useEffect(() => { document.documentElement.dataset.theme = theme; document.documentElement.dataset.tier = tier }, [theme, tier])
  const palette = p.get('palette') // no value or an unknown id means the default palette (slate)
  useEffect(() => { applyPalette(palette) }, [palette])
  useEffect(() => {
    if (transitionIds.includes(replay)) requestAnimationFrame(() => { setActivePhase(phase); setActiveStars(stars) })
  }, [replay, replayKey, phase, stars])
  useEffect(() => {
    if (replay === 'A6' && activePhase === 'right' && mode !== 'reduced' && mode !== 'off' && (mode === 'full' || !reduced)) requestAnimationFrame(() => {
      const badge = document.querySelector('[data-badge="true"]')
      if (badge) celebrateQuestion(badge)
    })
  }, [replay, replayKey, mode, reduced, activePhase])
  const faces = createFaces({ id: character })
  const bar = { index, total, stars: activeStars, onClose: () => {}, onContinue: () => {}, faces }
  if (screen === 'intro') return <IntroScreen title={game.meta.title} ageLabel={game.meta.ageLabel} meta={game.introMeta} illustration={game.illustration} onPlay={() => {}}/>
  if (screen === 'end') return <EndScreen stars={stars} total={3} line="Great choices build skills." onReplay={() => {}}/>
  if (screen === 'scene') return <SceneScreen {...bar} lines={step.lines} facts={resolveFacts(step, sampleScenes)} first={p.get('first') !== '0'}/>
  if (screen === 'learn') return <LearnScreen {...bar} term={step.term} text={step.text} example={step.example}/>
  return <QuestionScreen question={{ ...step, facts: resolveFacts(step, sampleScenes) }} index={index} total={total} stars={activeStars} phase={activePhase} tapped={tapped} onPick={() => {}} onContinue={() => {}} onClose={() => {}} faces={faces}/>
}
