/** Formats whole rupees with Indian digit grouping: 1000 is ₹1,000. @param {number} n */
export function inr(n) {
  const value = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 0
  return `${value < 0 ? '-' : ''}\u20B9${Math.abs(value).toLocaleString('en-IN')}`
}

/** Money is drawn as a note from ₹10 up and as a coin below that: the fewest pieces. @param {number} value @returns {'note'|'coin'} */
export function moneyKind(value) { return Number(value) >= 10 ? 'note' : 'coin' }
