// ============================================================
//  슬라이드 넘기기: 휠·스와이프·키보드를 살짝만 해도 다음 장으로 넘어감
//  화면보다 긴 장(예: 사진 칸)은 그 안에서 끝까지 내린 다음에 넘어감
// ============================================================

const DURATION = 900
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function startPager() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const slides = () => [...document.querySelectorAll('[data-slide]')]
  const vh = () => innerHeight
  const top = (el) => el.getBoundingClientRect().top + scrollY

  let animating = false
  let raf = 0
  let lastWheel = 0
  let quietUntil = 0 // 넘긴 직후 관성 스크롤은 무시
  let acc = 0

  function scrollToY(y) {
    y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - vh()))
    cancelAnimationFrame(raf)
    if (reduce) { scrollTo(0, y); return }
    const from = scrollY, dist = y - from, start = performance.now()
    if (Math.abs(dist) < 1) return
    animating = true
    const step = (now) => {
      const p = Math.min(1, (now - start) / DURATION)
      scrollTo(0, from + dist * ease(p))
      if (p < 1) raf = requestAnimationFrame(step)
      else { animating = false; quietUntil = performance.now() + 180 }
    }
    raf = requestAnimationFrame(step)
  }

  // 지금 화면 맨 위를 차지한 장
  function currentIndex(list) {
    let idx = 0
    list.forEach((el, i) => { if (el.getBoundingClientRect().top <= 4) idx = i })
    return idx
  }

  // dir: 1 아래, -1 위. 실제로 넘겼으면 true
  function go(dir, delta = 0) {
    const list = slides()
    if (!list.length) return false
    const i = currentIndex(list)
    const cur = list[i]
    const r = cur.getBoundingClientRect()
    const H = vh()
    // 긴 장 안쪽은 평소처럼 조금씩 내림/올림
    if (dir > 0 && r.bottom > H + 4) {
      const step = Math.min(r.bottom - H, Math.max(H * 0.6, Math.abs(delta)))
      scrollToY(scrollY + step)
      return true
    }
    if (dir < 0 && r.top < -4) {
      const step = Math.min(-r.top, Math.max(H * 0.6, Math.abs(delta)))
      scrollToY(scrollY - step)
      return true
    }
    const next = list[i + dir]
    if (!next) {
      if (dir > 0) scrollToY(document.documentElement.scrollHeight) // 마지막 장 끝까지
      return false
    }
    const nr = next.getBoundingClientRect()
    // 위로 갈 때 이전 장이 길면 그 장의 끝부분으로
    const y = dir < 0 && nr.height > H + 4 ? top(next) + nr.height - H : top(next)
    scrollToY(y)
    return true
  }

  function onWheel(e) {
    if (e.ctrlKey) return // 확대·축소는 그대로
    e.preventDefault()
    const now = performance.now()
    const gap = now - lastWheel
    lastWheel = now
    if (animating || now < quietUntil) { quietUntil = Math.max(quietUntil, now + 120); return }
    if (gap > 220) acc = 0
    acc += e.deltaY
    if (Math.abs(acc) > 6) {
      const d = acc
      acc = 0
      go(d > 0 ? 1 : -1, d)
    }
  }

  let ty = 0, tx = 0, tStart = 0
  function onTouchStart(e) { ty = e.touches[0].clientY; tx = e.touches[0].clientX; tStart = performance.now() }
  function onTouchMove(e) { if (e.cancelable) e.preventDefault() }
  function onTouchEnd(e) {
    const t = e.changedTouches[0]
    const dy = ty - t.clientY, dx = tx - t.clientX
    if (animating) return
    if (Math.abs(dy) < 24 || Math.abs(dy) < Math.abs(dx)) return
    const fast = performance.now() - tStart < 260
    go(dy > 0 ? 1 : -1, fast ? 0 : dy)
  }

  function onKey(e) {
    const tag = (e.target && e.target.tagName) || ''
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.altKey || e.metaKey || e.ctrlKey) return
    const down = ['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key) && !e.shiftKey
    const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey)
    if (e.key === 'Home') { e.preventDefault(); scrollToY(0); return }
    if (e.key === 'End') { e.preventDefault(); scrollToY(document.documentElement.scrollHeight); return }
    if (!down && !up) return
    e.preventDefault()
    if (!animating) go(down ? 1 : -1)
  }

  // 화면 크기가 바뀌면 지금 장의 맨 위로 맞춤
  let rt = 0
  function onResize() {
    clearTimeout(rt)
    rt = setTimeout(() => {
      const list = slides()
      const el = list[currentIndex(list)]
      if (el && el.getBoundingClientRect().height <= vh() + 4) scrollTo(0, top(el))
    }, 150)
  }

  // 목차에서 특정 장으로 바로 이동
  function onGoto(e) {
    const el = document.getElementById(e.detail)
    if (el) scrollToY(e.detail === 'top' ? 0 : top(el))
  }

  function onNext() { if (!animating) go(1) }

  addEventListener('bgn-goto', onGoto)
  addEventListener('bgn-next', onNext)
  addEventListener('wheel', onWheel, { passive: false })
  addEventListener('touchstart', onTouchStart, { passive: true })
  addEventListener('touchmove', onTouchMove, { passive: false })
  addEventListener('touchend', onTouchEnd, { passive: true })
  addEventListener('keydown', onKey)
  addEventListener('resize', onResize)

  return () => {
    cancelAnimationFrame(raf)
    removeEventListener('bgn-goto', onGoto)
    removeEventListener('bgn-next', onNext)
    removeEventListener('wheel', onWheel)
    removeEventListener('touchstart', onTouchStart)
    removeEventListener('touchmove', onTouchMove)
    removeEventListener('touchend', onTouchEnd)
    removeEventListener('keydown', onKey)
    removeEventListener('resize', onResize)
  }
}
