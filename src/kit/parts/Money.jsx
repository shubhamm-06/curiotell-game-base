// Money parts: one part that draws a note or a coin with its value, the price tag and the picture row of a scene.
// Colours come from tokens only.
import { Picture } from '../pictures.js'
import { inr, moneyKind } from '../money.js'

/**
 * Money drawn with its value: a note from ₹10 up, a coin below that (the fewest pieces).
 * The value goes up to LIMITS.money (₹1,000). A note grows wider to fit its digits. Never rows of ₹1 coins.
 * @param {{value:number,size?:'sm'|'md'|'lg'}} props
 */
export function Money({ value, size = 'md' }) {
  const shape = moneyKind(value)
  return <span data-money={shape} data-value={value} role="img" aria-label={`${inr(value)} ${shape}`} className={`money money-${shape} money-${size}`}>{inr(value)}</span>
}

/** A price: the ₹ amount, large, on a tag. @param {{price:number}} props */
export function PriceTag({ price }) {
  return <span className="price-tag" data-price={price}>{inr(price)}</span>
}

/**
 * The picture row of a scene: one to three pictures with an optional label, or an amount drawn as money.
 * @param {{art:Array<{img?:string,label?:string,money?:number}>}} props
 */
export function ArtRow({ art }) {
  const size = art.length > 2 ? 'sm' : 'lg' // three notes or coins side by side must fit a narrow phone
  return <div className="art" data-art="true" style={{ '--n': art.length }}>{art.map((part, i) => <div key={i} className="art-item" data-art-item={i}>
    {part.money !== undefined ? <Money value={part.money} size={size}/> : <Picture name={part.img} className="art-pic"/>}
    {part.label && <span className="art-label">{part.label}</span>}
  </div>)}</div>
}
