// ============================================================
//  표지 인트로: 별자리 주사위 → 표지가 몇 장의 카드로 나뉨 → 한 장이 뒤집힘 → 모래로 흩어짐
//  React 밖에서 돌아가는 순수 JS 연출. runIntro()가 정리 함수를 돌려줌.
// ============================================================

const GILT = '#C8A45E' // 숨겨진 금빛 실선
const SUITS = ['♠', '♥', '♣', '♦'] // 뒤집힌 카드의 문양은 무작위
const RED_SUITS = new Set(['♥', '♦'])

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
// CSS의 cubic-bezier와 같은 곡선
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
  const X = (t) => ((ax * t + bx) * t + cx) * t
  const Y = (t) => ((ay * t + by) * t + cy) * t
  return (x) => {
    let lo = 0, hi = 1, t = x
    for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (X(t) < x) lo = t; else hi = t }
    return Y(t)
  }
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const easeOut = (t) => 1 - Math.pow(1 - t, 3)
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// 정육면체 꼭짓점·모서리·면(눈 위치)
const V = []
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) V.push([x, y, z])
const E = []
for (let i = 0; i < 8; i++)
  for (let j = i + 1; j < 8; j++) {
    const d = V[i].reduce((n, v, k) => n + (v !== V[j][k] ? 1 : 0), 0)
    if (d === 1) E.push([i, j])
  }
const P = 0.55 // 눈 간격
const PIPS = {
  1: [[0, 0]],
  2: [[-P, -P], [P, P]],
  3: [[-P, -P], [0, 0], [P, P]],
  4: [[-P, -P], [P, -P], [-P, P], [P, P]],
  5: [[-P, -P], [P, -P], [0, 0], [-P, P], [P, P]],
  6: [[-P, -P], [P, -P], [-P, 0], [P, 0], [-P, P], [P, P]],
}
// 면: 숫자, 법선, 면 위 좌표축(u, v)
const FACES = [
  { n: 1, N: [0, 0, 1], U: [1, 0, 0], W: [0, 1, 0] },
  { n: 6, N: [0, 0, -1], U: [-1, 0, 0], W: [0, 1, 0] },
  { n: 3, N: [1, 0, 0], U: [0, 0, -1], W: [0, 1, 0] },
  { n: 4, N: [-1, 0, 0], U: [0, 0, 1], W: [0, 1, 0] },
  { n: 2, N: [0, 1, 0], U: [1, 0, 0], W: [0, 0, -1] },
  { n: 5, N: [0, -1, 0], U: [1, 0, 0], W: [0, 0, 1] },
]
// 숫자 N이 정면(+z)을 보게 하는 회전값 (rx, ry)
const TARGET = { 1: [0, 0], 6: [0, Math.PI], 3: [0, -Math.PI / 2], 4: [0, Math.PI / 2], 2: [Math.PI / 2, 0], 5: [-Math.PI / 2, 0] }

// 착지 후에도 입체로 보이도록 살짝 비스듬히 바라보는 시점
const TILT_X = 0.34, TILT_Y = -0.5 // 정면이 보이고, 윗면과 오른쪽 면이 살짝 보이는 각도
export function view(p, rx, ry, rz) {
  const [x, y, z] = rotate(p, rx, ry, rz)
  return rotate([x, y, z], TILT_X, TILT_Y, 0)
}

export function rotate([x, y, z], rx, ry, rz) {
  // Ry → Rx → Rz 순서
  let c = Math.cos(ry), s = Math.sin(ry)
  ;[x, z] = [x * c + z * s, -x * s + z * c]
  c = Math.cos(rx); s = Math.sin(rx)
  ;[y, z] = [y * c - z * s, y * s + z * c]
  c = Math.cos(rz); s = Math.sin(rz)
  ;[x, y] = [x * c - y * s, x * s + y * c]
  return [x, y, z]
}

function makeStars(W, H) {
  const n = Math.round((W * H) / 4200)
  const stars = []
  for (let i = 0; i < n; i++) {
    const big = Math.random() < 0.07
    stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: big ? 1 + Math.random() * 0.9 : 0.35 + Math.random() * 0.6,
      a: big ? 0.7 + Math.random() * 0.3 : 0.15 + Math.random() * 0.45,
      tw: Math.random() < 0.25 ? 0.6 + Math.random() * 1.6 : 0,
      ph: Math.random() * 6.28,
      big,
    })
  }
  return stars
}

