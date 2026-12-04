import { cva } from 'class-variance-authority'
import { Icon } from '../icons.jsx'
import { ICON_NAMES } from '../icon-names.js'
import { strings } from '../strings.js'
import { Picture } from '../pictures.js'
import { AnimatePresence, useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { useMotionMode, useMotionPreset } from '../motion-provider.jsx'
import { celebrateQuestion } from '../celebrate.js'
import { glueAmounts } from '../steps.js'
import { useCountUp } from '../useCountUp.js'

// Answer tile anatomy (amount and list): the label is centered on the whole tile, text only by default.
// An optional icon (or list picture) sits in an absolute 44px chip at the left, so it never pushes the label.
// The badge is absolute at the right. Side padding (48px, or 56px with a chip) keeps both clear of the label.
// Cards keep a centered picture plus label with the badge in the top right corner.
const tile = cva('pressable answer-tile relative flex w-full items-center justify-center rounded-[20px] border-2 text-center shadow-[0_5px_0_var(--ledge)] focus-visible:outline-3 focus-visible:outline-tier focus-visible:outline-offset-2', {
  variants: {
    kind: {
      amount: 'min-h-[var(--d-tile-min,var(--tile-min))] py-(--tile-py) font-display text-[22px] font-bold leading-[1.15]',
      list: 'min-h-[var(--d-tile-min,var(--tile-min))] py-(--tile-py) font-body text-lg font-extrabold leading-tight md:text-xl',
      cards: 'min-h-[var(--d-card-min,var(--card-min))] justify-center py-1.5 short:py-1 pl-3 pr-12 font-body text-lg font-bold leading-tight md:min-h-[var(--d-card-min-wide,var(--card-min-wide))] md:flex-col md:px-3 md:py-3 tight:py-2'
    },
    state: {
      default: 'border-line bg-surface text-ink [--ledge:var(--line)] [--chip:var(--tier-light)] [--chip-ink:color-mix(in_srgb,var(--tier)_70%,var(--ink))]',
      picked: 'border-tier bg-tier-light text-[color-mix(in_srgb,var(--tier-dark)_25%,var(--ink))] [--ledge:var(--tier-dark)] [--chip:var(--surface)] [--chip-ink:color-mix(in_srgb,var(--tier)_70%,var(--ink))]',
      correct: 'border-ok-border bg-ok-fill text-ok-text [--ledge:var(--ok-ledge)] [--chip:color-mix(in_srgb,var(--ok-border)_22%,var(--ok-fill))] [--chip-ink:var(--ok-text)]',
      incorrect: 'border-no-border bg-no-fill text-no-text [--ledge:var(--no-ledge)] [--chip:color-mix(in_srgb,var(--no-border)_22%,var(--no-fill))] [--chip-ink:var(--no-text)]',
      dimmed: 'border-line bg-surface text-muted [--ledge:var(--line)] [--chip:var(--line)] [--chip-ink:var(--muted)]'
    }
  }
})
/** @param {{kind:'amount'|'cards'|'list',label:string,img?:string,icon?:string,state?:'default'|'picked'|'correct'|'incorrect'|'dimmed',disabled?:boolean,onClick?:()=>void}} props */
export function AnswerTile({ kind, label, img, icon, state='default', disabled=false, onClick, index=0, animateEntrance=true, highlight=false }) {
  const badge = state === 'correct' || state === 'incorrect'
  const badgeTone = state === 'correct' ? 'text-ok-text' : 'text-no-icon'
  const badgeIcon = <Icon name={state === 'correct' ? 'check-circle' : 'lightbulb'} size={28}/>
  const lead = kind !== 'cards' && Boolean(icon || img)
  const entry = useMotionPreset('A5', 'tile')
  const answer = useMotionPreset(state === 'incorrect' ? 'A7' : 'A6', state === 'incorrect' ? 'tile' : 'tile')
  const fade = useMotionPreset('A8', 'tile')
  const highlightPreset = useMotionPreset('A7', 'highlight')
  const badgePreset = useMotionPreset(state === 'correct' ? 'A6' : 'A7', 'badge')
  const variants = state === 'incorrect' ? answer : state === 'dimmed' ? fade : highlight ? highlightPreset : state === 'correct' ? answer : entry
  return <m.button type="button" disabled={disabled} onClick={onClick} data-answer-index={index} data-motion={state==='incorrect'?'A7':state==='dimmed'?'A8':highlight?'A7':state==='correct'?'A6':'A5'} className={`answer-tile ${tile({ kind, state })} ${kind === 'cards' ? '' : lead ? 'px-14' : 'px-12'}`} aria-label={label} variants={variants} custom={index} initial={animateEntrance&&state==='default'?'initial':false} animate="animate">
    {kind === 'cards'
      ? <>
        <Picture name={img} className="h-[var(--d-pic,var(--pic))] w-[var(--d-pic,var(--pic))] shrink-0 object-contain md:h-[var(--d-pic-wide,var(--pic-wide))] md:w-[var(--d-pic-wide,var(--pic-wide))]"/>
        <span className="tile-label min-w-0 break-words md:mt-2">{label}</span>
        <AnimatePresence>{badge && <m.span key="badge" data-badge="true" data-motion="A6" className={`tile-badge absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center md:top-2 md:translate-y-0 ${badgeTone}`} variants={badgePreset} initial="initial" animate="animate" exit="exit">{badgeIcon}</m.span>}</AnimatePresence>
      </>
      : <>
        {lead && <span className="tile-chip absolute left-[10px] top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-xl bg-(--chip) text-(--chip-ink)">
          {icon ? <Icon name={icon} size={28}/> : <Picture name={img} className="h-7 w-7 object-contain"/>}
        </span>}
        <span className="tile-label block w-full break-words text-balance">{label}</span>
        <AnimatePresence>{badge && <m.span key="badge" data-badge="true" data-motion={state==='incorrect'?'A7':'A6'} className={`tile-badge absolute right-[14px] top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center ${badgeTone}`} variants={badgePreset} initial="initial" animate="animate" exit="exit">{badgeIcon}</m.span>}</AnimatePresence>
      </>}
  </m.button>
}
/** @param {{kind:'amount'|'cards'|'list',opts:Array<string|{img?:string,icon?:string,label:string}>,states?:string[],onPick:(index:number)=>void,locked?:boolean}} props */
export function AnswerGrid({ kind, opts, states=[], onPick, locked=false, right=[], phase='answer', tapped=null, animateEntrance=true }) {
  const mode=useMotionMode(),reduced=useReducedMotion()
  const pick = index => {
    onPick(index)
    if (right.includes(index)&&mode!=='reduced'&&mode!=='off'&&(mode==='full'||!reduced)) requestAnimationFrame(() => { const badge = document.querySelector(`[data-answer-index="${index}"] [data-badge="true"]`); if (badge) celebrateQuestion(badge) })
  }
  return <div className="answer-grid grid w-full" data-kind={kind} data-count={opts.length}>{opts.map((o,i)=>{ const highlight = phase === 'wrong' && right.includes(i) && tapped !== i; return <AnswerTile key={i} index={i} kind={kind} label={typeof o==='string'?o:o.label} img={typeof o==='string'?undefined:o.img} icon={typeof o==='string'?undefined:o.icon} state={states[i]||'default'} highlight={highlight} disabled={locked} animateEntrance={animateEntrance} onClick={()=>pick(i)}/> })}</div>
}
/** @param {{total:number,current:number}} props */
export function ProgressSegments({ total,current,answered=false }) { const preset=useMotionPreset('A10','progress'),squish=useMotionPreset('A10','squish'); return <div data-motion="A10" className="flex flex-1 gap-1.5 md:gap-2" role="img" aria-label={`Question ${current+1} of ${total}`}>{Array.from({length:total},(_,i)=><m.span key={i} className={`h-3.5 flex-1 overflow-hidden rounded-full md:h-4 ${i<current||i===current&&answered?'bg-tier':i===current?'bg-tier-light':'bg-line'}`} variants={squish} initial={false} animate={i===current&&answered?'animate':false}><m.span data-motion={i===current?'A10-progress':undefined} className="block h-full w-full origin-left rounded-full bg-tier" variants={preset} initial={i===current&&!answered?'initial':false} animate={i<current||i===current&&answered?'animate':'initial'}/></m.span>)}</div> }
/** @param {{count:number}} props */
export function StarCounter({ count }) { const star=useMotionPreset('A10','star'), number=useMotionPreset('A10','number'), shown=useCountUp(count,450,count); return <div data-motion="A10" role="img" className="flex items-center gap-1.5 font-display text-xl font-extrabold" aria-label={`${count} stars`}><m.span key={count} variants={star} animate="animate"><Icon name="star" size={34} className="text-gold md:h-[38px] md:w-[38px]"/></m.span><AnimatePresence mode="wait" initial={false}><m.span key={count} variants={number} initial="initial" animate="animate" exit="exit">{shown}</m.span></AnimatePresence></div> }
/** @param {{total:number,current:number,stars:number,onClose:()=>void}} props */
export function TopBar({ total,current,stars,onClose,onMenu,answered=false }) { return <header className="top-bar h-[72px] short:h-11 md:h-24 tight:h-[72px]"><div className="col flex h-full items-center gap-3"><button type="button" onClick={onClose} aria-label={strings.close} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-ink focus-visible:outline-3 focus-visible:outline-tier md:h-12 md:w-12"><Icon name="x" size={24}/></button><ProgressSegments total={total} current={current} answered={answered}/><StarCounter count={stars}/><button type="button" onClick={onMenu} aria-label="Menu" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-ink focus-visible:outline-3 focus-visible:outline-tier"><Icon name="list" size={24}/></button></div></header> }
/** @param {{children:import('react').ReactNode}} props */
export function TypeChip({ children }) { return <span className="type-chip block w-fit rounded-full bg-chip-fill px-4 py-[var(--d-chip-py,var(--chip-py))] font-body text-base font-extrabold text-chip-text">{children}</span> }
/** @param {{children:import('react').ReactNode}} props */
export function Pill({ children }) { return <span className="rounded-full bg-surface px-4 py-2 font-body text-sm font-extrabold">{children}</span> }
/** Character height per question length class: 88px, 72px and 56px on phones (96px, or 80px under 800px tall, from 600px). */
export const CHARACTER_CLASS = { short: 'h-[88px] w-[88px] md:h-(--char) md:w-(--char)', medium: 'h-16 w-16 md:h-(--char) md:w-(--char)', long: 'h-14 w-14 md:h-(--char) md:w-(--char)' }
/** @param {{expression:'ask'|'happy'|'oops',faces:Record<string,string>,size?:'short'|'medium'|'long'}} props */
export function Character({ expression='ask', faces, size='short', className, reaction='idle', idle=false }) { const breathing=useMotionPreset('A3','idle'), react=useMotionPreset(reaction==='right'||reaction==='wrong'?'A4':'A2','character'); return <m.span data-motion={idle?'A3':reaction==='right'||reaction==='wrong'?'A4':'A2'} className={`char-idle block shrink-0 ${className??CHARACTER_CLASS[size]}`} variants={idle?breathing:undefined} animate={idle?'animate':undefined}><m.img key={expression} data-motion={reaction==='right'||reaction==='wrong'?'A4':'A2'} src={faces?.[expression]} alt="" aria-hidden="true" className="h-full w-full object-contain" variants={react} initial={reaction==='idle'?'initial':false} animate={reaction==='right'?'right':reaction==='wrong'?'wrong':'animate'}/></m.span> }
/**
 * Speech bubble. `size` is the length class from lengthClass(): short, medium or long (see kit.css for the sizes).
 * `reserve` keeps the minimum height (two lines for short, three for medium and long) so questions do not make the layout jump.
 * `tail` draws the tail toward the character. In a stack of bubbles only the bottom one has it.
 * @param {{children:import('react').ReactNode,size?:'short'|'medium'|'long',reserve?:boolean,tail?:boolean,className?:string}} props
 */
export function SpeechBubble({ children, size='short', reserve=true, tail=true, className='min-w-0 flex-1' }) { const preset=useMotionPreset('A2','bubble'); return <m.div data-motion="A2" data-length-class={size} className={`speech-bubble ${tail?'':'no-tail'} ${className}`} variants={preset} initial="initial" animate="animate"><div className={`bubble-body bubble-${size} ${reserve?'bubble-reserve':''} rounded-[24px] border-2 bg-surface text-left font-extrabold ${size==='long'?'font-body':'font-display'}`}>{glueAmounts(children)}</div></m.div> }
/**
 * Facts on a question screen, shown as a non-interactive description list.
 * @param {{facts:Array<[string,string,string?]>}} props
 */
const warnedFactIcons = new Set()
export function NoteCard({ facts=[] }) {
  const preset=useMotionPreset('A12','note')
  if (!facts.length) return null
  return <m.div data-motion="A12" className="note-card w-full" variants={preset} initial="initial" animate="animate">
    <dl aria-label="Notes" className="note-rows m-0">
      {facts.map(([label,value,icon],i)=>{
        const validIcon=icon&&ICON_NAMES.includes(icon)
        if (icon&&!validIcon&&!warnedFactIcons.has(icon)) { warnedFactIcons.add(icon); console.warn(`Unknown fact icon "${icon}". Using "coins" instead.`) }
        return <div key={i} className="note-row">
          <span className="note-icon-chip" aria-hidden="true"><Icon name={validIcon?icon:'coins'} size={16}/></span>
          <dt className="note-label">{label}</dt>
          <dd className="note-value">{value}</dd>
        </div>
      })}
    </dl>
  </m.div>
}
/**
 * Larger facts on a scene screen. One or two sit in one row, three or four in a 2 by 2 grid.
 * @param {{facts:Array<[string,string]>}} props
 */
export function FactGrid({ facts=[] }) { const rise=useMotionPreset('A5','tile'), twoByTwo=facts.length===3; return facts.length ? <div data-count={facts.length} className={`fact-grid ${twoByTwo?'grid grid-cols-2':'flex flex-wrap justify-center'} gap-3 md:gap-4`}>{facts.map(([label,value],i)=><m.div key={i} data-motion="A5" custom={i} variants={rise} initial="initial" animate="animate" className={`fact-card min-w-0 ${twoByTwo?'':'basis-[calc(50%-6px)] md:basis-[calc(50%-8px)]'} rounded-2xl border-2 border-line bg-surface px-3 py-2 text-center shadow-[0_3px_0_var(--line)] short:py-1.5 md:rounded-[20px]`}><div className="fact-label font-body text-sm font-bold text-muted">{label}</div><div className="fact-value font-display text-[26px] font-bold leading-tight">{value}</div></m.div>)}</div> : null }
/**
 * Example card on a learn screen: an icon chip and one left aligned line.
 * @param {{icon?:string,text:string}} props
 */
export function ExampleCard({ icon, text }) { const rise=useMotionPreset('A5','tile'); return <m.div data-motion="A5" custom={0} variants={rise} initial="initial" animate="animate" className="example-card flex items-center gap-3 rounded-2xl border-2 border-line bg-surface p-3 shadow-[0_3px_0_var(--line)]">{icon&&<span className="example-chip grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-tier-light text-[color-mix(in_srgb,var(--tier)_70%,var(--ink))]"><Icon name={icon} size={28}/></span>}<p className="example-text m-0 min-w-0 break-words text-left font-body text-base font-bold leading-snug">{text}</p></m.div> }
/** @param {{verdict:null|'right'|'wrong',line:string}} props */
/** `reserve` is the longer of the two feedback lines. Before an answer it is drawn invisibly, so the slot already has the size of the cloud and the density level is the same in every phase. */
export function VerdictStrip({ verdict, line, index, reserve='' }) {
  const right = verdict === 'right'
  const prefix = verdict === 'wrong' ? strings.notCorrectAnnouncement : verdict === 'right' ? strings.correct : ''
  // The slot is always reserved and is the live region. Nothing is drawn inside it until there is feedback.
  const cloudPreset=useMotionPreset('A9','cloud'), iconPreset=useMotionPreset('A9','icon')
  return <div className="hint-slot flex w-full items-center justify-center" role="status" aria-live="polite">
    {verdict && <span className="sr-only">{prefix}</span>}
    <AnimatePresence mode="wait">{!verdict && reserve && <div key={`${index}-reserve`} data-ghost="true" data-step={index} aria-hidden="true" className="hint-cloud hint-no invisible">
      <span className="hint-bump hint-bump-a"/><span className="hint-bump hint-bump-b"/><span className="hint-bump hint-bump-c"/>
      <div className="hint-body font-body font-bold"><span className="hint-icon grid h-6 w-6 shrink-0 place-items-center"/><span className="hint-line min-w-0 text-left">{reserve}</span></div>
    </div>}{verdict && <m.div data-motion="A9" data-step={index} key={`${index}-${verdict}`} className={`hint-cloud ${right ? 'hint-ok' : 'hint-no'}`} variants={cloudPreset} initial="initial" animate="animate" exit="exit">
      <span className="hint-bump hint-bump-a" aria-hidden="true"/><span className="hint-bump hint-bump-b" aria-hidden="true"/><span className="hint-bump hint-bump-c" aria-hidden="true"/>
      <div className="hint-body font-body font-bold">
        <m.span variants={iconPreset} initial="initial" animate="animate" className="hint-icon grid h-6 w-6 shrink-0 place-items-center" aria-hidden="true"><Icon name={right ? 'check-circle' : 'lightbulb'} size={24}/></m.span>
        <span className="hint-line min-w-0 text-left">{line}</span>
      </div>
    </m.div>}</AnimatePresence>
  </div>
}
/** @param {{variant:'gold'|'disabled',label:string,onClick?:()=>void}} props */
export function PrimaryButton({ variant='gold',label,onClick }) { const gold=variant==='gold', enabledContinue=gold&&label===strings.continue; const leftIcon=label===strings.play?'play':label===strings.replay?'arrow-counter-clockwise':null; const rightIcon=[strings.continue,strings.start,strings.nextStep,strings.gotIt].includes(label)?'arrow-right':null; const pulse=useMotionPreset('A11','button'), arrow=useMotionPreset('A11','arrow'); return <m.button data-motion={enabledContinue?'A11':undefined} type="button" aria-disabled={!gold} onClick={gold?onClick:undefined} variants={pulse} initial={false} animate={enabledContinue?'animate':false} className={`pressable motion-reduce:transition-none flex h-[58px] short:h-11 w-full items-center justify-center gap-2 rounded-[18px] font-display text-xl font-bold shadow-[0_5px_0_var(--ledge)] md:h-16 tight:h-14 ${gold?'bg-gold text-ink-on-gold [--ledge:var(--gold-ledge)]':'bg-disabled-fill text-muted [--ledge:var(--disabled-ledge)]'}`}>{leftIcon&&<Icon name={leftIcon} size={24}/>}<span>{label}</span>{rightIcon&&<m.span variants={arrow} initial={false} animate={enabledContinue?'animate':false}><Icon name={rightIcon} size={24}/></m.span>}</m.button> }
