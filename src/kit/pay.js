// Pay step helpers. The remainder is always computed from the wallet and the price of the chosen item. It is never written in content.
import { remainderFor } from './money.js'
import { fillPlaceholders } from './steps.js'

/** Money left if item `item` is paid. @param {{wallet:number,items:Array<{price:number}>}} step @param {number} item */
export function remainderOf(step, item) {
  const picked = step.items[item]
  return picked ? remainderFor(step.wallet, picked.price) : NaN
}

/** The index of the right remainder choice for item `item`, or -1. */
export function correctChoiceIndex(step, item) {
  return step.choices.indexOf(remainderOf(step, item))
}

/** True when remainder choice `index` is right for item `item`. */
export function isRightChoice(step, item, index) {
  return Number.isInteger(index) && index >= 0 && index === correctChoiceIndex(step, item)
}

/** A pay line that may hold {price} and {left}, for item `choice`: step.result, step.ask, step.hint, step.ok or step.paidGuide. */
export function payLine(step, name, choice) {
  const item = step.items[choice]
  return fillPlaceholders(step[name], { price: item.price, left: remainderFor(step.wallet, item.price) })
}
