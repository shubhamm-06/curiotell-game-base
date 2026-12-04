import { strings } from '../strings.js'
import { Picture } from '../pictures.js'
import { CREDITS } from '../credits.js'
import { AnswerGrid, ExampleCard, FactGrid, NoteCard, Pill, PrimaryButton, TermCard } from '../parts/Parts.jsx'
import { StepFrame } from '../parts/Frame.jsx'
import { ArtRow } from '../parts/Money.jsx'
import { useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { useMotionMode, useMotionPreset } from '../motion-provider.jsx'
import { celebrateEnd } from '../celebrate.js'
import { useEffect } from 'react'

/**
 * Question step: the question, the answers (tiles or picture cards) with an optional note card of facts, then the guide row.
 * Before a tap the guide says what to do. After a tap it says why. A not quite tap on a question with retry (`miss`) shows the hint and keeps every answer tappable.
 * @param {{question:object,index:number,total:number,stars:number,phase:'answer'|'right'|'wrong',tapped:number|null,miss?:boolean,onPick:(index:number)=>void,onContinue:()=>void,onClose:()=>void,faces:Record<string,string>}} props
 */
export function QuestionScreen({ question, index, total, stars, phase, tapped, miss = false, onPick, onContinue, onClose, faces }) {
  const right = phase === 'right', wrong = phase === 'wrong', answered = right || wrong, hinted = wrong || miss
  const states = question.opts.map((_, i) => {
    if (!answered) return miss && i === tapped ? 'incorrect' : 'default'
    if (right && i === tapped) return 'correct'
    if (wrong && i === tapped) return 'incorrect'
    if (wrong && question.right.includes(i)) return 'correct'
    return 'dimmed'
  })
  const guide = right ? { tone: 'ok', line: question.ok, expression: 'happy', reaction: 'right', announce: strings.correct }
    : hinted ? { tone: 'no', line: question.no, expression: 'oops', reaction: 'wrong', announce: miss ? strings.tryAgainAnnouncement : strings.notCorrectAnnouncement }
      : { tone: 'info', line: question.guide, expression: 'ask' }
  return <StepFrame screen="question" data={{ 'data-step': index, 'data-phase': phase, 'data-miss': miss ? 'true' : undefined }}
    bar={{ total, current: index, stars, answered, onClose }}
    question={{ text: question.prompt }}
    guide={{ faces, reserve: [question.guide, question.ok, question.no], ...guide }}
    button={{ variant: answered ? 'gold' : 'disabled', label: strings.continue, onClick: onContinue }}>
    <NoteCard facts={question.facts}/>
    <AnswerGrid kind={question.kind} opts={question.opts} states={states} right={question.right} phase={phase} tapped={tapped} locked={answered} onPick={onPick}/>
  </StepFrame>
}

/**
 * Scene step: the scene lines are the question text, then the pictures (`art`) and the facts in the play area. No answers.
 * The guide row always says something: the step's `guide`, or "Read the story. Then tap Start."
 * `index` and `total` are the question progress, which a scene never changes.
 * @param {{lines:string[],art?:Array<object>,facts?:Array<[string,string]>,guide?:string,index:number,total:number,stars:number,first?:boolean,answered?:boolean,onContinue:()=>void,onClose:()=>void,faces:Record<string,string>}} props
 */
export function SceneScreen({ lines, art = [], facts = [], guide, index, total, stars, first = false, answered = false, onContinue, onClose, faces }) {
  const label = first ? strings.start : strings.nextStep
  const line = guide ?? strings.sceneGuide(label)
  return <StepFrame screen="scene" data={{ 'data-step': index }}
    bar={{ total, current: index, stars, answered, onClose }}
    question={{ text: lines.length === 1 ? lines[0] : lines }}
    guide={{ faces, tone: 'info', line, expression: 'ask' }}
    button={{ label, onClick: onContinue }}>
    {art.length > 0 && <ArtRow art={art}/>}
    <FactGrid facts={facts}/>
  </StepFrame>
}

/**
 * Learn step: the definition is the question text, the term is a large card and the example sits under it.
 * @param {{term:string,text:string,example?:{icon?:string,text:string},guide?:string,index:number,total:number,stars:number,answered?:boolean,onContinue:()=>void,onClose:()=>void,faces:Record<string,string>}} props
 */
export function LearnScreen({ term, text, example, guide, index, total, stars, answered = false, onContinue, onClose, faces }) {
  return <StepFrame screen="learn" data={{ 'data-step': index }}
    bar={{ total, current: index, stars, answered, onClose }}
    question={{ text }}
    guide={{ faces, tone: 'info', line: guide ?? strings.learnGuide, expression: 'ask' }}
    button={{ label: strings.gotIt, onClick: onContinue }}>
    <TermCard term={term}/>
    {example && <ExampleCard icon={example.icon} text={example.text}/>}
  </StepFrame>
}

/** Intro and end screens keep their own design. They use the same spacing as the game screens (see .frame in kit.css). */
/** @param {{title:string,ageLabel:string,meta:string,illustration:string,onPlay:()=>void}} props */
export function IntroScreen({ title, ageLabel, meta, illustration, onPlay }) {
  const hero = useMotionPreset('B2', 'hero'), screen = useMotionPreset('B1', 'screen')
  return <m.main data-screen="intro" data-motion="B1" className="frame !bg-tier-light" variants={screen} initial="initial" animate="animate">
    <section className="col flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
      <m.div data-motion="B2" className="grid aspect-square w-[clamp(140px,28dvh,280px)] shrink-0 place-items-center rounded-full bg-surface shadow-[0_8px_0_var(--line)]" variants={hero} animate="animate"><Picture name={illustration} className="h-[75%] w-[75%] object-contain"/></m.div>
      <Pill>{ageLabel}</Pill>
      <h1 className="m-0 font-display text-[clamp(32px,6dvh,56px)] font-extrabold leading-tight">{title}</h1>
      <p className="m-0 font-body text-[17px] font-bold">{meta}</p>
    </section>
    <footer data-zone="foot" className="col"><PrimaryButton label={strings.play} onClick={onPlay}/></footer>
  </m.main>
}

/** @param {{stars:number,total:number,line:string,onReplay:()=>void}} props */
export function EndScreen({ stars, total, line, onReplay }) {
  const reduced = useReducedMotion(), mode = useMotionMode()
  const calm = mode === 'reduced' || mode === 'off' || (mode === 'system' && reduced)
  const trophy = useMotionPreset('B3', calm ? 'trophyReduced' : 'trophy'), halo = useMotionPreset('B3', 'halo'), star = useMotionPreset('B3', calm ? 'starReduced' : 'star')
  const footer = useMotionPreset('B3', 'footer'), screen = useMotionPreset('B1', 'screen'), celebration = useMotionPreset('B4', 'overlay')
  useEffect(() => { if (!calm) celebrateEnd(stars) }, [stars, calm])
  return <m.main data-screen="end" data-motion="B1" className="frame relative !bg-tier-light" variants={screen} initial="initial" animate="animate">
    {!calm && <m.span aria-hidden="true" data-motion="B4" className="pointer-events-none fixed inset-0 block" variants={celebration} initial="initial" animate="animate"/>}
    <section className="col flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
      <m.div data-motion="B3" className="relative isolate grid aspect-square w-[clamp(120px,24dvh,240px)] shrink-0 place-items-center rounded-full bg-surface shadow-[0_10px_0_var(--line)]" variants={halo} initial={calm ? 'animate' : 'initial'} animate="animate"><m.span data-motion="B3-trophy" className="relative z-10 grid h-full w-full place-items-center" variants={trophy} initial="initial" animate="animate"><Picture name="trophy" className="h-[80%] w-[80%] object-contain"/></m.span></m.div>
      <h1 className="m-0 font-display text-[clamp(32px,6dvh,56px)] font-extrabold">{strings.complete}</h1>
      <div role="img" className="flex gap-3" aria-label={`${stars} of ${total} stars`}>{Array.from({ length: total }, (_, i) => i < stars
        ? <m.span data-motion="B3-star" key={i} custom={i} variants={star} initial="initial" animate="animate"><Picture name="glowing_star" className="h-10 w-10 object-contain"/></m.span>
        : <Picture key={i} name="glowing_star" className="h-10 w-10 object-contain grayscale opacity-25"/>)}</div>
      <p className="m-0 font-body text-[17px] font-bold">{line}</p>
    </section>
    <m.footer data-zone="foot" data-motion="B3-footer" className="col flex flex-col items-center gap-3" variants={footer} initial="initial" animate="animate">
      <PrimaryButton label={strings.replay} onClick={onReplay}/>
      <p className="credit m-0 text-center font-body text-sm font-bold leading-snug text-muted">{CREDITS.characters}</p>
    </m.footer>
  </m.main>
}
