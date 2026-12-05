import { useEffect, useRef, useState } from 'react'
import { APPLY_LINK, INSTAGRAM_LINK, SCHEDULE, PLACE, GAMES } from './links.js'
import Intro from './Intro.jsx'
import knightLogo from './assets/knight-moon.png'
import NightSky from './NightSky.jsx'
import Sand from './Sand.jsx'
import { startPager } from './pager.js'

// 배포 주소 기준 경로 (GitHub Pages에서는 /boardgame_night/)
const BASE = import.meta.env.BASE_URL

// 모임 사진: src/assets/moments 폴더에 사진을 넣으면 자동으로 흐르는 띠에 추가돼요
const MOMENT_FILES = Object.entries(
  import.meta.glob('./assets/moments/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' })
).sort(([a], [b]) => a.localeCompare(b)).map(([, url]) => url)

// 사진이 아직 없으면 빈 자리를 대신 보여주는 컴포넌트
function Photo({ src, alt, label, className = '' }) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <div className={`photo photo--empty ${className}`} role="img" aria-label={alt}>
        <span className="photo__hint">사진 준비 중<small>{label}</small></span>
      </div>
    )
  }
  return <img className={`photo ${className}`} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
}

// 사진 띠 양 끝: 얇은 흰 가루 띠 + 바깥으로 부스러져 흩날리는 알갱이
const DUST_EDGE = 14 // 띠 바깥 여백(px) = .moments 좌우 margin
function EdgeDust() {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, raf = 0, visible = true, last = performance.now()
    let band = [], parts = []
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const makeBand = () => {
      band = []
      for (const side of [-1, 1]) {
        const edge = side < 0 ? DUST_EDGE : w - DUST_EDGE
        for (let y = 0; y < h; y += 1) {
          for (let d = -3; d < 5; d++) { // d>0: 사진 안쪽, d<0: 바깥
            const pr = d >= 0 ? 0.62 * Math.pow(1 - d / 5, 1.4) : 0.16 * (1 + d / 3)
            if (Math.random() < pr) band.push({ x: edge - side * d - (side > 0 ? 1 : 0), y, a: 0.5 + Math.random() * 0.5 })
          }
        }
      }
    }
    const resize = () => {
      const r = cv.getBoundingClientRect()
      w = Math.round(r.width); h = Math.round(r.height)
      cv.width = w * dpr; cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      makeBand(); parts = []
    }
    const spawn = (side) => {
      const edge = side < 0 ? DUST_EDGE : w - DUST_EDGE
      return {
        side, x: edge + side * (Math.random() * 5) * -1 + (side < 0 ? 0 : -1),
        y: Math.random() * h,
        vx: -side * (5 + Math.random() * 13) * -1, // 바깥쪽으로
        vy: (Math.random() - 0.65) * 6,
        life: 0, max: 0.9 + Math.random() * 1.6,
        s: Math.random() < 0.25 ? 2 : 1,
        a: 0.6 + Math.random() * 0.4,
      }
    }
    const draw = (dt) => {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#fff'
      for (const g of band) {
        if (!still && Math.random() < 0.004) g.a = 0.35 + Math.random() * 0.65 // 반짝임
        ctx.globalAlpha = g.a; ctx.fillRect(g.x, g.y, 1, 1)
      }
      if (!still) {
        const want = Math.round(h * 0.16) // 가장자리마다 떠 있는 알갱이 수
        for (const side of [-1, 1]) {
          const n = parts.filter((q) => q.side === side).length
          for (let i = n; i < want; i++) if (Math.random() < 0.08) parts.push(spawn(side))
        }
        parts = parts.filter((q) => (q.life += dt) < q.max)
        for (const q of parts) {
          q.x += q.vx * dt; q.y += q.vy * dt
          const t = q.life / q.max
          ctx.globalAlpha = q.a * (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85)
          ctx.fillRect(q.x, q.y, q.s, q.s)
        }
      }
      ctx.globalAlpha = 1
    }
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now
      if (visible) draw(dt)
      raf = requestAnimationFrame(loop)
    }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(cv)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }); io.observe(cv)
    if (still) draw(0); else raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [])
  return <canvas ref={ref} className="moments-dust" aria-hidden="true" />
}

