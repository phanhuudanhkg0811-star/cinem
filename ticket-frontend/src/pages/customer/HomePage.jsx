import { useState, useEffect, useRef } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { Navbar } from '../../components/layout/Navbar'
import { Footer } from '../../components/layout/Footer'
import { HeroSection } from '../../components/home/HeroSection'
import { QuickBooking } from '../../components/home/QuickBooking'
import { NowShowingRail } from '../../components/home/NowShowingRail'
import { ComingSoonList } from '../../components/home/ComingSoonList'
import { OffersGrid } from '../../components/home/OffersGrid'
import { MembershipSection } from '../../components/home/MembershipSection'

import { TrailerModal } from '../../components/common/TrailerModal'
import { FnbDrawer } from '../../components/common/FnbDrawer'
import { SearchModal } from '../../components/common/SearchModal'
import { LoginModal } from '../../components/common/LoginModal'
import { Toast } from '../../components/common/Toast'

import { CINEMAS, MOVIES } from '../../services/mockData'

gsap.registerPlugin(ScrollTrigger)

export function HomePage() {
  const [activeModal, setActiveModal] = useState(null) // 'search' | 'trailer' | 'fnb' | 'login' | null
  const [trailerYt, setTrailerYt] = useState('')
  const [toastMessage, setToastMessage] = useState('')
  const toastTimeoutRef = useRef(null)
  const lenisRef = useRef(null)

  // Booking state
  const [bookingState, setBookingState] = useState({
    cinema: null,
    movie: null,
    date: null,
    time: null,
    fmt: null,
    room: null
  })

  // Toast helper
  const showToast = (msg) => {
    setToastMessage(msg)
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
    toastTimeoutRef.current = setTimeout(() => setToastMessage(''), 2600)
  }

  // Smooth scroll helper
  const scrollTo = (selector) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(selector, { offset: -80 })
    } else {
      const el = document.querySelector(selector)
      el?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  // Lenis Smooth Scroll initialization
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return

    const lenis = new Lenis({ lerp: 0.1 })
    lenisRef.current = lenis
    window.lenis = lenis

    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      lenisRef.current = null
      window.lenis = null
    }
  }, [])

  // Global Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setActiveModal('search')
      } else if (e.key === 'Escape') {
        setActiveModal(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Lock body scroll when modal is open
  useEffect(() => {
    if (activeModal) {
      document.body.style.overflow = 'hidden'
      lenisRef.current?.stop()
    } else {
      document.body.style.overflow = ''
      lenisRef.current?.start()
    }
  }, [activeModal])

  // Handlers
  const handleOpenTrailer = (ytId) => {
    setTrailerYt(ytId)
    setActiveModal('trailer')
  }

  const handleCopyCode = (code) => {
    try {
      navigator.clipboard?.writeText(code)
    } catch {
      // ignore
    }
    showToast(`Đã sao chép mã ưu đãi ${code}`)
  }

  const handlePrefillMovie = (movieId) => {
    setBookingState((prev) => ({
      ...prev,
      movie: movieId,
      cinema: prev.cinema || CINEMAS[0].id,
      date: prev.date != null ? prev.date : 0,
      time: null,
      fmt: null,
      room: null
    }))
    scrollTo('#dat-ve')
  }

  const handleSelectCinemaFromSearch = (cinemaObj) => {
    setBookingState((prev) => ({
      ...prev,
      cinema: cinemaObj.id,
      time: null,
      fmt: null,
      room: null
    }))
    scrollTo('#dat-ve')
  }

  const handleSelectMovieFromSearch = (movieObj) => {
    if (movieObj.status === 'NOW_SHOWING') {
      handlePrefillMovie(movieObj.id)
    } else {
      scrollTo('#sap-chieu')
    }
  }

  return (
    <>
      <Navbar
        onOpenSearch={() => setActiveModal('search')}
        onOpenFnb={() => setActiveModal('fnb')}
        onOpenLogin={() => setActiveModal('login')}
      />

      <main id="top">
        <HeroSection
          onOpenTrailer={handleOpenTrailer}
          onPrefillMovie={handlePrefillMovie}
          onCopyCode={handleCopyCode}
        />

        <QuickBooking
          bookingState={bookingState}
          onChangeCinema={(cId) =>
            setBookingState((prev) => ({ ...prev, cinema: cId, time: null, fmt: null, room: null }))
          }
          onChangeMovie={(mId) =>
            setBookingState((prev) => ({ ...prev, movie: mId, time: null, fmt: null, room: null }))
          }
          onChangeDate={(dIdx) =>
            setBookingState((prev) => ({ ...prev, date: dIdx, time: null, fmt: null, room: null }))
          }
          onSelectTime={(t, fmt, room) =>
            setBookingState((prev) => ({ ...prev, time: t, fmt, room }))
          }
          onGoBooking={() => {
            const mv = MOVIES.find((x) => x.id === bookingState.movie)
            showToast(`Đang mở sơ đồ ghế cho "${mv?.title}" suất ${bookingState.time}...`)
          }}
        />

        <NowShowingRail
          onOpenTrailer={handleOpenTrailer}
          onBookMovie={handlePrefillMovie}
        />

        <ComingSoonList
          onOpenTrailer={handleOpenTrailer}
          onMoreInfo={(id) => {
            const mv = MOVIES.find((x) => x.id === id)
            showToast(`Thông tin chi tiết phim: "${mv?.title}"`)
          }}
        />

        <OffersGrid onCopyCode={handleCopyCode} />

        <MembershipSection
          onRegisterSuccess={() =>
            showToast('Chào mừng bạn đến với Cinem Privilege Club!')
          }
        />
      </main>

      <Footer />

      {/* Modals & Overlays */}
      <SearchModal
        isOpen={activeModal === 'search'}
        onClose={() => setActiveModal(null)}
        onSelectMovie={handleSelectMovieFromSearch}
        onSelectCinema={handleSelectCinemaFromSearch}
      />

      <TrailerModal
        isOpen={activeModal === 'trailer'}
        ytId={trailerYt}
        onClose={() => {
          setActiveModal(null)
          setTrailerYt('')
        }}
      />

      <FnbDrawer
        isOpen={activeModal === 'fnb'}
        onClose={() => setActiveModal(null)}
        onAddOrder={(count) => showToast(`Đã thêm ${count} món bắp nước vào đơn hàng!`)}
      />

      <LoginModal
        isOpen={activeModal === 'login'}
        onClose={() => setActiveModal(null)}
        onSuccess={() => showToast('Bản xem trước: Đăng nhập thành công!')}
      />

      <Toast message={toastMessage} />
    </>
  )
}

