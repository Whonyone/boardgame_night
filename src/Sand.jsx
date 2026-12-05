import { useEffect, useRef } from 'react'

// ============================================================
//  모래가 되어 사라지는 연출
//  data-sand 가 붙은 요소가 화면 위쪽 경계선을 넘어가면,
//  넘어간 부분부터 알갱이처럼 부서지며 사라지고 금빛 모래가 흩날림.
//  다시 스크롤을 내리면(위로 올리면) 모래가 다시 모여 원래대로 보임.
// ============================================================

const EDGE_H = 72 // 부서지는 띠의 높이(px)

// 위쪽은 투명, 아래쪽은 불투명한 '모래 결' 마스크 이미지 (한 번만 만듦)
function makeEdgeMask() {
  const w = 160, h = EDGE_H
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')
  const img = g.createImageData(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const t = y / (h - 1)
      const grain = Math.random() * 0.9 + 0.05
      const a = t > grain ? 255 : 0
      const i = (y * w + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 0
      img.data[i + 3] = a
    }
  g.putImageData(img, 0, 0)
  return c.toDataURL()
}

export default function Sand() {
  const ref = useRef(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    document.documentElement.style.setProperty('--sand-edge', `url(${makeEdgeMask()})`)
    document.documentElement.classList.add('has-sand')

    const c = ref.current
    const g = c.getContext('2d')
    let W = 0, H = 0, dpr = 1
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1)
      W = innerWidth; H = innerHeight
      c.width = W * dpr; c.height = H * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const parts = []
    const last = new WeakMap()
    let raf = 0, idle = 0

    function emit(x0, x1, y, n) {
      for (let i = 0; i < n && parts.length < 900; i++) {
        const gold = Math.random() < 0.7
        parts.push({
          x: x0 + Math.random() * (x1 - x0),
          y: y + (Math.random() - 0.5) * 10,
          vx: 0.15 + Math.random() * 0.7,
          vy: -(0.25 + Math.random() * 0.9),
          r: 0.4 + Math.random() * 1.1,
          life: 0,
          max: 50 + Math.random() * 70,
          col: gold ? '214,178,110' : '240,236,228',
        })
      }
    }

    function step() {
      const line = H * 0.07 // 이 선을 넘어가면 모래가 됨 (제목이 일찍 먹히지 않게 위쪽으로)
      const els = document.querySelectorAll('[data-sand]')
      for (const el of els) {
        const r = el.getBoundingClientRect()
        const eaten = Math.max(0, Math.min(r.height + EDGE_H, line - r.top + EDGE_H * 0.5))
        const sy = Math.round(eaten)
        const prev = last.get(el) || 0
        if (sy !== prev) {
          el.style.setProperty('--sy', sy + 'px')
          last.set(el, sy)
          if (sy > prev && r.bottom > 0 && r.top < line) {
            const n = Math.min(40, Math.ceil(((sy - prev) * r.width) / 900))
            emit(Math.max(0, r.left), Math.min(W, r.right), line, n)
          }
        }
      }
      // 모래 알갱이
      g.clearRect(0, 0, W, H)
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        p.life++
        p.vx += 0.01; p.vy -= 0.004
        p.x += p.vx; p.y += p.vy
        const a = 1 - p.life / p.max
        if (a <= 0) { parts.splice(i, 1); continue }
        g.fillStyle = `rgba(${p.col},${a * 0.85})`
        g.fillRect(p.x, p.y, p.r, p.r)
      }
      if (parts.length || idle < 30) { idle = parts.length ? 0 : idle + 1; raf = requestAnimationFrame(step) }
      else raf = 0
    }
    const kick = () => { idle = 0; if (!raf) raf = requestAnimationFrame(step) }
    addEventListener('scroll', kick, { passive: true })
    addEventListener('resize', () => { resize(); kick() })
    kick()
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', kick)
      document.documentElement.classList.remove('has-sand')
    }
  }, [])

  return <canvas ref={ref} className="sand" aria-hidden="true" />
}
