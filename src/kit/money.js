/** Formats whole rupees with Indian digit grouping. @param {number} n */
export function inr(n) {
  const value = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 0
  return `${value < 0 ? '-' : ''}\u20B9${Math.abs(value).toLocaleString('en-IN')}`
}
