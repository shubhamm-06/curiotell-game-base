import { useLayoutEffect, useRef } from 'react'
import { Guide, PrimaryButton, Question, TopBar } from './Parts.jsx'
import { useCalm } from '../motion-provider.jsx'

/**
 * The one screen skeleton, used by question, pay, compare, scene and learn. Top to bottom:
 * a. top bar, b. the stage (the question and the play area, kept together and centred in the height that is left),
 * c. guide row (never empty), d. one gold button.
 * Spare height goes evenly above and below the question and play group, so there is no dead gap between them, also on tall screens.
 * When the group changes height (an item is picked, a sum appears) it glides to its new place instead of jumping.
 * Everything sits in one centred column (640px at most). The spacing is in kit.css (.frame).
 * @param {{screen:string,bar:object,question:{text:string|string[],reserve?:Array<string|string[]>},guide:object,button:{label:string,variant?:'gold'|'disabled',onClick?:()=>void},children?:import('react').ReactNode,data?:Record<string,string|undefined>,rootRef?:import('react').Ref<HTMLElement>}} props
 */
export function StepFrame({ screen, bar, question, guide, button, children, data = {}, rootRef }) {
  const calm = useCalm()
  const group = useRef(null), top = useRef(null)
  useLayoutEffect(() => {
    const element = group.current
    if (!element) return
    const now = element.offsetTop, before = top.current
    top.current = now
    if (before !== null && !calm && Math.abs(before - now) > 1 && typeof element.animate === 'function') element.animate([{ transform: `translateY(${before - now}px)` }, { transform: 'translateY(0)' }], { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
  })
  return <main ref={rootRef} data-screen={screen} {...data} className="frame">
    <TopBar {...bar}/>
    <div data-zone="stage" className="stage">
      <div ref={group} className="group">
        <Question {...question}/>
        <section data-zone="play" className="play col">{children}</section>
      </div>
    </div>
    <Guide {...guide}/>
    <footer data-zone="foot" className="col"><PrimaryButton {...button}/></footer>
  </main>
}
