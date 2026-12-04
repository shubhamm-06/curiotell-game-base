/** Formats whole rupees with Indian digit grouping. @param {number} n */
export function inr(n) {
  const value = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 0
  return `${value < 0 ? '-' : ''}\u20B9${Math.abs(value).toLocaleString('en-IN')}`
}

/** Money left after paying. Always computed from the wallet and the price, never written in content. @param {number} wallet @param {number} price */
export function remainderFor(wallet, price) { return Number(wallet) - Number(price) }

/** Money is drawn as a note from ₹10 up and as a coin below that: the fewest pieces. @param {number} value @returns {'note'|'coin'} */
export function moneyKind(value) { return Number(value) >= 10 ? 'note' : 'coin' }
