// Money parts: one money part that draws a note or a coin with its value, the price tag, the picture sum, the block bar and the result cards.
// Colours come from tokens only. Every state has a cue besides colour: an accent border and a check, a check icon, a lightbulb with text, shaded against empty blocks.
import { Icon } from '../icons.jsx'
import { Picture } from '../pictures.js'
import { inr, moneyKind } from '../money.js'
import { strings } from '../strings.js'
import { Stall } from './Stall.jsx'

/**
 * Money drawn with its value: a note from ₹10 up, a coin below that (the fewest pieces). `kind` forces one.
 * The wallet is one ₹10 note. The change is one coin: ₹5 or ₹2. Never rows of ₹1 coins.
 * @param {{value:number,kind?:'note'|'coin',size?:'sm'|'md'|'lg',className?:string,flyId?:string}} props
 */
export function Money({ value, kind, size = 'md', className = '', flyId }) {
  const shape = kind ?? moneyKind(value)
  return <span data-money={shape} data-value={value} data-fly={flyId} role="img" aria-label={`${inr(value)} ${shape}`} className={`money money-${shape} money-${size} ${className}`}>{inr(value)}</span>
}

/** A price: the ₹ amount, large, on a tag. @param {{price:number,size?:'sm'|'md'}} props */
export function PriceTag({ price, size = 'md' }) {
  return <span className={`price-tag price-${size}`} data-price={price}>{inr(price)}</span>
}

/**
 * The picture sum: the ₹10 note, minus, the item with its price, equals, and a question mark that becomes the change coin once the prediction is right.
 * @param {{wallet:number,item:{img:string,label:string,price:number},result:number|null}} props
 */
export function Sum({ wallet, item, result }) {
  return <div className="sum" data-sum="true" role="img" aria-label={`${inr(wallet)} minus ${item.label} equals ${result === null ? 'a question' : inr(result)}`}>
    <Money value={wallet} size="sm"/>
    <span className="op" aria-hidden="true">−</span>
    <span className="sum-item"><Picture name={item.img} className="sum-pic"/><PriceTag price={item.price} size="sm"/></span>
    <span className="op" aria-hidden="true">=</span>
    {result === null ? <span className="sum-box" data-sum-result="unknown">?</span> : <Money value={result} kind="coin" size="sm" className="sum-result"/>}
  </div>
}

/** A bar of blocks with `shaded` of them shaded. A counting aid that appears only after a not quite answer. @param {{total:number,shaded:number}} props */
export function Blocks({ total, shaded }) {
  return <div className="blocks" role="img" aria-label={`${total} blocks, ${shaded} shaded`} data-shaded={shaded}>{Array.from({ length: total }, (_, i) => <span key={i} className="bar-block" data-shaded={i < shaded ? 'true' : undefined}/>)}</div>
}

/**
 * The remainder choices in one row. A checked tile (check-circle) is right, a lightbulb tile is not quite yet. Not quite tiles stay tappable.
 * @param {{choices:number[],states:string[],locked?:boolean,onPick:(index:number)=>void}} props
 */
export function RemainderRow({ choices, states, locked = false, onPick }) {
  return <div className="row3" data-cols={choices.length} data-row="choices">{choices.map((value, i) => {
    const state = states[i] ?? 'default'
    const icon = state === 'correct' ? 'check-circle' : state === 'incorrect' ? 'lightbulb' : null
    return <button key={i} type="button" disabled={locked} onClick={() => onPick(i)} aria-label={inr(value)} data-choice-index={i} data-state={state} className={`pressable choice tone-${state}`}>{icon && <Icon name={icon} size={24}/>}<span>{inr(value)}</span></button>
  })}</div>
}

/**
 * The result of Pay, two equal cards: the stall with the amount it keeps, and you with the bag, the item and the change coin.
 * `data-fly` marks the parts that travel on Pay. The cards are drawn in their final state.
 * @param {{item:{img:string,label:string,stall:'a'|'b'},price:number,left:number}} props
 */
export function ResultCards({ item, price, left }) {
  return <div className="result-cards" data-result="true">
    <div className="result-card" data-card="stall" role="group" aria-label={`${strings.stall}: ${inr(price)}`}>
      <span className="card-label">{strings.stall}</span>
      <span className="card-art"><Stall variant={item.stall}/></span>
      <span className="card-foot" data-fly="stall"><PriceTag price={price}/></span>
    </div>
    <div className="result-card" data-card="you" role="group" aria-label={`${strings.you}: ${item.label}, ${inr(left)}`}>
      <span className="card-label">{strings.you}</span>
      <span className="card-art"><Picture name="backpack"/><span data-fly="item" className="bag-item"><Picture name={item.img}/></span></span>
      <span className="card-foot" data-fly="change"><Money value={left} kind="coin"/></span>
    </div>
  </div>
}

/**
 * The picture row of a story screen: one to three pictures with an optional label, or an amount drawn as money.
 * @param {{art:Array<{img?:string,stall?:'a'|'b',label?:string,money?:number}>}} props
 */
export function ArtRow({ art }) {
  const size = art.length > 2 ? 'sm' : 'lg' // three notes or coins side by side must fit a narrow phone
  return <div className="art" data-art="true" style={{ '--n': art.length }}>{art.map((part, i) => <div key={i} className="art-item" data-art-item={i}>
    {part.money !== undefined ? <Money value={part.money} size={size}/> : part.stall ? <Stall variant={part.stall} className="art-pic"/> : <Picture name={part.img} className="art-pic"/>}
    {part.label && <span className="art-label">{part.label}</span>}
  </div>)}</div>
}