// 위 줄은 왼쪽, 아래 줄은 오른쪽으로 흐르는 사진 띠. 손가락을 대거나 마우스를 올리면 멈춤
function Moments() {
  const [held, setHeld] = useState(false)
  const rows = [MOMENT_FILES.filter((_, i) => i % 2 === 0), MOMENT_FILES.filter((_, i) => i % 2 === 1)]
  const hold = () => setHeld(true)
  const release = () => setHeld(false)
  return (
    <div className="moments-wrap" data-sand>
    <EdgeDust />
    <div className={`moments ${held ? 'is-held' : ''}`}
      onPointerDown={hold} onPointerUp={release} onPointerCancel={release} onPointerLeave={release}>
      {rows.map((row, r) => (
        <div className={`moments__row moments__row--${r ? 'right' : 'left'}`} key={r}>
          <div className="moments__track" style={{ '--dur': `${row.length * (r ? 6.4 : 5.6)}s` }}>
            {[0, 1].map((copy) =>
              row.map((src, i) => (
                <img key={`${copy}-${i}`} className="moments__img" src={src} loading="lazy" decoding="async"
                  alt={copy ? '' : `모임 사진 ${r + 1 + i * 2}`} aria-hidden={copy ? 'true' : undefined} draggable="false" />
              ))
            )}
          </div>
        </div>
      ))}
    </div>
    </div>
  )
}

