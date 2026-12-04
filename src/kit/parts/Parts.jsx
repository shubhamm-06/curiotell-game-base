// Shared parts of the one screen skeleton: top bar, question, guide row, answers, fact cards and the gold button.
import { Icon } from '../icons.jsx'
import { ICON_NAMES } from '../icon-names.js'
import { strings } from '../strings.js'
import { Picture } from '../pictures.js'
import { AnimatePresence, useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { useMotionMode, useMotionPreset } from '../motion-provider.jsx'
import { celebrateQuestion } from '../celebrate.js'
import { glueAmounts } from '../steps.js'
import { inr } from '../money.js'
import { useCountUp } from '../useCountUp.js'
import { PriceTag } from './Money.jsx'
import { Stall } from './Stall.jsx'

/** One answer as a tile (amount and list questions). The label is centred on the whole tile. An optional picture or icon sits in a chip at the left, the badge at the right. */
function AnswerTile({ label, img, icon, state, disabled, onClick, index, animateEntrance, highlight }) {
  const entry = useMotionPreset('A5', 'tile')
  const right = useMotionPreset('A6', 'tile')
  const wiggle = useMotionPreset('A7', 'tile')
  const fade = useMotionPreset('A8', 'tile')
  const pulse = useMotionPreset('A7', 'highlight')
  const variants = state === 'incorrect' ? wiggle : state === 'dimmed' ? fade : highlight ? pulse : state === 'correct' ? right : entry
  const lead = Boolean(icon || img)
  return <m.button type="button" disabled={disabled} onClick={onClick} data-answer-index={index} aria-label={label} className={`pressable tile tone-${state}`} data-lead={lead || undefined} variants={variants} custom={index} initial={animateEntrance && state === 'default' ? 'initial' : false} animate="animate">
    {lead && <span className="tile-chip">{icon ? <Icon name={icon} size={26}/> : <Picture name={img}/>}</span>}
    <span className="tile-label">{label}</span>
    <Badge state={state}/>
  </m.button>
}

function Badge({ state }) {
  const preset = useMotionPreset(state === 'correct' || state === 'picked' ? 'A6' : 'A7', 'badge')
  const shown = state === 'correct' || state === 'incorrect' || state === 'picked'
  return <AnimatePresence>{shown && <m.span key="badge" data-badge="true" className="badge" variants={preset} initial="initial" animate="animate" exit="exit"><Icon name={state === 'incorrect' ? 'lightbulb' : 'check-circle'} size={24}/></m.span>}</AnimatePresence>
}

/**
 * A picture card: the picture is the hero, then the label, then the price on a large tag. `item` is a small picture shown beside the tag (the item the stall sells).
 * Unselected cards have a neutral border. A selected card (`picked`) has the accent border and a check. `hideLabel` leaves the label to screen readers when the picture and price say it.
 * @param {{img?:string,stall?:'a'|'b',label:string,item?:string,price?:number,hideLabel?:boolean,state?:string,disabled?:boolean,onClick?:()=>void,index?:number,animateEntrance?:boolean,highlight?:boolean}} props
 */
export function PickCard({ img, stall, label, item, price, hideLabel = false, state = 'default', disabled = false, onClick, index = 0, animateEntrance = true, highlight = false }) {
  const entry = useMotionPreset('A5', 'tile')
  const right = useMotionPreset('A6', 'tile')
  const wiggle = useMotionPreset('A7', 'tile')
  const fade = useMotionPreset('A8', 'tile')
  const pulse = useMotionPreset('A7', 'highlight')
  const variants = state === 'incorrect' ? wiggle : state === 'dimmed' ? fade : highlight ? pulse : state === 'correct' || state === 'picked' ? right : entry
  const hasPrice = price > 0
  return <m.button type="button" disabled={disabled} onClick={onClick} data-answer-index={index} aria-label={hasPrice ? `${label}, ${inr(price)}` : label} aria-pressed={state === 'picked' ? true : undefined} className={`pressable pick-card tone-${state}`} variants={variants} custom={index} initial={animateEntrance && state === 'default' ? 'initial' : false} animate="animate">
    {stall ? <Stall variant={stall} className="pick-pic"/> : <Picture name={img} className="pick-pic"/>}
    {!hideLabel && <span className="pick-label">{label}</span>}
    {hasPrice && <span className="pick-price">{item && <Picture name={item} className="pick-item"/>}<PriceTag price={price}/></span>}
    <Badge state={state}/>
  </m.button>
}

/** @param {{kind:'amount'|'cards'|'list',opts:Array<object>,states?:string[],right?:number[],phase?:string,tapped?:number|null,locked?:boolean,onPick:(index:number)=>void}} props */
export function AnswerGrid({ kind, opts, states = [], onPick, locked = false, right = [], phase = 'answer', tapped = null, animateEntrance = true }) {
  const mode = useMotionMode(), reduced = useReducedMotion()
  const pick = index => {
    onPick(index)
    if (right.includes(index) && mode !== 'reduced' && mode !== 'off' && (mode === 'full' || !reduced)) requestAnimationFrame(() => { const badge = document.querySelector(`[data-answer-index="${index}"] [data-badge="true"]`); if (badge) celebrateQuestion(badge) })
  }
  const items = opts.map((option, i) => {
    const props = { key: i, index: i, state: states[i] || 'default', highlight: phase === 'wrong' && right.includes(i) && tapped !== i, disabled: locked, animateEntrance, onClick: () => pick(i) }
    return kind === 'cards' ? <PickCard {...props} img={option.img} stall={option.stall} item={option.item} label={option.label} price={option.price}/> : <AnswerTile {...props} label={option.label} img={option.img} icon={option.icon}/>
  })
  return kind === 'cards' ? <div className="cards" data-count={opts.length}>{items}</div> : <div className="tiles" data-kind={kind} data-count={opts.length}>{items}</div>
}

/** @param {{total:number,current:number,answered?:boolean}} props */
export function ProgressSegments({ total, current, answered = false }) {
  const fill = useMotionPreset('A10', 'progress'), squish = useMotionPreset('A10', 'squish')
  return <div data-motion="A10" className="progress" role="img" aria-label={`Question ${current + 1} of ${total}`}>{Array.from({ length: total }, (_, i) => {
    const done = i < current || (i === current && answered)
    return <m.span key={i} data-done={done ? 'true' : 'false'} className={`h-3.5 flex-1 overflow-hidden rounded-full ${done ? 'bg-tier' : i === current ? 'bg-tier-light' : 'bg-line'}`} variants={squish} initial={false} animate={i === current && answered ? 'animate' : false}><m.span className="block h-full w-full origin-left rounded-full bg-tier" variants={fill} initial={i === current && !answered ? 'initial' : false} animate={done ? 'animate' : 'initial'}/></m.span>
  })}</div>
}

/** @param {{count:number}} props */
export function StarCounter({ count }) {
  const star = useMotionPreset('A10', 'star'), number = useMotionPreset('A10', 'number'), shown = useCountUp(count, 450, count)
  return <div data-motion="A10" role="img" className="flex flex-none items-center gap-1 font-display text-xl font-extrabold" aria-label={`${count} stars`}><m.span key={count} variants={star} animate="animate"><Icon name="star" size={30} className="text-gold"/></m.span><AnimatePresence mode="wait" initial={false}><m.span key={count} variants={number} initial="initial" animate="animate" exit="exit">{shown}</m.span></AnimatePresence></div>
}

/** Zone a: close, progress, stars. @param {{total:number,current:number,stars:number,answered?:boolean,onClose:()=>void}} props */
export function TopBar({ total, current, stars, answered = false, onClose }) {
  return <header data-zone="bar" className="top-bar col">
    <button type="button" onClick={onClose} aria-label={strings.close} className="bar-btn"><Icon name="x" size={24}/></button>
    <ProgressSegments total={total} current={current} answered={answered}/>
    <StarCounter count={stars}/>
  </header>
}

/**
 * Zone b: the question, large and centred across the column. `text` is a string, or a list of lines (a scene).
 * `reserve` lists the other texts this zone shows during the step. They are drawn invisibly in the same cell, so the zone keeps the height of the longest and nothing jumps.
 * @param {{text:string|string[],reserve?:Array<string|string[]>}} props
 */
export function Question({ text, reserve = [] }) {
  const show = value => Array.isArray(value) ? <div className="stack">{value.map((line, i) => <p key={i} className="m-0">{glueAmounts(line)}</p>)}</div> : glueAmounts(value)
  const key = value => JSON.stringify(value)
  return <h1 data-zone="question" className="question col">
    {reserve.filter(other => key(other) !== key(text)).map((other, i) => <span key={i} className="ghost" aria-hidden="true">{show(other)}</span>)}
    <span key={key(text)}>{show(text)}</span>
  </h1>
}

/** The guide character. The face reacts to the verdict. @param {{faces:Record<string,string>,expression?:'ask'|'happy'|'oops',reaction?:'idle'|'right'|'wrong'}} props */
export function Character({ faces, expression = 'ask', reaction = 'idle' }) {
  const react = useMotionPreset(reaction === 'right' || reaction === 'wrong' ? 'A4' : 'A2', 'character')
  return <span className="guide-char" data-expression={expression}><m.img key={expression} src={faces?.[expression]} alt="" aria-hidden="true" variants={react} initial={reaction === 'idle' ? 'initial' : false} animate={reaction === 'right' ? 'right' : reaction === 'wrong' ? 'wrong' : 'animate'}/></span>
}

/**
 * Zone d: the guide row. The character with the guide bubble beside it, directly above the button. The bubble is never empty:
 * before a tap it says what to do, after a tap it says why. `reserve` lists the other lines this row shows during the step, so the row keeps the height of the longest and nothing jumps.
 * @param {{faces:Record<string,string>,expression?:string,reaction?:string,tone?:'ok'|'no'|'info',line:string,reserve?:string[],announce?:string}} props
 */
export function Guide({ faces, expression = 'ask', reaction = 'idle', tone = 'info', line, reserve = [], announce = '' }) {
  const cloud = useMotionPreset('A9', 'cloud'), icon = useMotionPreset('A9', 'icon')
  const hasIcon = tone !== 'info'
  const ghosts = [...new Set(reserve.filter(Boolean))].filter(text => text !== line)
  return <div data-zone="guide" className="guide col">
    <Character faces={faces} expression={expression} reaction={reaction}/>
    <div className="guide-body" role="status" aria-live="polite">
      {ghosts.map(text => <div key={text} className="bubble ghost" aria-hidden="true">{hasIcon && <span className="w-6 flex-none"/>}<span>{glueAmounts(text)}</span></div>)}
      <m.div key={`${tone}-${line}`} data-bubble="true" data-tone={tone} className="bubble" variants={cloud} initial="initial" animate="animate">
        {announce && <span className="sr-only">{announce}</span>}
        {hasIcon && <m.span variants={icon} initial="initial" animate="animate" className="grid h-6 w-6 flex-none place-items-center" aria-hidden="true"><Icon name={tone === 'ok' ? 'check-circle' : 'lightbulb'} size={24}/></m.span>}
        <span>{glueAmounts(line)}</span>
      </m.div>
    </div>
  </div>
}

const warnedFactIcons = new Set()
/** Facts on a question screen, shown as a non-interactive description list. @param {{facts:Array<[string,string,string?]>}} props */
export function NoteCard({ facts = [] }) {
  if (!facts.length) return null
  return <div className="note-card"><dl aria-label="Notes" className="note-rows">{facts.map(([label, value, icon], i) => {
    const valid = icon && ICON_NAMES.includes(icon)
    if (icon && !valid && !warnedFactIcons.has(icon)) { warnedFactIcons.add(icon); console.warn(`Unknown fact icon "${icon}". Using "coins" instead.`) }
    return <div key={i} className="note-row"><span className="note-icon-chip" aria-hidden="true"><Icon name={valid ? icon : 'coins'} size={16}/></span><dt className="note-label">{label}</dt><dd className="note-value m-0">{value}</dd></div>
  })}</dl></div>
}

/** Larger facts on a scene screen. One sits alone, two or three sit in a two column grid. @param {{facts:Array<[string,string]>}} props */
export function FactGrid({ facts = [] }) {
  const rise = useMotionPreset('A5', 'tile')
  if (!facts.length) return null
  return <div className="fact-grid" data-count={facts.length}>{facts.map(([label, value], i) => <m.div key={i} custom={i} variants={rise} initial="initial" animate="animate" className="fact-card"><div className="fact-label">{label}</div><div className="fact-value">{value}</div></m.div>)}</div>
}

/** The learn term, large, as a card. @param {{term:string}} props */
export function TermCard({ term }) {
  const rise = useMotionPreset('A5', 'tile')
  return <m.div custom={0} variants={rise} initial="initial" animate="animate" className="term-card">{term}</m.div>
}

/** Example card on a learn screen: an icon chip and one left aligned line. @param {{icon?:string,text:string}} props */
export function ExampleCard({ icon, text }) {
  const rise = useMotionPreset('A5', 'tile')
  return <m.div custom={1} variants={rise} initial="initial" animate="animate" className="example-card">{icon && <span className="example-chip"><Icon name={icon} size={26}/></span>}<p className="example-text">{text}</p></m.div>
}

/** @param {{children:import('react').ReactNode}} props */
export function Pill({ children }) { return <span className="rounded-full bg-surface px-4 py-2 font-body text-sm font-extrabold">{children}</span> }

const LEFT_ICON = { [strings.play]: 'play', [strings.replay]: 'arrow-counter-clockwise', [strings.pay]: 'coins', [strings.compare]: 'scales' }
const RIGHT_ICON = new Set([strings.continue, strings.start, strings.nextStep, strings.gotIt])
/** Zone e: the one gold button. A grey button is not tappable. @param {{variant?:'gold'|'disabled',label:string,onClick?:()=>void}} props */
export function PrimaryButton({ variant = 'gold', label, onClick }) {
  const gold = variant === 'gold'
  const pulse = useMotionPreset('A11', 'button'), arrow = useMotionPreset('A11', 'arrow')
  const leftIcon = LEFT_ICON[label], rightIcon = RIGHT_ICON.has(label) ? 'arrow-right' : null
  return <m.button data-primary="true" data-zone="button" data-variant={variant} type="button" aria-disabled={!gold} onClick={gold ? onClick : undefined} variants={pulse} initial={false} animate={gold && RIGHT_ICON.has(label) ? 'animate' : false} className="pressable btn">
    {leftIcon && <Icon name={leftIcon} size={24}/>}<span>{label}</span>{rightIcon && <m.span variants={arrow} initial={false} animate={gold ? 'animate' : false}><Icon name={rightIcon} size={24}/></m.span>}
  </m.button>
}
