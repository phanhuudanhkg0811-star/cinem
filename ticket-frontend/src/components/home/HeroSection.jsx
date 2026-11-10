import { useState, useEffect, useRef, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Icon } from '../common/Icons'
import { MOVIES, OFFERS, SLIDES, fmtDate } from '../../services/mockData'

gsap.registerPlugin(ScrollTrigger)

const DUR = 7000

export function HeroSection({ onOpenTrailer, onPrefillMovie, onCopyCode }) {
  const [cur, setCur] = useState(0)
  const heroRef = useRef(null)
  const shutterRef = useRef(null)
  const timerRef = useRef(null)
  const busyRef = useRef(false)
  const curRef = useRef(0)

  useEffect(() => {
    curRef.current = cur
  }, [cur])

  // Prepare auditorium seats SVG
  const renderSeatsSvg = () => {
    const W = 1600
    const rows = [
      { y: 70, n: 22, w: 58, h: 34 },
      { y: 120, n: 20, w: 66, h: 40 },
      { y: 180, n: 18, w: 76, h: 46 },
      { y: 250, n: 16, w: 88, h: 54 }
    ]
    let paths = ''
    rows.forEach((r) => {
      const gap = W / r.n
      for (let i = 0; i < r.n; i++) {
        const x = i * gap + (gap - r.w) / 2 + (r.n % 2 ? 0 : gap / 4)
        paths += `M${x} ${r.y + r.h} v-${r.h - 10} q0 -10 10 -10 h${r.w - 20} q10 0 10 10 v${r.h - 10}z `
      }
    })
    return (
      <svg viewBox={`0 0 ${W} 330`} preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b2232" />
            <stop offset=".6" stopColor="#05070c" />
          </linearGradient>
        </defs>
        <g fill="url(#sg)">
          <path d={paths} />
        </g>
        <rect y="300" width={W} height="30" fill="#05070c" />
      </svg>
    )
  }

  const animateIn = useCallback((index) => {
    const slideEl = heroRef.current?.querySelector(`.slide[data-index="${index}"]`)
    if (!slideEl) return

    const words = slideEl.querySelectorAll('.slide-title .w > span')
    const others = [
      slideEl.querySelector('.slide-kind'),
      slideEl.querySelector('.slide-meta'),
      slideEl.querySelector('.slide-desc'),
      slideEl.querySelector('.slide-cta')
    ].filter(Boolean)

    gsap.fromTo(
      words,
      { yPercent: 110 },
      { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06 }
    )
    gsap.fromTo(
      others,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08, delay: 0.25 }
    )
  }, [])

  const runProgress = useCallback((index) => {
    const reelButtons = heroRef.current?.querySelectorAll('.reel button')
    if (!reelButtons) return

    reelButtons.forEach((b) => {
      const prog = b.querySelector('.prog')
      if (prog) {
        prog.style.transition = 'none'
        prog.style.width = '0'
      }
    })

    const activeProg = reelButtons[index]?.querySelector('.prog')
    if (activeProg) {
      // Trigger reflow
      void activeProg.offsetWidth
      activeProg.style.transition = `width ${DUR}ms linear`
      activeProg.style.width = '100%'
    }
  }, [])

  const goToSlide = useCallback((n) => {
    if (busyRef.current || n === curRef.current) return
    const nextIdx = (n + SLIDES.length) % SLIDES.length
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduceMotion) {
      setCur(nextIdx)
      runProgress(nextIdx)
      return
    }

    busyRef.current = true
    const blades = shutterRef.current?.querySelectorAll('i')
    const sh = shutterRef.current

    if (sh) sh.classList.add('closing')

    gsap
      .timeline({
        onComplete() {
          busyRef.current = false
          if (sh) sh.classList.remove('closing')
        }
      })
      .to(blades, { scaleY: 1, duration: 0.32, ease: 'power3.in' })
      .add(() => {
        setCur(nextIdx)
        runProgress(nextIdx)
        setTimeout(() => animateIn(nextIdx), 10)
      })
      .to(blades, { scaleY: 0, duration: 0.5, ease: 'power3.out' }, '+=.06')
  }, [animateIn, runProgress])

  const restartTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      goToSlide(curRef.current + 1)
    }, DUR)
  }, [goToSlide])

  // Slide autoplay lifecycle
  useEffect(() => {
    runProgress(cur)
    restartTimer()

    const handleVisibility = () => {
      if (document.hidden) {
        if (timerRef.current) clearInterval(timerRef.current)
      } else {
        restartTimer()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [cur, restartTimer, runProgress])

  // Initial letterbox animation & ScrollTrigger theater sequence
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return

    // Opening letterbox reveal
    gsap.set(['#lbT', '#lbB'], { height: '50vh' })
    gsap
      .timeline({ delay: 0.15 })
      .to(['#lbT', '#lbB'], { height: 0, duration: 1.1, ease: 'expo.inOut' })
      .add(() => animateIn(0), '-=.5')
      .from('#reel', { x: 40, autoAlpha: 0, duration: 0.6, ease: 'power3.out', clearProps: 'all' }, '-=.6')

    // Scroll: Screen pulls back into auditorium, lights dim, seats rise up
    const mm = gsap.matchMedia()
    mm.add(
      {
        desk: '(min-width: 761px)',
        mob: '(max-width: 760px)'
      },
      (ctx) => {
        const { desk } = ctx.conditions
        gsap
          .timeline({
            scrollTrigger: {
              trigger: '#hero',
              start: 'top top',
              end: '+=110%',
              scrub: 0.6,
              pin: true,
              anticipatePin: 1
            }
          })
          .to(
            '#screen',
            { scale: desk ? 0.7 : 0.84, y: desk ? '-5vh' : '-10vh', '--p': desk ? 1 : 0.15, ease: 'none' },
            0
          )
          .to('.slide-more', { opacity: 0, duration: 0.35, ease: 'none' }, 0)
          .to('.slide-copy', { x: desk ? '9vw' : 0, ease: 'none' }, 0)
          .to('#heroUi', { autoAlpha: 0, duration: 0.3, ease: 'none' }, 0)
          .to('#beam', { opacity: 1, ease: 'none' }, 0.15)
          .fromTo('#seats', { y: 0, yPercent: 102 }, { yPercent: 0, ease: 'power2.out', immediateRender: true }, 0.1)
          .to('#tagline', { opacity: 1, y: -10, duration: 0.35, ease: 'none' }, 0.6)
      }
    )

    return () => {
      mm.revert()
    }
  }, [animateIn])

  return (
    <section
      ref={heroRef}
      className="hero on-dark"
      id="hero"
      aria-roledescription="carousel"
      aria-label="Phim và ưu đãi nổi bật"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') goToSlide(cur + 1)
        if (e.key === 'ArrowLeft') goToSlide(cur - 1)
      }}
    >
      <div className="beam" id="beam" />

      <div className="screen" id="screen">
        <div id="slides">
          {SLIDES.map((s, idx) => {
            const m = s.movie ? MOVIES.find((x) => x.id === s.movie) : null
            const o = s.offer != null ? OFFERS[s.offer] : null
            const title = m ? m.title : o.title
            const words = title.split(' ')

            return (
              <article
                key={idx}
                data-index={idx}
                className={`slide ${idx === cur ? 'active' : ''}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${idx + 1} / ${SLIDES.length}`}
              >
                <div
                  className="slide-bg"
                  style={{
                    backgroundImage: `url('${m ? m.backdrop : o.img.replace('w=1200', 'w=1920').replace('w=800', 'w=1920')}')`
                  }}
                />
                <div className="slide-shade" />

                <div className="slide-copy">
                  <div className="slide-kind">{s.kind}</div>
                  <h2 className="slide-title">
                    {words.map((w, wIdx) => (
                      <span key={wIdx} className="w">
                        <span>{w}</span>
                      </span>
                    ))}
                  </h2>

                  <div className="slide-meta">
                    {m ? (
                      <>
                        <span className={`pill age-${m.age}`} style={{ border: 0 }}>
                          {m.age}
                        </span>
                        {m.rating ? (
                          <span className="pill pill-star">
                            <Icon name="star" />
                            {m.rating}
                          </span>
                        ) : (
                          <span className="pill">
                            Khởi chiếu {fmtDate(new Date(m.release), { day: '2-digit', month: '2-digit' })}
                          </span>
                        )}
                        <span className="pill">
                          <Icon name="clock" />
                          {m.duration} phút
                        </span>
                        {m.formats.map((f) => (
                          <span key={f} className="pill">
                            {f}
                          </span>
                        ))}
                      </>
                    ) : (
                      <>
                        <span className="pill pill-star">{o.when}</span>
                        <span className="pill">Mã {o.code}</span>
                      </>
                    )}
                  </div>

                  <div className="slide-more">
                    <p className="slide-desc">{m ? m.synopsis : o.desc}</p>
                    <div className="slide-cta">
                      {m ? (
                        m.status === 'NOW_SHOWING' ? (
                          <a
                            href="#dat-ve"
                            className="btn btn-gold"
                            onClick={() => onPrefillMovie(m.id)}
                          >
                            <Icon name="ticket" />
                            <span>Đặt vé ngay</span>
                          </a>
                        ) : (
                          <a href="#sap-chieu" className="btn btn-gold">
                            <span>Tìm hiểu thêm</span>
                          </a>
                        )
                      ) : (
                        <a href="#uu-dai" className="btn btn-gold">
                          <span>Xem chi tiết ưu đãi</span>
                        </a>
                      )}

                      {m ? (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => onOpenTrailer(m.yt)}
                        >
                          <Icon name="play" />
                          <span>Xem trailer</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => onCopyCode(o.code)}
                        >
                          <span>Sao chép mã</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <div className="grain" aria-hidden="true" />
        <div ref={shutterRef} className="shutter" id="shutter" aria-hidden="true">
          <i />
          <i />
        </div>
      </div>

      <div className="hero-ui" id="heroUi">
        <div className="reel" id="reel" role="tablist" aria-label="Chọn khung hình">
          {SLIDES.map((s, idx) => {
            const m = s.movie ? MOVIES.find((x) => x.id === s.movie) : null
            const o = s.offer != null ? OFFERS[s.offer] : null
            const title = m ? m.title : o.title
            const thumb = m
              ? m.poster.replace('w=600', 'w=240')
              : o.img.replace(/w=\d+/, 'w=240')

            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-label={title}
                aria-selected={idx === cur}
                className={idx === cur ? 'active' : ''}
                onClick={() => goToSlide(idx)}
              >
                <img src={thumb} alt="" />
                <i className="prog" />
              </button>
            )
          })}
        </div>

        <div className="hero-foot" id="heroFoot">
          <div className="frame-count" id="frameCount" aria-live="polite">
            {String(cur + 1).padStart(2, '0')}{' '}
            <span>/ {String(SLIDES.length).padStart(2, '0')}</span>
          </div>
          <div className="scroll-cue">
            <i />
            <span>Cuộn xuống để vào rạp</span>
          </div>
        </div>
      </div>

      <div className="seats" id="seats" aria-hidden="true">
        {renderSeatsSvg()}
      </div>

      <p className="hero-tagline" id="tagline" aria-hidden="true">
        Đèn tắt. Phim sắp chiếu.
      </p>

      <div className="letterbox t" id="lbT" />
      <div className="letterbox b" id="lbB" />
    </section>
  )
}