function glow(ctx, x, y, r, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5)
  g.addColorStop(0, `rgba(255,255,255,${a})`)
  g.addColorStop(0.25, `rgba(255,255,255,${a * 0.35})`)
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.beginPath(); ctx.arc(x, y, r * 5, 0, 6.283); ctx.fill()
  ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a + 0.15)})`
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill()
}

export function runIntro(root, { card, onDone, onReveal = () => {} }) {
  const sky = root.querySelector('.cover-sky')
  const dieCanvas = root.querySelector('.cover-die')
  const logo = root.querySelector('.cover-logo')
  const pip = root.querySelector('.cover-logo .pip')
  const rankEl = root.querySelector('.cover-rank')
  const caption = root.querySelector('.cover-caption')
  const svg = root.querySelector('.cover-lines')
  const box = root.querySelector('.cover-cards')
  const skip = root.querySelector('.cover-skip')
  const ctx = sky.getContext('2d')
  const dctx = dieCanvas.getContext('2d')

  let alive = true
  let raf = 0
  const anims = []
  const A = (el, kf, opt) => { const a = el.animate(kf, { fill: 'forwards', ...opt }); anims.push(a); return a }

  // ---------- 배치 ----------
  const W = root.clientWidth, H = root.clientHeight, dpr = Math.min(2, devicePixelRatio || 1)
  for (const [c, g] of [[sky, ctx], [dieCanvas, dctx]]) {
    c.width = W * dpr; c.height = H * dpr
    c.style.width = W + 'px'; c.style.height = H + 'px'
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  const stars = makeStars(W, H)
  const rnd = (n) => Math.floor(Math.random() * n)

  const N = card.n       // 주사위 숫자 = 뒤집힌 카드 숫자
  const suit = card.suit // 뒤집힌 카드 문양 (본문 귀퉁이에도 같은 카드가 표시됨)
  const cols = W > H ? 3 : 2, rows = W > H ? 2 : 3
  const gap = 8, pad = 10
  const sw = (W - pad * 2 - gap * (cols - 1)) / cols
  const sh = (H - pad * 2 - gap * (rows - 1)) / rows
  const sections = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      sections.push({ r, c, x: pad + c * (sw + gap), y: pad + r * (sh + gap) })
  const pick = sections[rnd(sections.length)] // 뒤집힐 위치도 무작위

  const logoY = Math.round(H * 0.17)
  logo.style.top = logoY + 'px'
  caption.style.top = Math.round(logoY + Math.min(W * 0.11, 58) * 0.9) + 'px'

  // 주사위는 항상 화면 정중앙에서 구름
  const s = Math.min(sw, sh) * 0.17
  const dieX = W / 2
  const dieY = H / 2
  const top = pick.r === 0 // 뒤집힐 칸이 맨 윗줄이면 로고·문구가 잠시 비켜줌
  rankEl.style.left = dieX + 'px'
  rankEl.style.top = dieY + s * 1.9 + 'px'
  rankEl.style.fontSize = Math.max(16, s * 0.75) + 'px'
  rankEl.textContent = N

  // 칸 (앞면은 밤하늘 조각, 뒷면은 카드 앞면)
  box.innerHTML = ''
  const red = RED_SUITS.has(suit)
  const secEls = sections.map((sec) => {
    const el = document.createElement('div')
    el.className = 'csec'
    Object.assign(el.style, { left: sec.x + 'px', top: sec.y + 'px', width: sw + 'px', height: sh + 'px' })
    if (sec === pick) {
      el.innerHTML =
        `<div class="csec-in"><div class="csec-front"></div>` +
        `<div class="csec-face${red ? ' is-red' : ''}" style="font-size:${Math.min(sw, sh) * 0.12}px">` +
        `<span class="ix">${N}<i>${suit}</i></span><b>${suit}</b><em>${N}</em><span class="ix ix--end">${N}<i>${suit}</i></span></div></div>`
    }
    box.append(el)
    return el
  })
  const pickEl = secEls[sections.indexOf(pick)]

  // 숨겨진 금빛 실선: 표지를 몇 장의 카드로 나누는 테두리
  const NS = 'http://www.w3.org/2000/svg'
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  svg.innerHTML = ''
  const rr = 14
  const outline = (x, y, w, h) => `M${x + w / 2},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h - rr} Q${x + w},${y + h} ${x + w - rr},${y + h} H${x + rr} Q${x},${y + h} ${x},${y + h - rr} V${y + rr} Q${x},${y} ${x + rr},${y} Z`
  const lines = sections.map((sec) => {
    const p = document.createElementNS(NS, 'path')
    p.setAttribute('d', outline(sec.x, sec.y, sw, sh))
    p.setAttribute('fill', 'none'); p.setAttribute('stroke', GILT)
    p.setAttribute('stroke-width', sec === pick ? 1.1 : 0.7)
    p.setAttribute('opacity', sec === pick ? 0.85 : 0.45)
    svg.append(p)
    const L = p.getTotalLength()
    p.style.strokeDasharray = L; p.style.strokeDashoffset = L
    const dist = Math.hypot(sec.x + sw / 2 - dieX, sec.y + sh / 2 - dieY)
    return { p, dist }
  })

  // ---------- 그리기 ----------
  const dust = []
  const state = { t0: performance.now(), sky: 0, die: { x: -s * 3, y: dieY, rx: 0, ry: 0, rz: 0, a: 0, bright: 0 } }
  const F = s * 40 // 원근을 아주 약하게: 찌그러지지 않은 정육면체로 보이게

  function drawDie(g, d) {
    if (d.a <= 0) return
    // 바닥에 비친 은은한 금빛 그림자 (뛰어오르면 작고 흐려짐)
    const k = d.shadow == null ? 1 : d.shadow
    const gy = dieY + s * 1.45
    g.save()
    g.translate(d.x, gy); g.scale(k, k * 0.22)
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, s * 1.5)
    gr.addColorStop(0, `rgba(200,164,94,${0.28 * d.a * (0.45 + 0.55 * (k - 0.6) / 0.4)})`)
    gr.addColorStop(1, 'rgba(200,164,94,0)')
    g.fillStyle = gr
    g.beginPath(); g.arc(0, 0, s * 1.5, 0, 6.283); g.fill()
    g.restore()
    const pts = V.map((v) => {
      const [x, y, z] = view(v, d.rx, d.ry, d.rz)
      const k = F / (F - z * s)
      return { x: d.x + x * s * k, y: d.y - y * s * k, z }
    })
    for (const [i, j] of E) {
      const back = (pts[i].z + pts[j].z) / 2 < -0.2
      g.strokeStyle = `rgba(255,255,255,${(back ? 0.14 : 0.45 + d.bright * 0.3) * d.a})`
      g.lineWidth = back ? 0.6 : 1
      g.beginPath(); g.moveTo(pts[i].x, pts[i].y); g.lineTo(pts[j].x, pts[j].y); g.stroke()
    }
    for (const p of pts) glow(g, p.x, p.y, p.z < -0.2 ? 0.7 : 1.1, (p.z < -0.2 ? 0.3 : 0.8) * d.a)
    for (const f of FACES) {
      const nz = view(f.N, d.rx, d.ry, d.rz)[2]
      if (nz <= 0.05) continue
      const vis = clamp((nz - 0.05) / 0.5, 0, 1)
      for (const [u, w] of PIPS[f.n]) {
        const local = [0, 1, 2].map((k) => f.N[k] + f.U[k] * u + f.W[k] * w)
        const [x, y, z] = view(local, d.rx, d.ry, d.rz)
        const k = F / (F - z * s)
        const lit = f.n === N ? d.bright : 0
        glow(g, d.x + x * s * k, d.y - y * s * k, Math.max(1.6, s * 0.05) + lit * 1.1, (0.7 + lit * 0.3) * vis * d.a)
      }
    }
  }

  function frameLoop(now) {
    if (!alive) return
    const t = (now - state.t0) / 1000
    ctx.clearRect(0, 0, W, H)
    for (const st of stars) {
      const tw = st.tw ? 0.55 + 0.45 * Math.sin(t * st.tw * 2 + st.ph) : 1
      const a = st.a * tw * state.sky
      if (st.big) glow(ctx, st.x, st.y, st.r, a)
      else { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, 6.283); ctx.fill() }
    }
    dctx.clearRect(0, 0, W, H)
    drawDie(dctx, state.die)
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i]
      if (now < p.born) continue
      p.life++
      p.vx += 0.012; p.vy -= 0.006
      p.x += p.vx; p.y += p.vy
      const a = 1 - p.life / p.max
      if (a <= 0) { dust.splice(i, 1); continue }
      dctx.fillStyle = `rgba(${p.col},${a})`
      dctx.fillRect(p.x, p.y, p.r, p.r)
    }
    raf = requestAnimationFrame(frameLoop)
  }
  raf = requestAnimationFrame(frameLoop)

  const tween = (ms, fn, ease = (x) => x) => new Promise((res) => {
    const start = performance.now()
    const step = (now) => {
      if (!alive) return res()
      const p = clamp((now - start) / ms, 0, 1)
      fn(ease(p))
      if (p < 1) requestAnimationFrame(step); else res()
    }
    requestAnimationFrame(step)
  })

  // ---------- 타임라인 ----------
  let finished = false
  function finish() {
    if (finished) return
    finished = true
    alive = false
    cancelAnimationFrame(raf)
    removeEventListener('keydown', onKey)
    onDone()
  }
  function onKey(e) { if (e.key === 'Escape') skipNow() }
  async function skipNow() {
    if (finished) return
    alive = false
    anims.forEach((a) => a.pause())
    await root.parentElement.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' }).finished
    finish()
  }
  skip.addEventListener('click', skipNow)
  addEventListener('keydown', onKey)
  const ok = () => { if (!alive) throw 'stop' }

  ;(async () => {
    await document.fonts.ready
    ok()
    // 1. 밤하늘, 필기체 로고, 한 줄 문구
    tween(900, (p) => { state.sky = p }, easeOut)
    A(logo, [
      { opacity: 1, clipPath: 'inset(-30% 100% -30% -10%)', filter: 'blur(2px)' },
      { opacity: 1, clipPath: 'inset(-30% -10% -30% -10%)', filter: 'blur(0px)' },
    ], { duration: 1300, delay: 100, easing: 'cubic-bezier(.45,.05,.3,1)' })
    A(caption, [{ opacity: 0, letterSpacing: '0.5em' }, { opacity: 1, letterSpacing: '0.3em' }], { duration: 1000, delay: 900, easing: 'cubic-bezier(.2,.8,.2,1)' })
    await sleep(500); ok()

    // 2. 별자리 주사위가 그 칸에 나타나 한 번 통통 튀며 구른 뒤 멈춘다
    const [trx, try_] = TARGET[N]
    const d = state.die
    d.x = dieX; d.y = dieY
    const rx0 = trx - Math.PI * 2, ry0 = try_ - Math.PI * 2 // 한 바퀴씩 돌고 숫자 N이 정면으로
    d.rx = rx0; d.ry = ry0; d.rz = 0
    await tween(300, (p) => { d.a = p }, easeOut)
    ok()
    const spin = bezier(0.4, 0.1, 0.3, 1)
    const up = bezier(0.2, 0.7, 0.4, 1), down = bezier(0.6, 0, 0.8, 0.4), land = bezier(0.3, 0.7, 0.5, 1), tip = bezier(0.5, 0, 0.8, 0.5)
    const hopH = s * 1.7
    const hops = [[0.1, 0.38, 0, 1, up], [0.38, 0.66, 1, 0, down], [0.66, 0.76, 0, 0.12, land], [0.76, 0.86, 0.12, 0, tip]]
    const hopAt = (p) => {
      for (const [a0, a1, v0, v1, f] of hops) if (p >= a0 && p <= a1) return v0 + (v1 - v0) * f((p - a0) / (a1 - a0))
      return 0
    }
    await tween(1300, (p) => {
      const e = p < 0.1 ? 0 : p > 0.7 ? 1 : spin((p - 0.1) / 0.6)
      d.rx = rx0 + (trx - rx0) * e
      d.ry = ry0 + (try_ - ry0) * e
      const h = hopAt(p)
      d.y = dieY - h * hopH
      d.shadow = 1 - h * 0.4
    })
    d.rx = trx; d.ry = try_; d.y = dieY; d.shadow = 1
    ok()

    // 3. 숫자가 나온다
    tween(500, (p) => { d.bright = Math.sin(p * Math.PI) * 0.6 + p * 0.4 })
    A(rankEl, [{ opacity: 0, transform: 'translate(-50%, 6px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' })
    await sleep(450); ok()

    // 4. 표지가 몇 장의 카드로 나뉘어 있었다: 주사위 쪽부터 금빛 테두리가 드러남
    pip.classList.add('is-red')
    const maxL = Math.max(...lines.map((l) => l.dist)) || 1
    lines.forEach(({ p, dist }) => A(p, [{ strokeDashoffset: p.style.strokeDashoffset }, { strokeDashoffset: 0 }], { duration: 900, delay: (dist / maxL) * 300, easing: 'cubic-bezier(.5,0,.2,1)' }))
    await sleep(900); ok()

    // 5. 주사위가 사라지고, 그 칸이 카드처럼 뒤집힘 (앞면은 그 자리의 밤하늘 조각)
    pickEl.querySelector('.csec-front').style.background =
      `url(${sky.toDataURL()}) ${-pick.x}px ${-pick.y}px / ${W}px ${H}px no-repeat, #000`
    pickEl.style.opacity = 1
    tween(450, (p) => { d.a = 1 - p }, easeOut)
    A(rankEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 })
    await sleep(200); ok()
    if (top) {
      A(logo, [{ opacity: 1 }, { opacity: 0.18 }], { duration: 500 })
      A(caption, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 })
    }
    const inner = pickEl.querySelector('.csec-in')
    await A(inner, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], { duration: 750, easing: 'cubic-bezier(.6,0,.2,1)' }).finished
    ok()
    await sleep(450); ok()

    // 6. 표지 전체가 모래가 되어 흩어진다 (뒤집힌 카드에서부터)
    onReveal()
    const t0 = performance.now()
    const sandFrom = (rect, delay, n, col) => {
      for (let i = 0; i < n; i++) {
        dust.push({
          x: rect.x + Math.random() * rect.w, y: rect.y + Math.random() * rect.h,
          vx: (Math.random() - 0.3) * 0.8, vy: -(0.2 + Math.random() * 1.1),
          r: 0.6 + Math.random() * 1.3, life: 0, max: 60 + Math.random() * 80,
          col: col || (Math.random() < 0.65 ? '214,178,110' : '240,236,228'),
          born: t0 + delay + Math.random() * 420,
        })
      }
    }
    const maxD = Math.max(...sections.map((x) => Math.hypot(x.x - pick.x, x.y - pick.y))) || 1
    sections.forEach((sec, i) => {
      const delay = (Math.hypot(sec.x - pick.x, sec.y - pick.y) / maxD) * 450
      const isPick = sec === pick
      sandFrom({ x: sec.x, y: sec.y, w: sw, h: sh }, delay, isPick ? 520 : 160, isPick ? '236,231,220' : undefined)
      if (isPick) A(pickEl, [{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(4px)' }], { duration: 600, delay: 80, easing: 'ease-in' })
      A(lines[i].p, [{ opacity: lines[i].p.getAttribute('opacity') }, { opacity: 0 }], { duration: 600, delay: delay + 100 })
    })
    const lr = logo.getBoundingClientRect(), sr = root.getBoundingClientRect()
    sandFrom({ x: lr.left - sr.left, y: lr.top - sr.top, w: lr.width, h: lr.height }, 250, 240, '240,236,228')
    A(logo, [{ opacity: top ? 0.18 : 1 }, { opacity: 0 }], { duration: 600, delay: 300, easing: 'ease-in' })
    if (!top) A(caption, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 200 })
    A(skip, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 })
    A(sky, [{ opacity: 1 }, { opacity: 0 }], { duration: 1000, delay: 300 })
    await A(root, [{ backgroundColor: 'rgba(0,0,0,1)' }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: 1100, delay: 400, easing: 'ease-in-out' }).finished
    ok()
    await sleep(150)
    finish()
  })().catch(() => {})

  return () => {
    alive = false
    cancelAnimationFrame(raf)
    removeEventListener('keydown', onKey)
    anims.forEach((a) => a.cancel())
  }
}