// 외부 링크는 새 탭에서 열림
function ExtLink({ href, className, children }) {
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

// 챕터 사이 장식: 금빛 실선 사이의 체스 말
function Divider({ piece }) {
  return (
    <div className="divider" aria-hidden="true">
      <span className="divider__line" /><span className="divider__piece">{piece}</span><span className="divider__line" />
    </div>
  )
}

// 챕터 머리: 필기체 영문 + 한글 제목
function Head({ id }) {
  const c = CHAPTERS[id]
  return (
    <div className="head" data-sand data-sc-in data-sc-stagger="70">
      <p className="head__script" aria-hidden="true">{c.script}</p>
      <h2 className="head__title">{c.title}</h2>
    </div>
  )
}

const CHAPTERS = {
  about: { rank: 'A', suit: '♠', title: '모임 소개', script: 'The Gathering' },
  when: { rank: '2', suit: '♥', title: '일정과 장소', script: 'When & Where' },
  games: { rank: '3', suit: '♣', title: '주로 하는 게임', script: 'Our Games' },
  photos: { rank: '4', suit: '♦', title: '모임 사진', script: 'Moments' },
  join: { rank: '5', suit: '♠', title: '함께 놀아요', script: 'Join the Table' },
  contact: { rank: '6', suit: '♥', title: '문의', script: 'Send a Word' },
}
const GAME_RANKS = ['J', 'Q', 'K', '10', '9', '8', '7']

// 목차: 챕터마다 장식선에 놓인 체스 말로 바로 이동
const TOC = [
  { id: 'top', piece: '♘', title: '처음으로' },
  { id: 'about', piece: '♞', title: CHAPTERS.about.title },
  { id: 'when', piece: '♝', title: CHAPTERS.when.title },
  { id: 'games', piece: '♜', title: CHAPTERS.games.title },
  { id: 'photos', piece: '♛', title: CHAPTERS.photos.title },
  { id: 'join', piece: '♚', title: CHAPTERS.join.title },
  { id: 'contact', piece: '♟', title: CHAPTERS.contact.title },
]
function Rail() {
  const [cur, setCur] = useState('top')
  const [announce, setAnnounce] = useState(false)
  const first = useRef(true)

  // 지금 보고 있는 장
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      let id = 'top'
      for (const t of TOC) {
        const el = document.getElementById(t.id)
        if (el && el.getBoundingClientRect().top <= innerHeight * 0.4) id = t.id
      }
      setCur(id)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    return () => { removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [])

  // 장이 바뀌면 그 장 이름이 잠깐 옆에 떴다 사라짐
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setAnnounce(true)
    const t = setTimeout(() => setAnnounce(false), 1500)
    return () => clearTimeout(t)
  }, [cur])

  return (
    <nav className="rail" aria-label="페이지 바로 가기">
      <ol>
        {TOC.map((t) => {
          const on = t.id === cur
          return (
            <li key={t.id}>
              <button
                type="button"
                className={`rail__item${on && announce ? ' is-announce' : ''}`}
                aria-current={on ? 'true' : undefined}
                aria-label={t.title}
                onClick={() => dispatchEvent(new CustomEvent('bgn-goto', { detail: t.id }))}
              >
                <span className="rail__piece" aria-hidden="true">{t.piece}</span>
                <span className="rail__tip" aria-hidden="true">{t.title}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

// 각 장 아래: 다음 장으로 넘기라는 표시 (누르면 다음 장으로)
function ScrollCue() {
  return (
    <button type="button" className="cue" aria-label="다음 장으로" onClick={() => dispatchEvent(new CustomEvent('bgn-next'))}>
      <span className="cue__word" aria-hidden="true">scroll</span>
      <span className="cue__line" aria-hidden="true"><i /></span>
    </button>
  )
}

// 이번 방문의 카드: 표지에서 뒤집힌 카드와 같은 숫자·문양이 본문 귀퉁이에 표시됨
const SUIT_SET = ['♠', '♥', '♣', '♦']
function drawCard(fresh) {
  try {
    if (!fresh) {
      const saved = JSON.parse(sessionStorage.getItem('bgn-card') || 'null')
      if (saved && saved.n && saved.suit) return saved
    }
  } catch { /* 저장 불가 환경 */ }
  const card = { n: 1 + Math.floor(Math.random() * 6), suit: SUIT_SET[Math.floor(Math.random() * 4)] }
  try { sessionStorage.setItem('bgn-card', JSON.stringify(card)) } catch { /* 저장 불가 환경 */ }
  return card
}

// 페이지 전체를 한 장의 카드처럼: 왼쪽 위와 오른쪽 아래 귀퉁이 표시
function CardCorners({ card, show }) {
  const red = card.suit === '♥' || card.suit === '♦'
  const cls = `corner${red ? ' corner--red' : ''}${show ? ' is-on' : ''}`
  return (
    <>
      <span className={`${cls} corner--tl`} aria-label={`이번 카드 ${card.n}${card.suit}`}><b>{card.n}</b><i>{card.suit}</i></span>
      <span className={`${cls} corner--br`} aria-hidden="true"><b>{card.n}</b><i>{card.suit}</i></span>
    </>
  )
}

// 표지는 처음 방문할 때 한 번만. 주소 뒤에 ?intro=1 을 붙이면 다시 볼 수 있어요.
function shouldPlayIntro() {
  try {
    const q = new URLSearchParams(location.search).get('intro')
    if (q === '1') return true
    if (q === '0') return false
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    if (import.meta.env.DEV) return true // 개발 중(npm run dev)에는 새로고침할 때마다 표지를 보여줌
    return sessionStorage.getItem('bgn-intro-seen') !== '1'
  } catch {
    return true
  }
}

export default function App() {
  const [intro, setIntro] = useState(shouldPlayIntro)
  const [card] = useState(() => drawCard(intro))
  const mastRef = useRef(null)

  // scroll-craft 엔진 연결
  useEffect(() => {
    const sc = window.ScrollCraft && window.ScrollCraft.mount(document.body)
    return () => sc && sc.destroy && sc.destroy()
  }, [])

  // 슬라이드처럼 한 장씩 넘기기
  useEffect(() => startPager(), [])


  // 표지가 걷히기 시작하면 대표 화면이 차례로 들어옴
  const revealedRef = useRef(false)
  const [revealed, setRevealed] = useState(false)
  function introReveal() {
    if (revealedRef.current) return
    revealedRef.current = true
    window.scrollTo(0, 0)
    setRevealed(true)
    const items = mastRef.current ? mastRef.current.querySelectorAll('.mast-in') : []
    items.forEach((el, i) =>
      el.animate(
        [{ opacity: 0, transform: 'translateY(16px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
        { duration: 1100, delay: 250 + i * 140, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' },
      ),
    )
  }
  function introDone() {
    try { sessionStorage.setItem('bgn-intro-seen', '1') } catch { /* 저장 불가 환경 */ }
    introReveal()
    setIntro(false)
  }

  return (
    <>
      <NightSky />
      <Sand />
      {intro && <Intro card={card} onDone={introDone} onReveal={introReveal} />}
      {!intro && <Rail />}


      <main className="page" inert={intro ? '' : undefined}>
        <div className="sheet">
          {/* 대표 화면 */}
          <header className={`mast${intro && !revealed ? ' mast--hidden' : ''}`} data-slide data-chapter="mast" id="top" ref={mastRef}>
            <div className="mast__emblem mast-in" data-sand><span className="plate"><img src={knightLogo} alt="" width="500" height="500" /></span></div>
            <h1 className="wordmark mast-in" data-sand aria-label="boardgame._night">
              <span aria-hidden="true">boardgame</span><span className="pip" aria-hidden="true" /><span aria-hidden="true">_night</span>
            </h1>
            <p className="mast__where mast-in" data-sand>대전 보드게임 커뮤니티</p>
            <p className="mast__lede mast-in" data-sand>대전에서 밤새서 즐길 만큼<br />같이 노는 보드게임 커뮤니티</p>
            <div className="mast-in" data-sand>
              <ExtLink href={APPLY_LINK} className="btn btn--blood">참가 신청하기</ExtLink>
            </div>
            <ScrollCue />
          </header>

          {/* A ♠ 모임 소개 */}
          <section className="ch" data-slide data-chapter="about" data-sc-act="flow" id="about">
            <Divider piece="♞" />
            <Head id="about" />
            <div className="stack" data-sand data-sc-in data-sc-stagger="80">
              <p className="big-line">혼자와도 OK,<br />초보도 OK!</p>
              <p className="body">보드게임을 좋아하고 즐기는 사람이라면 누구든 환영해요.</p>
            </div>
            <figure className="frame" data-sand data-sc-reveal="up" data-sc-reveal-at="0.05 0.45">
              <Photo src={`${BASE}images/hero.jpg`} alt="boardgame._night 대표 사진" label="images/hero.jpg" className="photo--wide" />
            </figure>
            <ScrollCue />
          </section>

          {/* 2 ♥ 일정과 장소 */}
          <section className="ch" data-slide data-chapter="when" data-sc-act="flow" id="when">
            <Divider piece="♝" />
            <Head id="when" />
            <dl className="facts" data-sand data-sc-in data-sc-stagger="80">
              <div><dt>일정</dt><dd>{SCHEDULE}</dd></div>
              <div><dt>장소</dt><dd>{PLACE}</dd></div>
            </dl>
            <figure className="frame banner" data-sand data-sc-reveal="up" data-sc-reveal-at="0.05 0.45">
              <Photo src={`${BASE}images/banner.jpg`} alt="Board Game Night 배너" label="images/banner.jpg" className="photo--banner" />
            </figure>
            <ScrollCue />
          </section>

          {/* 3 ♣ 주로 하는 게임 */}
          <section className="ch" data-slide data-chapter="games" data-sc-act="flow" id="games">
            <Divider piece="♜" />
            <Head id="games" />
            <ul className="hand" data-sc-in data-sc-stagger="90">
              {GAMES.map((g, i) => {
                const rank = GAME_RANKS[i % GAME_RANKS.length]
                return (
                  <li className="pcard" key={g.name} data-sand>
                    <div className="pcard__in" data-sc-tilt="5">
                      <img className="pcard__bg" src={`${BASE}images/game-${i + 1}.jpg`} alt="" loading="lazy" aria-hidden="true" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                      <span className="pcard__ix" aria-hidden="true"><b>{rank}</b><i>♣</i></span>
                      <h3>{g.name}</h3>
                      <p>{g.desc}</p>
                      <span className="pcard__ix pcard__ix--end" aria-hidden="true"><b>{rank}</b><i>♣</i></span>
                    </div>
                  </li>
                )
              })}
            </ul>
            <ScrollCue />
          </section>

          {/* 4 ♦ 모임 사진 */}
          <section className="ch" data-slide data-chapter="photos" data-sc-act="flow" id="photos">
            <Divider piece="♛" />
            <Head id="photos" />
            <Moments />
            <ScrollCue />
          </section>

          {/* 5 ♠ 함께 놀아요 */}
          <section className="ch" data-slide data-chapter="join" data-sc-act="flow" id="join">
            <Divider piece="♚" />
            <Head id="join" />
            <div className="invite" data-sand data-sc-reveal="up" data-sc-reveal-at="0.02 0.4">
              <video className="invite__bg" src={`${BASE}videos/invite.mp4`} poster={`${BASE}images/invite-poster.jpg`} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
              <img className="mascot mascot--cheer" src={`${BASE}images/mascot-cheer.jpg`} alt="boardgame._night 마스코트 용사" loading="lazy" />
              <p className="invite__line">자리는 비워뒀어요.<br />오늘 밤, 한 판 하러 오세요.</p>
              <p className="invite__sub">아래 버튼을 눌러 참가 신청을 해주세요.</p>
              <ExtLink href={APPLY_LINK} className="btn btn--blood">참가 신청하기</ExtLink>
            </div>
            <ScrollCue />
          </section>

          {/* 6 ♥ 문의 + 끝 */}
          <footer className="ch ch--end" data-slide data-chapter="contact" data-sc-act="flow" id="contact">
            <Divider piece="♟" />
            <Head id="contact" />
            <img className="mascot mascot--hi" src={`${BASE}images/mascot-hi.jpg`} alt="손 흔드는 마스코트 용사" loading="lazy" data-sand />
            <p className="contact" data-sand data-sc-in>
              궁금한 건 인스타그램 DM으로 물어보세요.
              <ExtLink href={INSTAGRAM_LINK} className="contact__link">@boardgame._night</ExtLink>
            </p>
            <div className="colophon">
              <span className="wordmark wordmark--sm" aria-label="boardgame._night">
                <span aria-hidden="true">boardgame</span><span className="pip" aria-hidden="true" /><span aria-hidden="true">_night</span>
              </span>
              <span>© boardgame._night</span>
            </div>
          </footer>
        </div>
      </main>
    </>
  )
}
