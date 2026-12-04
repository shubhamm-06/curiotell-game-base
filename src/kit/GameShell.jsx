import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { createFaces } from './character.js'
import { track, setTrackGameId } from './track.js'
import { host, listenToHost, setHostGameId } from './bridge.js'
import { initAudio, loadAllSounds, playBgm, playEvent, stopBgm } from './audio/index.js'
import { loadPicture } from './pictures.js'
import { IntroScreen, QuestionScreen, SceneScreen, LearnScreen, EndScreen } from './screens/Screens.jsx'
import { useMotionMode, useMotionPreset } from './motion-provider.jsx'
import { applyPalette } from './palette.js'
import { isFirstScene, normalizeGame, progressAt, questionCount, questionsBefore, resolveFacts, stepType } from './steps.js'
import { loadProgress, saveProgress, setProgressStorageKey } from './progress.js'
import { requestFullscreen, RotateOverlay } from './fullscreen.js'
import { armTapGuard } from './tapGuard.js'
import { MenuOverlay } from './MenuOverlay.jsx'
import { PrimaryButton } from './parts/Parts.jsx'

const initial = { index: 0, tapped: null, tries: 0, phase: 'intro', stars: 0 }
const phaseFor = type => (type === 'question' ? 'answer' : 'view')
function reducer(state, action) {
  switch (action.type) {
    case 'PLAY': return { ...state, phase: phaseFor(action.nextType) }
    case 'PICK': if (state.phase !== 'answer') return state; return { ...state, tapped: action.index, tries: state.tries + 1, phase: action.correct ? 'right' : 'wrong', stars: state.stars + (action.correct ? 1 : 0) }
    case 'CONTINUE': return state.index + 1 >= action.count ? { ...state, phase: 'end' } : { ...state, index: state.index + 1, tapped: null, tries: 0, phase: phaseFor(action.nextType) }
    case 'RESTART_STEP': return { ...state, tapped: null, tries: 0, stars: state.stars - (state.phase === 'right' ? 1 : 0), phase: phaseFor(action.stepType) }
    case 'REPLAY':
    case 'CLOSE': return initial
    default: return state
  }
}

