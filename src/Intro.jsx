import { useEffect, useRef } from 'react'
import { runIntro } from './intro.js'

// 접속하면 처음 보이는 표지. 연출이 끝나면 onDone()으로 본문을 연다.
export default function Intro({ card, onDone, onReveal }) {
  const ref = useRef(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  const revealRef = useRef(onReveal)
  revealRef.current = onReveal

  useEffect(() => {
    const html = document.documentElement
    html.style.overflow = 'hidden'
    const stop = runIntro(ref.current, { card, onDone: () => doneRef.current(), onReveal: () => revealRef.current && revealRef.current() })
    return () => { stop(); html.style.overflow = '' }
  }, [])

  return (
    <div className="cover" aria-hidden="false">
      <div className="cover-stage" ref={ref}>
      <canvas className="cover-sky" aria-hidden="true" />
      <div className="cover-cards" aria-hidden="true" />
      <svg className="cover-lines" aria-hidden="true" />
      <canvas className="cover-die" aria-hidden="true" />
      <p className="cover-logo" aria-label="boardgame._night">
        <span aria-hidden="true">boardgame</span><span className="pip" aria-hidden="true" /><span aria-hidden="true">_night</span>
      </p>
      <p className="cover-caption" aria-hidden="true">오늘 밤, 테이블이 열립니다</p>
      <span className="cover-rank" aria-hidden="true" />
      <button type="button" className="cover-skip">건너뛰기</button>
      </div>
    </div>
  )
}
