import { useEffect, useRef } from 'react'

// 화면 전체에 고정된 밤하늘.
// 하얀 별들이 제각각 반짝이고, 큰 별은 빛날 때 십자 빛살이 생기며,
// 가끔 별똥별이 지나감. (동작 줄이기 설정이면 멈춘 밤하늘만 보여줌)
export default function NightSky() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const g = c.getContext('2d')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let stars = [], W = 0, H = 0, raf = 0
    const meteors = []
    let nextMeteor = performance.now() + 2500

    const setup = () => {
      const dpr = Math.min(2, devicePixelRatio || 1)
      W = innerWidth; H = innerHeight
      c.width = W * dpr; c.height = H * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round((W * H) / 4200)
      stars = Array.from({ length: n }, () => {
        const big = Math.random() < 0.07
        return {
          x: Math.random() * W, y: Math.random() * H,
          r: big ? 0.9 + Math.random() * 0.8 : 0.3 + Math.random() * 0.55,
          a: big ? 0.55 + Math.random() * 0.35 : 0.1 + Math.random() * 0.35,
          tw: Math.random() < 0.55 ? 0.3 + Math.random() * 1.4 : 0, // 반짝이는 속도
          depth: 0.35 + Math.random() * 0.65,                         // 반짝임 깊이
          ph: Math.random() * 6.28, big,
        }
      })
    }

    function spawnMeteor() {
      const fromLeft = Math.random() < 0.5
      const ang = (18 + Math.random() * 22) * (Math.PI / 180)
      const speed = 9 + Math.random() * 6
      meteors.push({
        x: fromLeft ? Math.random() * W * 0.6 : W * 0.4 + Math.random() * W * 0.6,
        y: Math.random() * H * 0.45,
        vx: Math.cos(ang) * speed * (fromLeft ? 1 : -1),
        vy: Math.sin(ang) * speed,
        len: 110 + Math.random() * 140,
        life: 0, max: 55 + Math.random() * 35,
      })
    }

    function glint(x, y, size, a) {
      g.strokeStyle = `rgba(255,255,255,${a})`
      g.lineWidth = 0.6
      g.beginPath()
      g.moveTo(x - size, y); g.lineTo(x + size, y)
      g.moveTo(x, y - size); g.lineTo(x, y + size)
      g.stroke()
    }

    const draw = (now) => {
      const t = now / 1000
      g.clearRect(0, 0, W, H)

      for (const s of stars) {
        const k = s.tw ? 1 - s.depth * (0.5 - 0.5 * Math.sin(t * s.tw * 2 + s.ph)) : 1
        const a = s.a * k
        if (s.big) {
          const gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 6)
          gr.addColorStop(0, `rgba(255,255,255,${a * 0.55})`)
          gr.addColorStop(1, 'rgba(255,255,255,0)')
          g.fillStyle = gr
          g.beginPath(); g.arc(s.x, s.y, s.r * 6, 0, 6.283); g.fill()
          if (k > 0.85) glint(s.x, s.y, s.r * 7 * (k - 0.85) / 0.15, a * 0.5) // 가장 밝을 때 빛살
        }
        g.fillStyle = `rgba(255,255,255,${a})`
        g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.283); g.fill()
      }

      // 별똥별
      if (!reduce && now > nextMeteor) {
        spawnMeteor()
        if (Math.random() < 0.18) setTimeout(spawnMeteor, 350) // 가끔 두 개가 연달아
        nextMeteor = now + 4500 + Math.random() * 7000
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i]
        m.life++
        m.x += m.vx; m.y += m.vy
        const p = m.life / m.max
        if (p >= 1) { meteors.splice(i, 1); continue }
        const fade = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85
        const sp = Math.hypot(m.vx, m.vy)
        const tx = m.x - (m.vx / sp) * m.len, ty = m.y - (m.vy / sp) * m.len
        const gr = g.createLinearGradient(m.x, m.y, tx, ty)
        gr.addColorStop(0, `rgba(255,255,255,${0.9 * fade})`)
        gr.addColorStop(0.25, `rgba(232,214,170,${0.35 * fade})`)
        gr.addColorStop(1, 'rgba(255,255,255,0)')
        g.strokeStyle = gr
        g.lineWidth = 1.3
        g.lineCap = 'round'
        g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(tx, ty); g.stroke()
        g.fillStyle = `rgba(255,255,255,${fade})`
        g.beginPath(); g.arc(m.x, m.y, 1.3, 0, 6.283); g.fill()
      }

      if (!reduce) raf = requestAnimationFrame(draw)
    }

    setup()
    raf = requestAnimationFrame(draw)
    const onResize = () => { setup(); if (reduce) draw(performance.now()) }
    addEventListener('resize', onResize)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', onResize) }
  }, [])

  return (
    <>
      <div className="nebula" aria-hidden="true" />
      <canvas ref={ref} className="night-sky" aria-hidden="true" />
    </>
  )
}
