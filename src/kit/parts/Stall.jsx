// A small market stall drawn in SVG with tokens. Two variants the child can tell apart by shape and colour:
// A has a blue, rounded awning with a scalloped edge. B has a green, pointed, striped roof. Counter, posts, size and baseline are identical.
// There is no text or sign in the art: the name is a label beside it.

/** @param {{variant:'a'|'b',className?:string}} props */
export function Stall({ variant, className = '' }) {
  const b = variant === 'b'
  return <svg viewBox="0 0 120 120" aria-hidden="true" data-stall={b ? 'b' : 'a'} className={className}>
    <rect x="19" y="44" width="6" height="62" fill="var(--stall-wood-dark)"/>
    <rect x="95" y="44" width="6" height="62" fill="var(--stall-wood-dark)"/>
    <rect x="14" y="76" width="92" height="30" rx="4" fill="var(--stall-wood)" stroke="var(--stall-wood-dark)" strokeWidth="3"/>
    <rect x="14" y="76" width="92" height="7" rx="3" fill="var(--stall-wood-dark)"/>
    {b ? <>
      <polygon points="10,50 60,10 110,50" fill="var(--stall-b)" stroke="var(--stall-b-dark)" strokeWidth="3" strokeLinejoin="round"/>
      <polygon points="60,10 30,50 50,50" fill="var(--stall-b-light)"/>
      <polygon points="60,10 70,50 90,50" fill="var(--stall-b-light)"/>
      <rect x="8" y="48" width="104" height="6" rx="2" fill="var(--stall-b-dark)"/>
    </> : <>
      <path d="M10 50 C10 20 36 14 60 14 C84 14 110 20 110 50 a10 10 0 0 1 -20 0 a10 10 0 0 1 -20 0 a10 10 0 0 1 -20 0 a10 10 0 0 1 -20 0 a10 10 0 0 1 -20 0 Z" fill="var(--stall-a)" stroke="var(--stall-a-dark)" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M22 38 C28 28 44 24 60 24" fill="none" stroke="var(--stall-a-light)" strokeWidth="4" strokeLinecap="round"/>
    </>}
  </svg>
}
