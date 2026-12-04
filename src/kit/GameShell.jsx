import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { validateGame } from './schema.js'
import { createFaces } from './character.js'
import { track } from './track.js'
import { sendComplete } from './bridge.js'
import { initAudio, playBgm, playEvent, stopBgm } from './audio/index.js'
import { getPicture } from './pictures.js'
import { IntroScreen, QuestionScreen, SceneScreen, LearnScreen, EndScreen } from './screens/Screens.jsx'
import { useMotionMode, useMotionPreset } from './motion-provider.jsx'
import { applyPalette } from './palette.js'
import { isFirstScene, normalizeGame, progressAt, questionCount, questionsBefore, resolveFacts, stepType } from './steps.js'

// A game is a flat list of steps: question (default), scene or learn. Only question steps change
// the progress bar and the star count, and only question steps send step_completed.
// Phases: intro, answer, right, wrong (questions), view (scene and learn), end.
const initial = { index: 0, tapped: null, phase: 'intro', stars: 0 }
const phaseFor = type => (type === 'question' ? 'answer' : 'view')
function reducer(state, action) {
  switch (action.type) {
    case 'PLAY': return { ...state, phase: phaseFor(action.nextType) }
    case 'PICK': if (state.phase !== 'answer') return state; return { ...state, tapped: action.index, phase: action.correct ? 'right' : 'wrong', stars: state.stars + (action.correct ? 1 : 0) }
    case 'CONTINUE': return state.index + 1 >= action.count ? { ...state, phase: 'end' } : { ...state, index: state.index + 1, tapped: null, phase: phaseFor(action.nextType) }
    case 'REPLAY':
    case 'CLOSE': return initial
    default: return state
  }
}

export function GameShell({ game: source }) {
  const game = useMemo(() => normalizeGame(source), [source])
  const steps = game.steps
  const [state, dispatch] = useReducer(reducer, initial)
  const [ready, setReady] = useState(false)
  const faces = useMemo(() => createFaces(game.character), [game.character])
  const step = steps[state.index]
  const type = stepType(step)
  const total = questionCount(steps)
  const questionNumber = type === 'question' ? questionsBefore(steps, state.index) + 1 : questionsBefore(steps, state.index)
  const pick = useCallback(index => { playEvent('ui.select'); dispatch({ type: 'PICK', index, correct: step.right.includes(index) }) }, [step])
  const advance = useCallback(() => {
    if (stepType(steps[state.index]) === 'question') track('step_completed', { question: questionsBefore(steps, state.index) + 1, correct: state.phase === 'right' }, game)
    playEvent('ui.confirm')
    dispatch({ type: 'CONTINUE', count: steps.length, nextType: stepType(steps[state.index + 1]) })
  }, [steps, state.index, state.phase, game])
  const close = useCallback(() => {
    track('game_quit', { question: Math.max(questionNumber, 1) }, game)
    playEvent('ui.tap'); stopBgm()
    dispatch({ type: 'CLOSE' })
  }, [questionNumber, game])

  useEffect(() => {
    const tier = ({ '6-8': '1', '8-11': '2', '11-15': '3' })[game.tier] || game.tier
    document.documentElement.dataset.tier = tier || '2'
    document.documentElement.dataset.theme = game.theme || 'light'
    // The palette comes from content.js (`palette`). ?palette=<id> overrides it for testing. No value means the default palette (slate).
    applyPalette(new URLSearchParams(location.search).get('palette') ?? game.palette)
  }, [game.tier, game.theme, game.palette])
  useEffect(() => {
    const urls = [game.illustration, 'trophy', 'glowing_star', ...steps.filter(item => stepType(item) === 'question').flatMap(item => item.opts.map(option => typeof option === 'string' ? null : option.img))].filter(Boolean).map(getPicture).filter(Boolean)
    Promise.all(urls.map(src => { const image = new Image(); image.src = src; return image.decode().catch(() => {}) })).then(() => setReady(true))
  }, [game, steps])
  useEffect(() => {
    const issues = validateGame(source)
    if (issues.length) console.error('[CurioTell] Invalid content', issues.map(issue => issue.message))
    track('game_opened', {}, game)
  }, [source, game])
  // Sounds: the audio module unlocks on the first tap. Games add no audio code, the events below are attached here.
  useEffect(() => initAudio(), [])
  useEffect(() => {
    if (state.phase === 'right') playEvent('feedback.right')
    else if (state.phase === 'wrong') playEvent('feedback.wrong')
    else if (state.phase === 'end') { stopBgm(); playEvent('finish.celebrate') }
  }, [state.phase, state.index])
  useEffect(() => {
    if (state.phase === 'end') {
      track('game_completed', { stars: state.stars, questionCount: total }, game)
      sendComplete(state.stars, total)
    }
  }, [state.phase, state.stars, game, total])
  useEffect(() => {
    function key(event) {
      if (window.matchMedia('(min-width: 600px)').matches && state.phase === 'answer' && event.key >= '1' && event.key <= '3') {
        const index = Number(event.key) - 1
        if (index < step.opts.length) pick(index)
        return
      }
      if ((event.key === 'Enter' || event.key === ' ') && ['right', 'wrong', 'view'].includes(state.phase)) { event.preventDefault(); advance() }
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [state.phase, step, pick, advance, close])

  const screen = state.phase === 'intro' ? 'intro' : state.phase === 'end' ? 'end' : type
  const motionMode = useMotionMode()
  const screenPreset = useMotionPreset('B1', 'screen')
  if (!ready) return null
  const progress = progressAt(steps, state.index, ['right', 'wrong'].includes(state.phase))
  const bar = { index: progress.current, total: progress.total, stars: state.stars, answered: progress.answered, onClose: close }
  const content = screen === 'intro'
    ? <IntroScreen title={game.title} ageLabel={game.ageLabel} meta={game.introMeta} illustration={game.illustration} onPlay={() => { track('game_started', {}, game); playEvent('ui.confirm'); playBgm('music-main'); dispatch({ type: 'PLAY', nextType: stepType(steps[0]) }) }}/>
    : screen === 'end'
      ? <EndScreen stars={state.stars} total={total} line={game.endLine} onReplay={() => { track('replay_tapped', {}, game); playEvent('ui.confirm'); dispatch({ type: 'REPLAY' }) }}/>
      : screen === 'scene'
        ? <SceneScreen {...bar} lines={step.lines} facts={resolveFacts(step, game.scenes)} first={isFirstScene(steps, state.index)} onContinue={advance} faces={faces}/>
        : screen === 'learn'
          ? <LearnScreen {...bar} term={step.term} text={step.text} example={step.example} onContinue={advance} faces={faces}/>
          : <QuestionScreen question={{ ...step, facts: resolveFacts(step, game.scenes) }} index={progress.current} total={total} stars={state.stars} phase={state.phase} tapped={state.tapped} onPick={pick} onContinue={advance} onClose={close} faces={faces}/>
  if (motionMode === 'off') return content
  // Questions share one key so the question to question slide stays inside QuestionScreen. Scene and learn steps fade through one by one.
  return <AnimatePresence mode="sync" initial={false}><m.div key={screen === 'question' || screen === 'intro' || screen === 'end' ? screen : `${screen}-${state.index}`} data-motion="B1" className="fixed inset-0 h-[100dvh] overflow-clip" variants={screenPreset} initial="initial" animate="animate" exit="exit">{content}</m.div></AnimatePresence>
}
