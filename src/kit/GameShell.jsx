import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { createFaces } from './character.js'
import { track, setTrackGameId } from './track.js'
import { host, listenToHost, setHostGameId } from './bridge.js'
import { initAudio, loadAllSounds, playBgm, playEvent, stopBgm } from './audio/index.js'
import { loadPicture } from './pictures.js'
import { IntroScreen, QuestionScreen, SceneScreen, LearnScreen, EndScreen } from './screens/Screens.jsx'
import { PayScreen, CompareScreen } from './screens/PayScreens.jsx'
import { useCalm, useMotionMode, useMotionPreset } from './motion-provider.jsx'
import { payTravelMs } from './motion.js'
import { isFirstScene, isProgressStep, normalizeGame, payStepIndex, progressAt, questionCount, questionsBefore, resolveFacts, stepType } from './steps.js'
import { answeredIn, initial, reducer } from './gameState.js'
import { markCompleted, setCompletionKey } from './completion.js'
import { requestFullscreen, RotateOverlay } from './fullscreen.js'
import { armTapGuard } from './tapGuard.js'
import { PrimaryButton } from './parts/Parts.jsx'

/** @param {{game:object}} props */
export function GameShell({ game: source }) {
  const game = useMemo(() => normalizeGame(source), [source])
  const meta = game.meta ?? { id: game.id, title: game.title, storage: { done: `curiotell.${game.id}.done.v1`, audio: `curiotell.${game.id}.audio.v1`, review: `curiotell.${game.id}.review.v1` } }
  const steps = game.steps
  // Play always starts at step 1. Nothing is restored: close and refresh both return to the intro.
  const [state, dispatch] = useReducer(reducer, initial)
  const [assetStatus, setAssetStatus] = useState('loading')
  const [failedAssets, setFailedAssets] = useState([])
  const [assetAttempt, setAssetAttempt] = useState(0)
  const motionMode = useMotionMode()
  const screenPreset = useMotionPreset('B1', 'screen')
  const faces = useMemo(() => createFaces(), [])
  const calm = useCalm()
  const step = steps[state.index]
  const type = stepType(step)
  const total = questionCount(steps)
  const questionNumber = isProgressStep(step) ? questionsBefore(steps, state.index) + 1 : questionsBefore(steps, state.index)
  const startedAt = useRef(0)
  const stepStartedAt = useRef(0)
  const readySent = useRef(false)
  const completeSent = useRef(false)
  const lastProgressStep = useRef(-1)

  const payIndex = type === 'compare' ? payStepIndex(steps, state.index) : -1
  const pick = useCallback(index => { playEvent('ui.select'); dispatch({ type: 'PICK', index, correct: step.right.includes(index), retry: step.retry === true }) }, [step])
  const advance = useCallback(() => {
    if (isProgressStep(steps[state.index])) track('step_completed', { step: questionsBefore(steps, state.index) + 1, tries: Math.max(state.tries, type === 'compare' ? 1 : 0), hint_used: state.hintUsed, seconds: Math.max(0, Math.round((Date.now() - stepStartedAt.current) / 1000)) }, game)
    playEvent('ui.confirm')
    stepStartedAt.current = Date.now()
    dispatch({ type: 'CONTINUE', count: steps.length, nextType: stepType(steps[state.index + 1]), fromType: stepType(steps[state.index]) })
  }, [steps, state.index, state.tries, state.hintUsed, game, type])
  // Pay step. Sounds for Pay and for a right prediction come from the phase effect below, so a repeated tap cannot play them twice.
  const payItem = useCallback(item => { playEvent('ui.select'); dispatch({ type: 'PAY_ITEM', item }) }, [])
  const predict = useCallback(index => { playEvent('ui.select'); dispatch({ type: 'PAY_PREDICT', index, step }) }, [step])
  const doPay = useCallback(() => dispatch({ type: 'PAY_PAY', step }), [step])
  /** The gold button and the Enter key do the same thing in every phase. */
  const primary = useCallback(() => {
    const { phase } = state
    if (type === 'pay') { if (phase === 'right') doPay(); else if (phase === 'paid') advance() } // while it moves (paying) the button does nothing
    else if (['right', 'wrong', 'view'].includes(phase)) advance()
  }, [state, type, doPay, advance])
  const close = useCallback(() => {
    track('game_quit', { step: Math.max(questionNumber, 1) }, game)
    playEvent('ui.tap'); stopBgm()
    dispatch({ type: 'CLOSE' })
  }, [questionNumber, game])

  useEffect(() => {
    setHostGameId(meta.id)
    setTrackGameId(meta.id)
    setCompletionKey(meta.storage.done)
    document.title = meta.title
    const stopListening = listenToHost()
    return stopListening
  }, [meta.id, meta.title, meta.storage.done])
  useEffect(() => {
    const tier = ({ '6-8': '1', '8-11': '2', '11-15': '3' })[game.tier] || game.tier
    document.documentElement.dataset.tier = tier || '2'
  }, [game.tier])
  useEffect(() => {
    let cancelled = false
    let timeoutId
    const pictures = [...new Set([game.illustration, 'trophy', 'glowing_star', ...steps.filter(item => stepType(item) === 'question').flatMap(item => item.opts.flatMap(option => [option.img, option.item])), ...steps.filter(item => stepType(item) === 'scene').flatMap(item => (item.art ?? []).map(part => part.img)), ...steps.filter(item => stepType(item) === 'pay').flatMap(item => [...item.items.map(it => it.img), 'backpack'])].filter(Boolean))]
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
    else if (state.phase === 'paying') playEvent('coin.drop')
    else if (state.phase === 'end') { stopBgm(); playEvent('finish.celebrate') }
  }, [state.phase, state.index])
  // A not quite try that keeps the step open (retry question or pay prediction) plays the hint sound.
  useEffect(() => { if (state.misses > 0) playEvent('ui.hint') }, [state.misses])
  // The paying phase lasts as long as the travel (instant with reduced motion). Leaving the phase early cancels the timer.
  useEffect(() => {
    if (state.phase !== 'paying') return undefined
    const timer = setTimeout(() => dispatch({ type: 'PAY_DONE' }), calm ? 0 : payTravelMs() + 60)
    return () => clearTimeout(timer)
  }, [state.phase, calm])
  useEffect(() => {
    if (state.phase !== 'end' || completeSent.current) return
    completeSent.current = true
    markCompleted()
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
      if (window.matchMedia('(min-width: 600px)').matches && state.phase === 'answer' && event.key >= '1' && event.key <= '4') {
        const index = Number(event.key) - 1
        if (type === 'question' && index < step.opts.length) pick(index)
        else if (type === 'pay' && state.choice === null && index < step.items.length) payItem(index)
        else if (type === 'pay' && state.choice !== null && index < step.choices.length) predict(index)
        return
      }
      if ((event.key === 'Enter' || event.key === ' ') && ['right', 'wrong', 'view', 'paid'].includes(state.phase)) {
        // A focused button that is not the gold one (a coin or a choice) keeps its own Enter and Space.
        const button = event.target instanceof Element ? event.target.closest('button') : null
        if (button && !button.hasAttribute('data-primary')) return
        event.preventDefault(); primary()
      }
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [state.phase, state.choice, type, step, pick, predict, payItem, primary, close])

  const screen = state.phase === 'intro' ? 'intro' : state.phase === 'end' ? 'end' : type
  const overlays = <RotateOverlay/>
  if (assetStatus !== 'ready') return <>{<main role={assetStatus === 'failed' ? 'alert' : 'status'} className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-page p-6 text-ink"><p className="m-0 font-body text-lg font-bold">{assetStatus === 'failed' ? 'Some pieces did not load.' : 'Loading your game...'}</p>{assetStatus === 'failed' && <><p className="m-0 max-w-lg break-words text-center font-body text-sm text-muted">{failedAssets.join(', ')}</p><PrimaryButton label="Try again" onClick={() => { setAssetStatus('loading'); setFailedAssets([]); setAssetAttempt(value => value + 1) }}/></>}</main>}{overlays}</>

  const progress = progressAt(steps, state.index, answeredIn(step, state.phase))
  const bar = { index: progress.current, total: progress.total, stars: state.stars, answered: progress.answered, onClose: close }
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
        ? <SceneScreen {...bar} lines={step.lines} art={step.art} guide={step.guide} facts={resolveFacts(step, game.scenes)} first={isFirstScene(steps, state.index)} onContinue={advance} faces={faces}/>
        : screen === 'learn'
          ? <LearnScreen {...bar} term={step.term} text={step.text} example={step.example} guide={step.guide} onContinue={advance} faces={faces}/>
          : screen === 'pay'
            ? <PayScreen step={step} index={progress.current} total={total} stars={state.stars} phase={state.phase} choice={state.choice} predicted={state.predicted} miss={state.miss} onItem={payItem} onPredict={predict} onPay={doPay} onContinue={advance} onClose={close} faces={faces}/>
            : screen === 'compare'
              ? <CompareScreen step={step} pay={steps[payIndex]} choice={state.choice} index={progress.current} total={total} stars={state.stars} onContinue={advance} onClose={close} faces={faces}/>
              : <QuestionScreen question={{ ...step, facts: resolveFacts(step, game.scenes) }} index={progress.current} total={total} stars={state.stars} phase={state.phase} tapped={state.tapped} miss={state.miss} onPick={pick} onContinue={advance} onClose={close} faces={faces}/>
  const rendered = motionMode === 'off' ? content : <AnimatePresence mode="sync" initial={false}><m.div key={screen === 'intro' || screen === 'end' ? screen : `${screen}-${state.index}`} data-motion="B1" className="fixed inset-0 h-[100dvh] overflow-clip" variants={screenPreset} initial="initial" animate="animate" exit="exit">{content}</m.div></AnimatePresence>
  return <>{rendered}{overlays}</>
}