/** @param {{game:object}} props */
export function GameShell({ game: source }) {
  const game = useMemo(() => normalizeGame(source), [source])
  const meta = game.meta ?? { id: game.id, title: game.title, storage: { save: `curiotell.${game.id}.save.v1`, audio: `curiotell.${game.id}.audio.v1`, review: `curiotell.${game.id}.review.v1` } }
  const steps = game.steps
  const [state, dispatch] = useReducer(reducer, null, () => {
    setProgressStorageKey(meta.storage.save)
    const saved = loadProgress()
    return { ...initial, index: Math.min(saved.stepIndex, Math.max(0, steps.length - 1)), stars: saved.stars }
  })
  const [assetStatus, setAssetStatus] = useState('loading')
  const [failedAssets, setFailedAssets] = useState([])
  const [assetAttempt, setAssetAttempt] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const motionMode = useMotionMode()
  const screenPreset = useMotionPreset('B1', 'screen')
  const faces = useMemo(() => createFaces(game.character), [game.character])
  const step = steps[state.index]
  const type = stepType(step)
  const total = questionCount(steps)
  const questionNumber = type === 'question' ? questionsBefore(steps, state.index) + 1 : questionsBefore(steps, state.index)
  const startedAt = useRef(0)
  const stepStartedAt = useRef(0)
  const readySent = useRef(false)
  const completeSent = useRef(false)
  const lastProgressStep = useRef(-1)

  const pick = useCallback(index => { playEvent('ui.select'); dispatch({ type: 'PICK', index, correct: step.right.includes(index) }) }, [step])
  const advance = useCallback(() => {
    if (stepType(steps[state.index]) === 'question') track('step_completed', { step: questionsBefore(steps, state.index) + 1, tries: state.tries, hint_used: false, seconds: Math.max(0, Math.round((Date.now() - stepStartedAt.current) / 1000)) }, game)
    playEvent('ui.confirm')
    stepStartedAt.current = Date.now()
    dispatch({ type: 'CONTINUE', count: steps.length, nextType: stepType(steps[state.index + 1]) })
  }, [steps, state.index, state.tries, game])
  const close = useCallback(() => {
    track('game_quit', { step: Math.max(questionNumber, 1) }, game)
    playEvent('ui.tap'); stopBgm(); setMenuOpen(false)
    dispatch({ type: 'CLOSE' })
  }, [questionNumber, game])
  const restartStep = useCallback(() => {
    playEvent('ui.tap')
    stepStartedAt.current = Date.now()
    dispatch({ type: 'RESTART_STEP', stepType: type })
  }, [type])

  useEffect(() => {
    setHostGameId(meta.id)
    setTrackGameId(meta.id)
    setProgressStorageKey(meta.storage.save)
    document.title = meta.title
    const stopListening = listenToHost()
    return stopListening
  }, [meta.id, meta.title, meta.storage.save])
  useEffect(() => {
    const tier = ({ '6-8': '1', '8-11': '2', '11-15': '3' })[game.tier] || game.tier
    document.documentElement.dataset.tier = tier || '2'
    document.documentElement.dataset.theme = game.theme || 'light'
    applyPalette(new URLSearchParams(location.search).get('palette') ?? game.palette)
  }, [game.tier, game.theme, game.palette])
  useEffect(() => {
    let cancelled = false
    let timeoutId
    const pictures = [...new Set([game.illustration, 'trophy', 'glowing_star', ...steps.filter(item => stepType(item) === 'question').flatMap(item => item.opts.map(option => typeof option === 'string' ? null : option.img))].filter(Boolean))]
    const load = Promise.all([
      Promise.all(pictures.map(async name => await loadPicture(name, { timeoutMs: 7000 }) ? null : `picture:${name}`)),
      loadAllSounds({ timeoutMs: 10000 })
    ]).then(([pictureFailures, soundFailures]) => ({ failures: [...pictureFailures.filter(Boolean), ...soundFailures.map(key => `sound:${key}`)] }))
    const timeout = new Promise(resolve => { timeoutId = setTimeout(() => resolve({ failures: ['asset-timeout'] }), 30000) })
    Promise.race([load, timeout]).then(({ failures }) => {
      if (cancelled) return
      setFailedAssets(failures)
      setAssetStatus(failures.length ? 'failed' : 'ready')
    }).catch(() => {
      if (!cancelled) { setFailedAssets(['asset-load']); setAssetStatus('failed') }
    })
    return () => { cancelled = true; clearTimeout(timeoutId) }
  }, [game, steps, assetAttempt])
  useEffect(() => { if (assetStatus === 'ready') saveProgress({ stepIndex: state.index, stars: state.stars }) }, [assetStatus, state.index, state.stars])
  useEffect(() => initAudio({ storageKey: meta.storage.audio }), [meta.storage.audio])
  useEffect(() => {
    if (assetStatus !== 'ready' || readySent.current) return
    readySent.current = true
    track('game_opened', {}, game)
    host('ready', { title: meta.title })
  }, [assetStatus, game, meta.title])
  useEffect(() => {
    if (assetStatus === 'ready' && state.phase !== 'intro' && state.index !== lastProgressStep.current) {
      lastProgressStep.current = state.index
      host('progress', { step: state.index + 1, total: steps.length })
    }
  }, [assetStatus, state.phase, state.index, steps.length])
  useEffect(() => {
    if (state.phase === 'right') playEvent('feedback.right')
    else if (state.phase === 'wrong') playEvent('feedback.wrong')
    else if (state.phase === 'end') { stopBgm(); playEvent('finish.celebrate') }
  }, [state.phase, state.index])
  useEffect(() => {
    if (state.phase !== 'end' || completeSent.current) return
    completeSent.current = true
    const seconds = startedAt.current ? Math.max(0, Math.round((Date.now() - startedAt.current) / 1000)) : 0
    track('game_completed', { seconds }, game)
    host('complete', { stars: state.stars, max: total })
  }, [state.phase, state.stars, game, total])
  useEffect(() => {
    if (state.phase === 'intro') completeSent.current = false
  }, [state.phase])
  useLayoutEffect(() => { armTapGuard() }, [state.phase, state.index])
  useEffect(() => {
    function key(event) {
      if (window.matchMedia('(min-width: 600px)').matches && state.phase === 'answer' && event.key >= '1' && event.key <= '3') {
        const index = Number(event.key) - 1
        if (index < step.opts.length) pick(index)
        return
      }
      if ((event.key === 'Enter' || event.key === ' ') && ['right', 'wrong', 'view'].includes(state.phase)) { event.preventDefault(); advance() }
      if (event.key === 'Escape') { if (menuOpen) setMenuOpen(false); else close() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [state.phase, step, pick, advance, close, menuOpen])

  const screen = state.phase === 'intro' ? 'intro' : state.phase === 'end' ? 'end' : type
  const overlays = <><RotateOverlay/><MenuOverlay open={menuOpen} onClose={() => setMenuOpen(false)} onBack={close} onRestart={restartStep}/></>
  if (assetStatus !== 'ready') return <>{<main role={assetStatus === 'failed' ? 'alert' : 'status'} className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-page p-6 text-ink"><p className="m-0 font-body text-lg font-bold">{assetStatus === 'failed' ? 'Some pieces did not load.' : 'Loading your game...'}</p>{assetStatus === 'failed' && <><p className="m-0 max-w-lg break-words text-center font-body text-sm text-muted">{failedAssets.join(', ')}</p><PrimaryButton label="Try again" onClick={() => { setAssetStatus('loading'); setFailedAssets([]); setAssetAttempt(value => value + 1) }}/></>}</main>}{overlays}</>

  const progress = progressAt(steps, state.index, ['right', 'wrong'].includes(state.phase))
  const bar = { index: progress.current, total: progress.total, stars: state.stars, answered: progress.answered, onClose: close, onMenu: () => setMenuOpen(true) }
  const play = () => {
    startedAt.current = Date.now()
    stepStartedAt.current = Date.now()
    track('game_started', {}, game)
    playEvent('ui.confirm')
    void requestFullscreen()
    playBgm('music-main')
    dispatch({ type: 'PLAY', nextType: stepType(steps[state.index]) })
  }
  const content = screen === 'intro'
    ? <IntroScreen title={meta.title} ageLabel={meta.ageLabel || game.ageLabel} meta={game.introMeta} illustration={game.illustration} onPlay={play}/>
    : screen === 'end'
      ? <EndScreen stars={state.stars} total={total} line={game.endLine} onReplay={() => { track('replay_tapped', {}, game); playEvent('ui.confirm'); dispatch({ type: 'REPLAY' }) }}/>
      : screen === 'scene'
        ? <SceneScreen {...bar} lines={step.lines} facts={resolveFacts(step, game.scenes)} first={isFirstScene(steps, state.index)} onContinue={advance} faces={faces}/>
        : screen === 'learn'
          ? <LearnScreen {...bar} term={step.term} text={step.text} example={step.example} onContinue={advance} faces={faces}/>
          : <QuestionScreen question={{ ...step, facts: resolveFacts(step, game.scenes) }} index={progress.current} total={total} stars={state.stars} phase={state.phase} tapped={state.tapped} onPick={pick} onContinue={advance} onClose={close} onMenu={() => setMenuOpen(true)} faces={faces}/>
  const rendered = motionMode === 'off' ? content : <AnimatePresence mode="sync" initial={false}><m.div key={screen === 'question' || screen === 'intro' || screen === 'end' ? screen : `${screen}-${state.index}`} data-motion="B1" className={screen === 'end' ? 'relative min-h-[100dvh] overflow-visible' : 'fixed inset-0 h-[100dvh] overflow-clip'} variants={screenPreset} initial="initial" animate="animate" exit="exit">{content}</m.div></AnimatePresence>
  return <>{rendered}{overlays}</>
}
