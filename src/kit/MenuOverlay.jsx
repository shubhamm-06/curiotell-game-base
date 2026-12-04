import { useAudio } from './audio/useAudio.js'
import { Icon } from './icons.jsx'

/** @param {{open:boolean,onClose:()=>void,onBack?:()=>void,onRestart?:()=>void}} props */
export function MenuOverlay({ open, onClose, onBack, onRestart }) {
  const audio = useAudio()
  if (!open) return null
  const row = 'flex min-h-14 w-full items-center justify-between rounded-xl px-4 text-left font-body text-base font-extrabold text-ink hover:bg-tier-light focus-visible:outline-3 focus-visible:outline-tier'
  const action = callback => () => { callback?.(); onClose() }
  return <div className="fixed inset-0 z-50 flex items-end bg-black/40 min-[900px]:items-center min-[900px]:justify-center" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-labelledby="game-menu-title" className="w-full rounded-t-3xl border-2 border-line bg-surface p-4 shadow-xl min-[900px]:w-[min(100%-32px,420px)] min-[900px]:rounded-3xl" onClick={event => event.stopPropagation()}>
      <div className="mb-2 flex items-center justify-between"><h2 id="game-menu-title" className="m-0 font-display text-2xl font-extrabold">Menu</h2><button type="button" aria-label="Close menu" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-page text-ink focus-visible:outline-3 focus-visible:outline-tier"><Icon name="x" size={24}/></button></div>
      {onBack && <button type="button" className={row} onClick={action(onBack)}>Back</button>}
      <button type="button" className={row} aria-pressed={audio.music} onClick={() => audio.setMusicEnabled(!audio.music)}>Music <span>{audio.music ? 'On' : 'Off'}</span></button>
      <button type="button" className={row} aria-pressed={audio.sfx} onClick={() => audio.setSfxEnabled(!audio.sfx)}>Sounds <span>{audio.sfx ? 'On' : 'Off'}</span></button>
      {onRestart && <button type="button" className={row} onClick={action(onRestart)}>Restart this step</button>}
    </section>
  </div>
}

