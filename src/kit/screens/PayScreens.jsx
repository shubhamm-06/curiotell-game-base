// The pay and compare screens, on the same one screen skeleton as every other step.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { Icon } from '../icons.jsx'
import { Picture } from '../pictures.js'
import { strings } from '../strings.js'
import { remainderFor } from '../money.js'
import { fillPlaceholders } from '../steps.js'
import { payLine } from '../pay.js'
import { PickCard } from '../parts/Parts.jsx'
import { StepFrame } from '../parts/Frame.jsx'
import { Blocks, Money, RemainderRow, ResultCards, Sum } from '../parts/Money.jsx'
import { captureLaunch, flyPay } from '../payFly.js'
import { useCalm, useMotionPreset } from '../motion-provider.jsx'
import * as m from 'motion/react-m'

/**
 * Pay step, one screen, one idea: pay with a ₹10 note and see what comes back.
 * 1. Two item cards. The guide says the items are the same. 2. A pick shows one picture sum under the cards (note, minus, item, equals, ?) and three choices. Tapping the other card switches the pick.
 * A not quite choice shows a bar of blocks with the price shaded, and stays open. 3. A right choice turns the ? into the change coin. The button says Pay.
 * 4. Pay removes the cards, the sum and the choices. The note travels to the stall, the change coin comes back and the item goes into the bag. The result is two equal cards. The button says Compare.
 * @param {{step:object,index:number,total:number,stars:number,phase:'answer'|'right'|'paying'|'paid',choice:number|null,predicted:number|null,miss:boolean,onItem:(item:number)=>void,onPredict:(index:number)=>void,onPay:()=>void,onContinue:()=>void,onClose:()=>void,faces:Record<string,string>}} props
 */
export function PayScreen({ step, index, total, stars, phase, choice, predicted, miss, onItem, onPredict, onPay, onContinue, onClose, faces }) {
  const calm = useCalm()
  const root = useRef(null), launch = useRef(null), flight = useRef({ animations: [], clone: null })
  const item = choice === null ? null : step.items[choice]
  const right = phase === 'right', paying = phase === 'paying', paid = phase === 'paid', moving = paying || paid
  const left = item ? remainderFor(step.wallet, item.price) : null
  const states = step.choices.map((_, i) => (right ? (i === predicted ? 'correct' : 'dimmed') : miss && i === predicted ? 'incorrect' : 'default'))
  const line = name => (item ? payLine(step, name, choice) : '')
  const every = name => step.items.map((_, i) => payLine(step, name, i))
  const guide = moving ? { tone: 'info', line: line('paidGuide'), expression: 'happy', reaction: 'right' }
    : miss ? { tone: 'no', line: line('hint'), expression: 'oops', reaction: 'wrong', announce: strings.tryAgainAnnouncement }
      : right ? { tone: 'ok', line: line('ok'), expression: 'happy', reaction: 'right', announce: strings.correct }
        : item ? { tone: 'info', line: line('ask'), expression: 'ask' }
          : { tone: 'info', line: step.guide, expression: 'ask' }
  // Where the note and the item are is remembered while the sum is on screen, because Pay removes it.
  useLayoutEffect(() => { if (right && root.current) launch.current = captureLaunch(root.current, choice) }, [right, choice])
  // The note, the change coin and the item travel when the paying phase starts. With reduced motion nothing travels: the final state is already drawn.
  useLayoutEffect(() => {
    if (paying && !calm && root.current && launch.current) flight.current = flyPay(root.current, launch.current)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- starts once, when paying begins
  }, [paying])
  useEffect(() => () => { flight.current.animations.forEach(animation => animation.cancel()); flight.current.clone?.remove() }, [])
  return <StepFrame screen="pay" rootRef={root} data={{ 'data-phase': phase, 'data-choice': choice ?? undefined }}
    bar={{ total, current: index, stars, answered: moving, onClose }}
    question={{ text: moving ? line('result') : step.line, reserve: [step.line, ...every('result')] }}
    guide={{ faces, reserve: [step.guide, ...every('ask'), ...every('hint'), ...every('ok'), ...every('paidGuide')], ...guide }}
    button={moving ? { label: strings.compare, variant: paid ? 'gold' : 'disabled', onClick: onContinue } : { variant: right ? 'gold' : 'disabled', label: strings.pay, onClick: onPay }}>
    {moving
      ? <ResultCards item={item} price={item.price} left={left}/>
      : <>
        <div className="cards" data-count={step.items.length} data-items="true">{step.items.map((it, i) => <PickCard key={i} img={it.img} label={it.label} price={it.price} hideLabel index={i} state={choice === i ? 'picked' : 'default'} onClick={() => onItem(i)}/>)}</div>
        {item && <>
          <div className="sum-wrap"><Sum wallet={step.wallet} item={item} result={right ? left : null}/><div className="blocks-slot">{miss && <Blocks total={step.wallet} shaded={item.price}/>}</div></div>
          <RemainderRow choices={step.choices} states={states} locked={right} onPick={onPredict}/>
        </>}
      </>}
  </StepFrame>
}

/**
 * Compare step: both outcomes side by side, from the same ₹10 note. Each card shows the item, what you pay, the change coin and what is left.
 * The cards are equal. The pick pill sits over the top padding of a card, so it never moves anything. It never changes the pick or the balance.
 * @param {{step:object,pay:object,choice:number,index:number,total:number,stars:number,onContinue:()=>void,onClose:()=>void,faces:Record<string,string>}} props
 */
export function CompareScreen({ step, pay, choice, index, total, stars, onContinue, onClose, faces }) {
  const rise = useMotionPreset('A5', 'tile')
  return <StepFrame screen="compare" data={{ 'data-choice': choice }}
    bar={{ total, current: index, stars, answered: true, onClose }}
    question={{ text: step.heading }}
    guide={{ faces, tone: 'info', line: step.compareLine, expression: 'happy', reaction: 'right' }}
    button={{ label: strings.nextStep, onClick: onContinue }}>
    <div className="outcomes" data-outcomes="true">{pay.items.map((other, i) => {
      const mine = i === choice, rest = remainderFor(pay.wallet, other.price), values = { price: other.price, left: rest }
      const payText = fillPlaceholders(step.payText, values), leftText = fillPlaceholders(step.leftText, values)
      return <m.div key={i} custom={i} variants={rise} initial="initial" animate="animate" data-outcome={i} data-picked={mine ? 'true' : undefined} role="group" aria-label={`${payText}, ${leftText}${mine ? `. ${step.pickLabel}` : ''}`} className="outcome">
        {mine && <span className="pick-pill"><Icon name="check-circle" size={16}/>{step.pickLabel}</span>}
        <Picture name={other.img} className="pick-pic"/>
        <span className="outcome-label">{payText}</span>
        <Money value={rest} kind="coin" size="sm"/>
        <span className="outcome-amount">{leftText}</span>
      </m.div>
    })}</div>
  </StepFrame>
}
